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

## Open questions for Louis

- The terms forbid the City's trade-marks "without the City's prior written
  consent". "MiWay" is used only to say where the data comes from (device
  names, texts), the store name being "Mississauga Transit". Ask the City
  (miway.info@mississauga.ca) for an explicit OK, or rename the device prefix
  to "Mississauga – "?

## Next

- Mutants: the 25 of `scripts/mutants.json` killed on 2026-12-09 (five added
  here: code padding, canonical id, headsign hook, two on alert titles; a
  sixth, on the length check of the padding, was equivalent and dropped:
  `padStart` never shortens). Run them again after a change of a guard.
- Check a route-wide MiWay alert with effect NO_SERVICE / REDUCED_SERVICE
  when one comes (only stop-level and OTHER_EFFECT alerts were live on
  2026-12-09).
- Port `stopCodeDigits` and `tidyHeadsign` to the sisters if useful.
- Review r2 minors of the neighbour still open here too: scene doc note that
  999 also means outage, live next-retry delay, bilingual error for a cut
  body, frozen TripUpdates header (> 10 min) treated as stale.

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
