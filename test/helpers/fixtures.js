// -----------------------------------------------------------------------------
// Payloads shared by the suites. The Transitous ones follow
// api.transitous.org (trimmed to the fields the integration reads); the
// alerts are GTFS-Realtime, encoded by the test encoder.
//
// Stops are network landmarks of the stop table (gtfs/stops.json), where the
// stop code is the stop_id (four digits, leading zeros kept):
//   1402   City Centre Transit Terminal Platform D   (routes 17, 2)
//   1403   City Centre Transit Terminal Platform G   (route 3)
//   1406   City Centre Transit Terminal Platform A   (109, 107, 68)
//   1408   City Centre Transit Terminal Platform O   (109)
//   0477   City Centre Transit Terminal Platform E   (61; typed "477" too)
// MiWay has no coded station: "place_ccterm" has no stop_code.
// Route ids are the numbers riders read ("17", "109"). The Express routes of
// the lines device are 101, 103, 107, 108, 109, 110, 126 and 135.
// -----------------------------------------------------------------------------

import { NETWORK } from '../../src/network.js';
import { encodeFeed } from './gtfsRealtimeEncoder.js';

// --- Service alerts ------------------------------------------------------------

/** The route_id of a line of NETWORK.lines. */
export const routeOf = (lineId) => NETWORK.lines.find((line) => line.id === lineId).routeIds[0];

/** An alert about a whole route, the way MiWay writes them. */
export function lineAlert(
  lineId,
  text = '109 Meadowvale Express: detour on Meadowvale Blvd.',
  extra = {},
) {
  return {
    effect: 1, // NO_SERVICE
    severity: 3,
    informedEntities: [{ agencyId: '1', routeId: routeOf(lineId) }],
    headerText: [{ text, language: 'en' }],
    ...extra,
  };
}

/**
 * An alerts feed, encoded. Dated now by default: a feed older than 10 minutes
 * makes every line unknown (src/api/lines.js).
 */
export function alertsFeed(alerts = [], timestamp = Math.floor(Date.now() / 1000)) {
  return encodeFeed({
    timestamp,
    entities: alerts.map((alert, index) => ({ id: `alert-${index}`, alert })),
  });
}

// --- Transitous ---------------------------------------------------------------

/**
 * /v5/stoptimes for one stop: departures `minutes` from `now` (ms). The
 * default route is the 17, leaving from City Centre Transit Terminal Platform D.
 */
export function stopTimesPayload(now, entries) {
  const iso = (ms) => new Date(ms).toISOString();
  const prefix = NETWORK.transitousPrefix;
  return {
    stopTimes: entries.map(
      (
        {
          minutes,
          routeId = '17',
          shortName = '17',
          headsign = 'Downtown',
          stopId = '1402',
          delayMinutes = 0,
          cancelled = false,
          realTime = false,
          pickupType = 'NORMAL',
          tripId,
          date = '20261011',
          startTime = '04:31',
        },
        index,
      ) => ({
        place: {
          name: 'City Centre Transit Terminal Platform D',
          stopId: `${prefix}${stopId}`,
          departure: iso(now + (minutes + delayMinutes) * 60_000),
          scheduledDeparture: iso(now + minutes * 60_000),
          pickupType,
        },
        realTime,
        headsign,
        tripId: `${date}_${startTime}_${prefix}${tripId ?? `T${index}`}`,
        routeId: `${prefix}${routeId}`,
        routeShortName: shortName,
        cancelled,
        tripCancelled: false,
      }),
    ),
  };
}
