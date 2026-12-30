// -----------------------------------------------------------------------------
// The board of a stop: the real-time feed, completed with the timetable.
//
// The TripUpdates only hold the trips under way or about to start. Read alone,
// they say "no departure" where a bus is due in twenty minutes. So the timetable
// of the stop (src/api/transitous.js, the same trip ids) adds the trips the feed
// does not know, marked as scheduled.
//
// One bus, one departure: each call of the feed at the stop is paired with the
// call of the timetable it is (`pairCalls`), then the timetable only adds what
// is left. Out of it, a scheduled departure is hidden when the feed cancels its
// run, or when the vehicle has gone by: the feed follows the run past this stop,
// or gave it here a time that is over now and dropped it since.
//
// The feed does not always say when a trip was planned (`delay` is optional):
// the timetable does, by trip_id. Nor does it say where a trip ends: the last
// stop it lists is the terminus, unless the timetable has the trip leave from
// there (a feed may stop short of the end of the trip).
//
// What is not known is said: without a timetable the tracked buses show with a
// note, and an empty board is an error, never "no departure".
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { stopPlatformId } from '../config.js';
import {
  scheduledTime,
  STOP_SCHEDULE_RELATIONSHIP,
  TRIP_SCHEDULE_RELATIONSHIP,
} from './gtfsRealtime.js';
import { fetchFeed, RealtimeApiError } from './realtime.js';
import { normalizeRoute, routeLabel, stopByCode } from './stops.js';
import { furtherTimetableOf, tidyHeadsign, timetableCovers, timetableOf } from './transitous.js';

const logger = createLogger({ name: 'board' });

/**
 * How far ahead a board looks, in minutes: past it a wait cannot be told from
 * the "no departure" sentinel (999, src/devices/stop.js).
 */
export const BOARD_MINUTES = 999;

/** A departure is still shown this long after its time: the vehicle is leaving. */
export const DEPARTED_GRACE_SECONDS = 30;

/** Two times of the same minute of a timetable. */
const SAME_MINUTE_SECONDS = 60;

/**
 * A run without a day of service is the one of the timetable due within this:
 * the same trip_id comes back every day.
 */
const SAME_DAY_SECONDS = 12 * 60 * 60;

/**
 * The last stop a trip lists is a departure of the timetable when it comes this
 * close to it. Further apart, the trip is a loop, back where it started.
 */
export const LOOP_SECONDS = 20 * 60;

/** The furthest a trip is from the scheduled one that starts at the same time. */
const SAME_START_SECONDS = 60 * 60;

/** The furthest a trip nobody can name is from the scheduled one it is taken for. */
export const RENAMED_SECONDS = 10 * 60;

/** A timetable cut short with fewer departures left than this is running out. */
export const FEW_DEPARTURES = 10;

/** What the feed said of a run is kept this long. */
const KEEP_SEEN_SECONDS = 3 * 60 * 60;

/**
 * Why a list may miss some departures (a widget caption: 80 characters), and
 * what to say when it is empty.
 */
export const TIMETABLE_MISSING = {
  partial: {
    en: 'Incomplete list: the timetable (Transitous) is not answering.',
    fr: 'Liste incomplète : les horaires (Transitous) ne répondent pas.',
  },
  nothing: {
    en: 'The timetable service (Transitous) is not answering and no tracked vehicle is coming: departures unknown.',
    fr: 'Le service d’horaires (Transitous) ne répond pas et aucun véhicule suivi n’arrive : passages inconnus.',
  },
};

/** The same when Transitous answers, without the service of today. */
export const TIMETABLE_OUTDATED = {
  partial: {
    en: 'Incomplete list: the timetable (Transitous) does not cover today.',
    fr: 'Liste incomplète : les horaires (Transitous) ne couvrent pas ce jour.',
  },
  nothing: {
    en: 'The timetable service (Transitous) does not cover today and no tracked vehicle is coming: departures unknown.',
    fr: 'Le service d’horaires (Transitous) ne couvre pas ce jour et aucun véhicule suivi n’arrive : passages inconnus.',
  },
};

/** The same for departures whose route nobody names. */
export const ROUTES_MISSING = {
  partial: {
    en: 'Incomplete list: some route numbers are not known yet.',
    fr: 'Liste incomplète : des numéros de ligne ne sont pas encore connus.',
  },
  nothing: {
    en: 'Some departures come without a known route number: departures of the chosen routes unknown.',
    fr: 'Des passages arrivent sans numéro de ligne connu : passages des lignes choisies inconnus.',
  },
};

/** The feed of a stop the operator's real time leaves out. */
const NO_FEED = { stopTimes: [], runs: [] };

/** What is known of a timetable that cannot be read. */
const NO_TIMETABLE = { departures: [], until: -Infinity };

/** A trip that does not run: CANCELED, or DELETED (as if never scheduled). */
const CANCELLED = new Set([
  TRIP_SCHEDULE_RELATIONSHIP.CANCELED,
  TRIP_SCHEDULE_RELATIONSHIP.DELETED,
]);

/**
 * Whether the feed and the timetable speak of the same run: the same trip_id,
 * the same day of service. A feed that leaves the day out speaks of the run due
 * around now.
 * @param {{ tripId?: string, startDate?: string }} run
 * @param {import('./transitous.js').ScheduledDeparture} entry
 * @param {number} nowSeconds
 */
function sameRun(run, entry, nowSeconds) {
  if (run.tripId !== entry.tripId) return false;
  if (run.startDate && entry.date) return run.startDate === entry.date;
  return Math.abs(entry.scheduled - nowSeconds) < SAME_DAY_SECONDS;
}

/** "24:05", "0:05" and "00:05:00" are one start time, on a given day of service. */
function minuteOfDay(time) {
  const [, hours, minutes] = /^(\d{1,2}):(\d{2})/.exec(time ?? '') ?? [];
  return hours === undefined ? null : (Number(hours) % 24) * 60 + Number(minutes);
}

/** Whether two values given on both sides differ. */
const contradict = (a, b) => a !== undefined && b !== undefined && a !== b;

/** Whether two trips of the feed are one run. */
const sameTrip = (a, b) => a.tripId === b.tripId && !contradict(a.startDate, b.startDate);

/** The calls of the feed at a stop, in the order of the feed. */
function callsAt(feed, stop) {
  const ids = new Set(stopByCode(stop.id)?.ids ?? []);
  const here = feed.stopTimes.filter(({ stopId }) => ids.has(stopId));
  // A trip on a detour may come twice, as itself, and as the trip modified,
  // without a route.
  const named = new Map();
  for (const { tripId, routeId } of here) {
    const label = routeLabel(routeId);
    if (label) named.set(tripId, label);
  }
  return here.map((stopTime) => {
    const event = stopTime.departure?.time ? stopTime.departure : stopTime.arrival;
    return {
      ...stopTime,
      route: routeLabel(stopTime.routeId) ?? named.get(stopTime.tripId) ?? '',
      time: event?.time || undefined,
      delay: event?.delay,
      skipped: stopTime.scheduleRelationship === STOP_SCHEDULE_RELATIONSHIP.SKIPPED,
      // A trip cancelled in one update is cancelled in its twin too (some feeds
      // send a trip twice, the cancellation on one of them only).
      cancelled:
        CANCELLED.has(stopTime.tripScheduleRelationship) ||
        feed.runs.some((run) => run.cancelled && sameTrip(run, stopTime)),
    };
  });
}

/**
 * The call of the timetable each call of the feed is, by the surest sign first:
 *   1. the trip_id, on the same day of service;
 * then, for a trip_id the timetable does not have (the two sources a version
 * apart) and a scheduled trip the feed does not have, on the same route:
 *   2. the time the trip starts, which both write next to the trip_id;
 *   3. the planned time, when the feed gives the delay;
 *   4. the nearest time, when nothing better can be compared.
 * One to one: two buses are never taken for the same scheduled one. The
 * direction is no sign: five feeds of seven number it their own way (2026-12-30).
 *
 * @param {object[]} calls `callsAt`
 * @param {{ departures: import('./transitous.js').ScheduledDeparture[],
 *   until: number }} timetable `until`: how far it is known (POSIX seconds)
 * @param {object[]} runs every run of the feed
 * @param {number} nowSeconds
 * @returns {Map<object, import('./transitous.js').ScheduledDeparture>} call -> entry
 */
export function pairCalls(calls, { departures: entries, until }, runs, nowSeconds) {
  const paired = new Map();
  const taken = new Set();
  const apart = (call, entry) => Math.abs((call.time ?? nowSeconds) - entry.scheduled);
  const pair = (call, matches) => {
    const [entry] = entries
      .filter((candidate) => !taken.has(candidate) && matches(candidate))
      .sort((a, b) => apart(call, a) - apart(call, b));
    if (!entry) return;
    paired.set(call, entry);
    taken.add(entry);
  };

  for (const call of calls) {
    if (!call.time && !call.skipped) continue;
    pair(
      call,
      (entry) =>
        sameRun(call, entry, nowSeconds) &&
        !(call.lastListed && apart(call, entry) >= LOOP_SECONDS),
    );
  }

  // What is left on both sides. The last stop of a trip is left out: its arrival is
  // not the departure of another trip planned then. So is a trip due later than
  // the timetable is known, which may well have it.
  const listed = new Set(entries.map(({ tripId }) => tripId));
  const strangers = calls.filter(
    (call) => call.route && !call.lastListed && call.time < until && !listed.has(call.tripId),
  );
  if (strangers.length === 0) return paired;
  const free = new Set(
    entries.filter((entry) => !runs.some((run) => sameRun(run, entry, nowSeconds))),
  );
  const alike = (call, entry) =>
    free.has(entry) &&
    call.route === entry.route &&
    !contradict(call.startDate, entry.date) &&
    apart(call, entry) < SAME_START_SECONDS;
  const startOf = ({ startTime }) => minuteOfDay(startTime);

  for (const call of strangers) {
    if (startOf(call) === null) continue;
    pair(call, (entry) => alike(call, entry) && startOf(call) === startOf(entry));
  }
  const leaving = strangers.filter((call) => !paired.has(call));
  for (const call of leaving) {
    if (call.delay === undefined) continue;
    pair(
      call,
      (entry) =>
        alike(call, entry) &&
        Math.abs(call.time - call.delay - entry.scheduled) < SAME_MINUTE_SECONDS,
    );
  }
  const guesses = leaving
    .filter(
      (call) =>
        !paired.has(call) &&
        call.delay === undefined &&
        // An extra trip replaces none.
        call.tripScheduleRelationship === TRIP_SCHEDULE_RELATIONSHIP.SCHEDULED,
    )
    .flatMap((call) =>
      entries
        .filter(
          (entry) =>
            alike(call, entry) &&
            (startOf(call) === null || startOf(entry) === null) &&
            apart(call, entry) < RENAMED_SECONDS,
        )
        .map((entry) => ({ call, entry })),
    )
    .sort((a, b) => apart(a.call, a.entry) - apart(b.call, b.entry));
  for (const { call, entry } of guesses) {
    if (!paired.has(call)) pair(call, (candidate) => candidate === entry);
  }
  return paired;
}

/**
 * The last time the feed gave each call of the timetable, per stop: a vehicle
 * that has gone by must not come back as scheduled when its run leaves the feed,
 * early (the timetable has it still to come).
 * @type {Map<string, Map<string, number>>}
 */
const lastSeen = new Map();

/** Forget what the feed said before (tests). */
export function clearBoardMemory() {
  lastSeen.clear();
}

const callKey = ({ tripId, date, scheduled }) => `${tripId}|${date ?? ''}|${scheduled}`;

/** Remember the times of the feed; returns what is known of the stop. */
function remember(stop, paired, nowSeconds) {
  const seen = lastSeen.get(stop.id) ?? new Map();
  lastSeen.set(stop.id, seen);
  for (const [key, time] of seen) {
    if (time < nowSeconds - KEEP_SEEN_SECONDS) seen.delete(key);
  }
  for (const [call, entry] of paired) {
    if (call.time) seen.set(callKey(entry), call.time);
  }
  return seen;
}

/**
 * The departures of a stop out of the two sources, soonest first, route filter
 * applied.
 *
 * @param {{ stopTimes: object[], runs: object[] }} feed
 * @param {{ departures: import('./transitous.js').ScheduledDeparture[],
 *   until: number }} timetable
 * @param {{ id: string, routes: string[] }} stop
 * @param {number} nowSeconds
 * @returns {{ departures: object[], unknownRoutes: number }} `unknownRoutes`: how
 *   many departures the filter could not judge
 */
export function boardOf(feed, timetable, stop, nowSeconds) {
  const calls = callsAt(feed, stop);
  const paired = pairCalls(calls, timetable, feed.runs, nowSeconds);
  const seen = remember(stop, paired, nowSeconds);
  const known = new Set();
  const headsigns = new Map();
  for (const { tripId, route, headsign } of timetable.departures) {
    known.add(tripId);
    if (headsign) headsigns.set(route, (headsigns.get(route) ?? new Set()).add(headsign));
  }
  // A trip the timetable does not have still has its direction when its route
  // goes one way only at the stop.
  const onlyHeadsign = (route) => {
    const [headsign, ...others] = headsigns.get(route) ?? [];
    return others.length === 0 ? (headsign ?? '') : '';
  };

  let unknownRoutes = 0;
  const departures = [];
  /** @returns {boolean} whether the departure is one of the board */
  const add = (departure) => {
    const { route, time } = departure;
    const minutes = Math.max(0, Math.floor((time - nowSeconds) / 60));
    if (time < nowSeconds - DEPARTED_GRACE_SECONDS || minutes >= BOARD_MINUTES) return;
    if (stop.routes.length > 0 && !route) {
      unknownRoutes += 1;
      return;
    }
    if (stop.routes.length > 0 && !stop.routes.includes(normalizeRoute(route))) return;
    departures.push({ ...departure, minutes, gone: time < nowSeconds });
  };

  // One run is one bus, whichever of its updates was paired, or tells the day.
  const runOf = (call) => {
    const entry = paired.get(call) ?? [...paired].find(([other]) => sameTrip(other, call))?.[1];
    if (entry) return runKey(entry);
    const dated = calls.find((other) => other.startDate && sameTrip(other, call));
    return runKey({ tripId: call.tripId, date: dated?.startDate });
  };
  const followed = new Set();
  for (const call of calls) {
    const entry = paired.get(call);
    if (call.cancelled || call.skipped || !call.time) continue;
    // The end of the trip, or a stop to alight only: nobody boards there.
    if (entry ? !entry.boarding : call.lastListed) continue;
    if (call.time < nowSeconds - DEPARTED_GRACE_SECONDS) continue;
    // A run is one bus: its next call (a loop comes twice, and so do the trips
    // some feeds send in two updates).
    const run = runOf(call);
    if (call.tripId && followed.has(run)) continue;
    followed.add(run);
    const route = call.route || entry?.route || '';
    const scheduled =
      entry?.scheduled ?? (call.delay === undefined ? undefined : scheduledTime(call));
    add({
      route,
      headsign: call.headsign
        ? tidyHeadsign(call.headsign, route)
        : (known.has(call.tripId) && entry?.headsign) || onlyHeadsign(route),
      tripId: call.tripId,
      run: call.tripId ? run : undefined,
      scheduled,
      time: call.time,
      delaySeconds: call.delay ?? (scheduled === undefined ? undefined : call.time - scheduled),
      realtime: true,
    });
  }

  const given = new Set(paired.values());
  for (const entry of timetable.departures) {
    const { tripId, route, headsign, scheduled } = entry;
    const run = runKey(entry);
    if (entry.cancelled || !entry.boarding || given.has(entry) || followed.has(run)) continue;
    const gone = feed.runs.some(
      ({ cancelled, nextScheduled, ...known }) =>
        sameRun(known, entry, nowSeconds) &&
        (cancelled || (scheduled <= nextScheduled && !calls.some((call) => sameTrip(call, known)))),
    );
    if (gone || seen.get(callKey(entry)) <= nowSeconds) continue;
    // Past its time by the same grace as a tracked one, then its next call.
    if (scheduled >= nowSeconds - DEPARTED_GRACE_SECONDS) followed.add(run);
    add({
      route,
      headsign,
      tripId,
      run,
      scheduled,
      time: scheduled,
      delaySeconds: 0,
      realtime: false,
    });
  }
  return { departures: departures.sort((a, b) => a.time - b.time), unknownRoutes };
}

/** One run: a trip_id on a day of service. */
const runKey = ({ tripId, date }) => `${tripId}|${date ?? ''}`;

/** Whether a scheduled departure is one the board of a stop may show. */
const isFor = (stop, { boarding, route }) =>
  boarding && (stop.routes.length === 0 || stop.routes.includes(normalizeRoute(route)));

/**
 * The timetable of a stop, far enough ahead to hold a departure of the routes
 * chosen, when there is one.
 * @param {{ id: string, routes: string[] }} stop
 * @param {{ now: number, mono: number }} clock
 */
async function timetableFor(stop, clock) {
  const nowSeconds = Math.floor(clock.now / 1000);
  const serves = ({ departures }) =>
    departures.some((entry) => entry.scheduled >= nowSeconds && isFor(stop, entry));
  let timetable = await timetableOf(stop.id, clock);
  while (timetable.until < nowSeconds + BOARD_MINUTES * 60 && !serves(timetable)) {
    const further = await furtherTimetableOf(stop.id, clock);
    // As far as one refresh goes.
    if (further.until === timetable.until) return further;
    timetable = further;
  }
  return timetable;
}

/**
 * The upcoming departures of one watched stop, soonest first, route filter
 * applied: tracked (`realtime: true`), else scheduled.
 *
 * @param {ReturnType<import('../config.js').normalizeConfig>} config
 * @param {{ id: string, routes: string[] }} stop
 * @param {{ source?: 'realtime' | 'schedule', now?: number, mono?: number,
 *   stops?: { id: string }[] }} [options]
 *   `source`: 'schedule' for a stop the feed leaves out; `now` dates the
 *   countdowns (wall clock), `mono` ages the caches
 * @returns {Promise<{ departures: { route: string, headsign: string, tripId?: string,
 *   run?: string, scheduled?: number, time: number, minutes: number, gone: boolean,
 *   delaySeconds?: number, realtime: boolean }[],
 *   incomplete: { en: string, fr: string } | null }>} `run` names the bus, the
 *   same whichever source gives it; `incomplete` says why the list may miss
 *   departures
 */
export async function fetchBoard(
  config,
  stop,
  { source = 'realtime', now = Date.now(), mono = performance.now(), stops } = {},
) {
  const clock = { now, mono };
  // Both at once; a timetable that fails does not fail the tracked buses.
  const timetableRead = timetableFor(stop, clock).catch((error) => ({ ...NO_TIMETABLE, error }));
  const feed =
    source === 'schedule' ? NO_FEED : await fetchFeed(config, stop, { now, mono, stops });
  const timetable = await timetableRead;
  if (source === 'schedule' && timetable.error) throw timetable.error;

  const nowSeconds = Math.floor(now / 1000);
  const until = nowSeconds + BOARD_MINUTES * 60;
  const { departures, unknownRoutes } = boardOf(feed, timetable, stop, nowSeconds);

  const ahead = timetable.departures.filter(
    ({ scheduled }) => scheduled >= nowSeconds && scheduled < until,
  );
  // A timetable not renewed any more is good while it still holds enough.
  const cutShort = timetable.failing && timetable.until < until;
  const few = ahead.filter((entry) => isFor(stop, entry)).length < FEW_DEPARTURES;
  let missing = null;
  if (timetable.error || (cutShort && few)) missing = TIMETABLE_MISSING;
  else if (ahead.length === 0 && !(await timetableCovers(until, clock))) {
    missing = TIMETABLE_OUTDATED;
  } else if (unknownRoutes > 0) missing = ROUTES_MISSING;
  if (missing && departures.length === 0) {
    throw new RealtimeApiError(`Stop ${stopPlatformId(stop)}: ${missing.nothing.en}`, {
      userMessage: missing.nothing,
    });
  }
  logger.debug(
    `Stop ${stopPlatformId(stop)}: ${departures.filter(({ realtime }) => realtime).length} ` +
      `tracked of ${departures.length}${missing ? ', incomplete' : ''}`,
  );
  return { departures, incomplete: missing?.partial ?? null };
}
