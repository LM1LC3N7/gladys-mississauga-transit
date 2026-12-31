# CLAUDE.md

Guidance for Claude Code (and any other contributor) working in this repository.

## What this project is

An **external Gladys Assistant integration** for MiWay, the transit service
of the City of Mississauga (Ontario). It runs as a Docker container next to a
Gladys instance, talks to Gladys through the official SDK
(`@gladysassistant/integration-sdk`, v0.16), and publishes **read-only**
devices: one per watched stop, one for the status of the eight MiWay Express
routes (101, 103, 107, 108, 109, 110, 126, 135).

Unofficial: not affiliated with nor endorsed by MiWay or the City of
Mississauga. Data: the MiWay static GTFS (shipped as a stop table in
`gtfs/`), the MiWay GTFS-Realtime TripUpdates and service alerts (keyless),
under the City of Mississauga Terms of Use, and Transitous (timetable,
directions, stop descriptions). **No key anywhere. No MiWay or City logo** (the terms forbid
them without written consent; see TODO.md "Decisions").

**Inactive shared code.** MiWay has no docked bike share (`NETWORK.bike` is
null): `src/api/bikes.js` and `src/devices/bikeStation.js` stay, unused, to
keep the code identical to the sister repositories, and so do the `stopFeed`
and `lineAlerts` paths of the TTC and the `scheduleOnly` timetable path (no MiWay route is left out of the real time).
`NETWORK.realtime.keyless` hides every key setting, button and message.

**Design goal: usable by somebody who is not technical.** Nothing to type to
start: the house location (`location: true`) gives the suggested stops, there
is no key, and the connection status line (`src/status.js`) says what to do
next. Keep it that way: every new setting needs a default that works, and
every failure a message that says what to do.

**Sister integrations.** `gladys-translink` (Vancouver), `gladys-octranspo`
(Ottawa), `gladys-rtc-quebec` (Québec), `gladys-ttc` (Toronto),
`gladys-calgary-transit` (Calgary), `gladys-edmonton-transit` (Edmonton),
`gladys-york-region-transit` (York Region) and this one share this code base,
derived from `gladys-stm` (Montréal).
Everything that names the network lives in `src/network.js`, its data in
`gtfs/`, its texts in the manifest and the docs. Added here, for the
sisters too: the `stopCodeDigits` padding of `stopByCode` (and the
canonical code in `parseStopEntry`), and the `tidyHeadsign` and
`realtime.tidyAlerts` hooks of `src/network.js`.

## Commands

```bash
npm ci
npm test               # node --test --test-timeout=60000, no network access
npm run lint           # eslint
npm run format         # prettier --write .
npm run format:check   # what CI checks
npm run update-stops   # regenerate gtfs/ from the MiWay static GTFS (network)
node scripts/mutants.mjs   # mutants of scripts/mutants.json: each must fail the suite
npx github:GladysAssistant/integration-store .   # store admission checks
```

Run `npm test`, `npm run lint` and `npm run format:check` before every commit:
CI (`.github/workflows/ci.yml`) runs the three. The CI minutes are counted:
batch the pushes (one push a day at most, unless asked otherwise).

## Layout

```
index.js                      builds the SDK object, starts src/app.js
src/app.js                    SDK wiring: handlers, lifecycle, status (tested on a fake Gladys)
src/network.js                the network: operator, feeds, key, lines, bike share
src/config.js                 defaults, type coercion, watch-list mini-syntax, request estimate
src/configLoader.js           getConfig() on `connected`, tried again until it answers
src/api/http.js               fetch with timeout, User-Agent, pause per source (/data), bounded bodies
src/api/stops.js              the stop table (gtfs/): code → stop_ids, search, nearby, route labels
src/api/gtfsRealtime.js       minimal GTFS-Realtime decoder (watched stops only; alerts)
src/api/board.js              the board of a stop: the feed completed with the timetable
src/api/realtime.js           operator feeds (key or open): reads, caches, dead feeds, errors
src/api/lines.js              line status from the service alerts (GTFS-RT or translated JSON)
src/api/bikes.js              bike share GBFS client, per-cycle cache, station search
src/api/transitous.js         Transitous: timetable of a stop code (30 min cache), descriptions
src/status.js                 the connection status line: what the user must do next
src/devices/index.js          device registry (typed + suggested + created) + manifest actions
src/devices/suggestions.js    the stops and bike stations closest to the house
src/devices/stop.js           one device per watched stop
src/devices/lineStatus.js     the line status device
src/devices/bikeStation.js    one device per watched bike station
src/devices/pollSchedule.js   drops the poll ticks inside the configured interval
src/devices/stateCache.js     drops the states that did not move since the last read
src/devices/publish.js        publishes only to the features the created device has
src/devices/readings.js       last reading per device, shared with the widgets
src/devices/refreshLoop.js    the container's own ticker over the created devices
src/devices/outage.js         reads failing for 3 minutes: unknown states, status line
src/scenes/triggers.js        scene events, computed between two polls of a device
src/scenes/actions.js         scene actions: a fresh read handed to the scene
src/widgets/index.js          dashboard widgets
scripts/update-stops.mjs      generates gtfs/ from the static GTFS (ZIP + CSV, no dependency)
gtfs/                         the stop table, shipped with the image
test/                         node:test suites; helpers: fake SDK, fetch stub, GTFS-RT encoder, fixtures
docs/en.md, docs/fr.md        user documentation (re-hosted by Gladys)
gladys-assistant-integration.json   the store manifest
```

Keep the separation: `index.js` holds no transit logic, `src/api/` only reads
the sources, `src/devices/` only turns a reading into features, `src/scenes/`
and `src/widgets/` only turn a blueprint's `read` into events, outputs and
cards.

## Data sources: what is known and how

- **Static GTFS**: `www.miapp.ca/GTFS/google_transit.zip` (12.7 MB), listed
  on `mississauga.ca/miway-transit/developer-download/`. Checked on the GTFS
  of 2026-11-17 (valid to 2027-02-21): 4,067 rows, 3,125 stops with a
  `stop_code` equal to their `stop_id` (four digits, leading zeros: "0001",
  "0477"), and 942 stations (`place_…`, `location_type` 1, no `stop_code`)
  that the table leaves out: their platforms have codes of their own. Names
  are already in mixed case.
- **Routes**: `route_id` equals the short name ("1", "45A", "109"); the
  Express routes are 101, 103, 107, 108, 109, 110, 126 and 135.
- **Real time**: `www.miapp.ca/GTFS_RT/TripUpdate/TripUpdates.pb`, keyless,
  `application/protocol-buffer`, 1.2 MB, rebuilt about every 15 s
  (Last-Modified 11:21:22 then 11:21:37 on 2026-12-09). Same stop_ids,
  trip_ids and route_ids as the static GTFS (2026-12-09: 22,468 of 22,468
  stop time updates matched). VehiclePositions exists, unused.
  Measured on 2026-12-30: a trip comes 10 to 15 minutes before it starts and
  leaves at its end, early at times; `start_date` and `start_time` on every trip,
  `delay` never; the stops behind the vehicle stay listed; the last stop listed is
  the terminus on 391 trips of 392.
- **Line status**: `www.miapp.ca/gtfs_rt/Alerts/Alerts.pb`, standard GTFS-RT
  (53 alerts on 2026-12-09): most name a route AND a stop (effect 9,
  STOP_MOVED) and leave the route status alone; route-wide ones (effect 7,
  OTHER_EFFECT; 6, MODIFIED_SERVICE) are notices. Their title is the route
  alone ("10 Bristol"), the news is in the description:
  `NETWORK.realtime.tidyAlerts` makes the description the message.
- **Headsigns** (Transitous, from the static GTFS): "10 N Bristol To
  Meadowvale", "109 S Express Meadowvale Exp": `NETWORK.tidyHeadsign` reads
  them "Meadowvale (N)", "Express Meadowvale Exp (S)".
- **The decoder** (`src/api/gtfsRealtime.js`) is the sisters' one,
  cross-checked against `gtfs-realtime-bindings` 2.2.0. Re-run such a check
  if you touch the wire-format code.
- **Transitous**: ids are `ca-on-MiWay_<stop_id>` (`ca-on-MiWay_0477`),
  MiWay real time included (`realTime: true`, left aside: the feed is read
  first-hand); a stop answers for the stops around it, filtered back to the code's
  own stop_ids. Its trip ids (`20261230_17:22_ca-on-MiWay_30844168`) hold the day of
  service, the start of the trip and the trip_id of the feed. It knows no arrival at
  a terminus; `time` may be in the past; an unknown stop is a 404. Usage policy: open-source non-commercial,
  User-Agent with a contact, stay light — keep the caches.
- **Politeness** (`src/api/http.js`): every request names the integration;
  a 429, a 5xx or no answer pauses that source (origin + path) for 1 minute
  doubling to 6 hours, never shorter than `Retry-After` (capped at 6 h);
  pauses run on the monotonic clock and are saved in `/data/pauses.json`
  dated on the wall clock; bodies are read up to 8 MB (errors 64 KB). Requests
  that fail together count once. All the stops share the pause of Transitous: a read it
  held back is made as soon as it ends, a stop refused waits 5, 10, 20 then 30 minutes
  and lets those refused less often go first
  (`retryAfter` in `src/api/transitous.js`), so that it does not use up every end of it.

## The board of a stop (`src/api/board.js`)

The feed alone said "no departure" at one stop in ten where a bus was due within the
hour (2026-12-30). What holds the two sources together:

- **One bus, one departure.** `pairCalls` pairs each call of the feed with a call of
  the timetable: trip_id and day of service, then, for a trip_id the timetable does not
  have, the start time of the trip, the planned minute (when the feed gives `delay`), the
  nearest one of the route within 10 minutes. The calls of a loop are paired in order. A
  trip of after midnight dated by the calendar ("00:22" of the 31st for the "24:22" of the
  30th) is the same run (`sameDay`). `run` is the timetable's name of the bus,
  whichever source shows it, `planned` which of its calls: the scenes follow both.
- **A scheduled departure is hidden** when its run is cancelled, followed past the
  stop, or was given here a time that is now over (`lastSeen`).
- **The last stop a trip lists is its terminus**, unless the timetable has the trip
  leave from there.
- **What is unknown is said** (`incomplete`, or an error with a `userMessage`), never
  "no departure": timetable down, run out, not covering today
  (`NETWORK.timetableLandmark` tells it from a quiet stop; not read, it tells nothing),
  route without a number.
- **The sisters share this code.** What differs is in `src/network.js`; MiWay uses none of
  these: `realtime.routeId(stopTime)` (the route of a trip sent without it, Hamilton,
  Guelph, Halifax), `realtime.skipsStops` (stops ahead left out of the feed, Barrie),
  `realtime.deadFeedSeconds`, `routeLabel(routeId)` (a table of the day, Hamilton, Guelph),
  `keepRouteZeros` (Rome), `attributionShort` (Guelph).

## The scenes "departure approaching"

Gladys compares an event only with the fields **stored in the scene**
(`server/lib/scene/scene.triggers.js`): a field added to a trigger later matches every
value in the scenes made before, `required` or not. So `departure_approaching` never
gets a new field that splits its events: it stays "tracked live", and the choice is on
`departure_approaching_tracking`. `test/approaching.test.js` checks both against the
rule of the core.

## Conventions

- ES modules, Node >= 22, no runtime dependency besides the SDK. Do not add
  one without a strong reason (the 256 MB sandbox is why the GTFS-RT decoder is
  hand-written).
- Prettier decides formatting; ESLint decides the rest.
- Comments explain **why**, in full sentences, in English.
- Every user-visible string in the manifest, actions and widgets is bilingual
  (`{ en, fr }`); text features follow the `language` setting.
- **External ids, feature keys, manifest keys are forever**: Gladys keys the
  devices, their history, the scenes and the dashboards on them. The line ids
  of `src/network.js` (`101`, `103`, `107`, `108`, `109`, `110`, `126`, `135`)
  are feature keys.
- **Features follow the core model.** Every feature has a numeric `min` and
  `max` (0/0 for text, `src/devices/featureRange.js`), `read_only` and
  `has_feedback`: Gladys answers HTTP 422 otherwise
  (`test/helpers/coreFeature.js` checks every device kind). Every device
  carries `poll_frequency` and `should_poll: true`: Gladys 5.3 polls them,
  and `src/devices/refreshLoop.js` covers the devices created before.
- **Created devices** are rebuilt from their params (`stop_code`, `routes`,
  `station_id`): never rename those params.
- **Versions belong to the Release workflow**: never edit `version` in
  `package.json` / the manifest, nor the `docker_image` tag, by hand.
- **Changelog**: every user-visible change adds a line under
  `## [Unreleased]` in `CHANGELOG.md`.
- **Never commit a personal stop**: use network landmarks in examples and
  tests (City Centre Transit Terminal: Platform D = 1402 with the 17 and the
  2, Platform G = 1403 with the 3, Platforms A and O = 1406 and 1408 with the
  109, Platform E = 0477 with the 61; Platform E as the house).
- Tests never touch the network: `test/helpers/stubFetch.js` routes `fetch`.
  They do read the real `gtfs/` table: a regeneration that drops a landmark
  shows there.

## Roadmap ideas

- Vehicle positions (`www.miapp.ca/GTFS_RT/Vehicle/VehiclePositions.pb`), if
  a "where is my bus" feature is wanted.
- Port the guards of `src/api/http.js` and `src/configLoader.js` to the
  sister repositories.
- Ask the Transitous team for an explicit OK before the integration gets many
  users (their policy asks to be contacted for heavy use).
- Screenshots in the user documentation.
