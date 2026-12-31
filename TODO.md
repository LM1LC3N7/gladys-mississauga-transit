# TODO

## Decisions

- **Version 0.1.0** set by hand in package.json, the lock, the manifest and
  `docker_image` (first release; the Release workflow takes over after).
- **Base**: gladys-york-region-transit (the neighbour named by the lot,
  published and reviewed APPROVED at lot 29), copied whole: `src/app.js`
  tested outside `index.js`, `src/devices/outage.js`, empty / headerless /
  stale alerts never "Normal", growing pause per source after 429/5xx
  (`Retry-After` kept), bounded bodies, monotonic clock, category
  `transport`. Only `src/network.js`, `gtfs/`, the texts, the tests'
  landmarks and the three additions below differ.
- **Access re-checked 2026-12-09**: the four MiWay feeds of
  `mississauga.ca/miway-transit/developer-download/` answer 200 without key,
  account or form (TripUpdates 1.2 MB, Alerts 18 KB, static GTFS 12.7 MB).
  The page asks to read the City of Mississauga Terms of Use (PDF, read in
  full): world-wide, royalty-free, non-exclusive, **revocable** licence to
  use, modify and distribute for any lawful purpose; a redistribution must
  carry a copy of the terms or their URL and bind its recipients to them;
  credit optional (removable on request); no endorsement; **no trade-mark,
  official mark, emblem or logo of the City without written consent**. The
  stop table in `gtfs/` is such a redistribution: the URL of the terms is in
  the docs, the README and THIRD_PARTY_NOTICES.md. The terms are only served
  on `http://www5.mississauga.ca/…` (the `https` certificate does not match
  the host): the manifest link (https mandatory) points to the developer
  page, which links the terms.
- **No logo, cover without logo**: the terms forbid the City's logos (MiWay's
  included) without written consent; the cover is the generated bus card of
  the sisters, in colours of its own (not MiWay's red and blue). Trademark
  notice ("MiWay and its logo are trademarks of the City of Mississauga;
  unofficial, not affiliated nor endorsed") in README, docs/en.md,
  docs/fr.md and THIRD_PARTY_NOTICES.md.
- **Name** "Mississauga Transit" in the store (19 characters), descriptive;
  "MiWay" only to name the network the data comes from (device prefix
  "MiWay – ", texts), as riders know it, never as a brand of the
  integration. See the open question below.
- **Lines device** "MiWay – Express": the eight Express routes, ids `101`,
  `103`, `107`, `108`, `109`, `110`, `126`, `135` (forever; route_id equals
  the short name). MiWay has no rapid transit line of its own (the Hazel
  McCallion LRT is not in the GTFS of 2026-11).
- **Stop codes of four digits** (`NETWORK.stopCodeDigits`): `stopByCode`
  pads a numeric code shorter than 4 digits ("477" → "0477"), never longer;
  `parseStopEntry` keeps the table's code as the device id, so "477" and
  "0477" are one device. A code the table does not know is kept as typed.
- **Headsigns** (`NETWORK.tidyHeadsign`): "N Bristol To Meadowvale" →
  "Meadowvale (N)"; without "To", only the direction letter moves.
- **Alert titles** (`NETWORK.realtime.tidyAlerts`): MiWay titles its alerts
  with the route alone ("10 Bristol") and writes the news in the
  description; such a title gives way to the description (live check
  2026-12-09: "Starting Monday, January 4, Route 101 Dundas Express weekday
  service hours will change…"). Any other title, or a route title without
  description, is kept.
- **Static GTFS from the City's own archive** (`www.miapp.ca/GTFS/
google_transit.zip`): no form, no copy needed.
- **Real time**: rebuilt about every 15 s; default interval 60 s, minimum
  30 s and the `FEED_REBUILD_MS` floor of 30 s kept: never faster than the
  data.
- **Tests**: no real response is committed; fixtures are synthetic
  (`test/helpers/gtfsRealtimeEncoder.js`, `stopTimesPayload`). The live feeds
  were read from the VM once to check the ids and the alert shapes (results
  in CLAUDE.md "Data sources").
- **Workflows**: the template's `.github/` is kept (Dependabot will bump
  `setup-node`/`setup-qemu`); nothing changed by hand.
- **Dockerfile**: copies `gtfs/`, `LICENSE` and `THIRD_PARTY_NOTICES.md`.
- **No `keywords`** in the manifest; `countries: ["CA"]` with
  `gladys_version: ">=5.3.0"`.

- **The timetable completes the feed** (2026-12-30, pilot for the sisters):
  `src/api/board.js`. Taken from gladys-st-louis-transit, but for three things the
  MiWay feed does not say: the planned time comes from the timetable, by trip_id
  (`delay` is never set); the last stop a trip lists is its terminus only when the
  timetable has no departure of that trip there; a renamed trip is paired by the time
  it starts, so its scene starts once.
- **Two triggers for one event**, not a new field on the first one: Gladys only
  compares the fields a scene holds, so a scene made before `tracking` would have
  matched both kinds of event, run twice per bus, and for scheduled ones
  (CLAUDE.md, "The scenes").
- **"Read the next departures" may now give a scheduled departure**, in the scenes made
  before too: it is the next bus. Those that want a tracked one test the output
  "Tracked live (yes/no)". The same for scenes on the minutes of a stop device.
- **A feed older than 10 minutes is refused** (v0.1.2 only logged it). Not measured at
  night yet: if MiWay freezes its feed when few buses run, raise
  `NETWORK.realtime.deadFeedSeconds`.
- **`start_date` is the day of service** (measured on 2026-12-30 from 23:20 UTC: 11 trips
  starting at 24:00 or later, "26:15" dated the 30th). The calendar day is handled too.
- **The stop Transitous refused the least goes first at the end of a pause**
  (`letsOthersGo`, src/api/transitous.js): after a failure of Transitous of 20 minutes or
  more, a stop refused for good, first in the list, took the end of every pause and left
  the others without a timetable. Simulated over 36 hours with 10 stops (2026-12-31), minutes
  without a timetable for the others: 1 to 7 with 1 to 3 such stops and a failure of up to
  40 minutes; after 240 minutes, 1 with one such stop, 181 with two, 901 with three; after
  600 minutes, 542 to 901 (605 with none: the pause itself).
- **A trip sent in two updates, minutes apart**, keeps its planned time and direction on
  both (`pairCalls`, src/api/board.js), and is remembered until the later one has gone by.
- **The decoder reads the trip_id of `trip_properties` before the `modified_trip`
  selector** (2026-12-31): Guelph sends the next trip of a bus behind the selector of the
  one on a detour. No effect at MiWay: no selector in the 2,028 updates of 7 reads.
- **A stop listed twice in a row in one update** (arrival, then departure, of a stop where
  the bus waits; 2 trips in 2,671 at MiWay, every timing point at Guelph) is one passage,
  at the time the bus leaves (`readTripUpdate`, src/api/gtfsRealtime.js).
- **Direction not compared** when pairing: five of the seven networks read on
  2026-12-30 number it their own way in the feed.

## Known limits

- A restart loses what the scenes were sent and which bus has gone by: a mark may fire
  again, and a bus gone early may come back as "~" until its scheduled time.
- A day without any service at all (none at MiWay) would read "unknown", not "no
  departure": it cannot be told from a timetable not renewed.
- A bus over 30 minutes late when the integration starts has no planned time (the first
  read of the timetable starts 30 minutes back).
- A loop of less than 20 minutes back at its first stop: its arrival is taken for its
  departure when the feed does not list the first one any more.
- A route filter at a stop with more than 400 departures in the next 999 minutes: a
  first departure after them reads "no departure". The busiest MiWay stop has 480 a
  day (400 departures are 20 hours).
- A loop when the timetable does not answer: the scene starts for the first passage only
  (nothing tells the second one from a late first one).
- After a long failure of Transitous (10 hours), its pause may last up to 6 hours more
  (after a restart during a failure of an hour, up to an hour and a quarter more):
  the stops show the tracked buses only, "(incomplete list)".
- A feed that dates the trips of after midnight by the calendar, without a start time: a
  cancellation of the night after, sent a day ahead, would hide the bus of tonight.
- A trip neither named, nor dated by its start, nor by a delay is paired with the
  nearest scheduled one of its route within 10 minutes. It never happens at MiWay.

## Open questions for Louis

- The terms forbid the City's trade-marks "without the City's prior written
  consent". "MiWay" is used only to say where the data comes from (device
  names, texts), the store name being "Mississauga Transit". Ask the City
  (miway.info@mississauga.ca) for an explicit OK, or rename the device prefix
  to "Mississauga – "?

## Next

- Mutants: the 25 first ones of `scripts/mutants.json` killed on 2026-12-09 (five added
  here: code padding, canonical id, headsign hook, two on alert titles; a
  sixth, on the length check of the padding, was equivalent and dropped:
  `padStart` never shortens). Run them again after a change of a guard.
  The 245 of 2026-12-30 (those of gladys-st-louis-transit for the shared files, and
  those of the board, the timetable and the scenes) were all killed that day. The
  board, the decoder and the timetable again on 2026-12-31, with thirteen new ones, then the 28 of the decoder (two new ones).
- Check a route-wide MiWay alert with effect NO_SERVICE / REDUCED_SERVICE
  when one comes (only stop-level and OTHER_EFFECT alerts were live on
  2026-12-09).
- Port `stopCodeDigits` and `tidyHeadsign` to the sisters if useful.
- Review r2 minors of the neighbour still open here too: live next-retry delay,
  bilingual error for a cut body.

## Review r1 (lot 30)

- Fixed: I1 (shared readings and `describeStop` age on the monotonic clock,
  a negative age is stale), M1 (tests of alert titles), M2 (`terms` field in
  gtfs/*.json written by update-stops, URL locked in four texts by a test),
  M3 (line message bounded to 500 characters), M4 (headsign cut to 200 before
  the regexes), M5 (tests of the MiWay `tidyHeadsign` edge cases).
- Not done: M6 (stop-level Express alerts are ignored; to check on the first
  real whole-line alert).
- Worth porting to gladys-york-region-transit (not touched here): I1
  (`src/devices/readings.js`, `describeStop`), M3 (`boundMessage`), M4
  (`MAX_HEADSIGN`) and their tests (`test/readings.test.js`).

## Next patch

Review r2 minors: test the Date.now default of describeStop, lock the terms field written by update-stops with a test, read Express alerts at stop level.

Next patch: at the same trip, stop and stop_sequence, the update that carries a vehicle must win over its copy without one (src/api/board.js, see gladys-halifax-transit 9b13890 and portage-horaire.md 2 bis); 12 passages of 65,978 measured here

Next patch: say in the docs (EN, FR) that after an outage a threshold may start late, and advise {{minutes}} in the message; port test/realclock.test.js of gladys-hamilton-transit

## Outage after 3 minutes (2026-12-31)

- A failure of about 5 minutes can last 7 for the integration: after an error of the server the
  pauses of `src/api/http.js` are 1, 2, then 4 minutes. The thresholds crossed meanwhile are then
  lost, as before.
