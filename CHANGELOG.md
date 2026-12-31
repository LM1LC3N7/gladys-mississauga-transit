# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.4] - 2026-12-31

### Fixed

- A short failure of the network no longer empties the devices, nor makes the scenes forget a bus
  on its approach. The devices show 999 or "Unknown" after about 3 minutes, three failed reads in
  a row at least; it was after three failed reads, one minute when the refresh interval is 30
  seconds. "Departure approaching" and "Departure approaching (choice)" forget the thresholds
  crossed meanwhile only after 5 minutes without a good read.
- "Line status changed" starts, once, for a line that went down or came back while the network was
  not answering, or while its alerts were too old, at the first good read. Such an event was lost
  after three failed reads, or as soon as the alerts were too old.
- Values Gladys refuses (it is restarting) are no longer taken for a failure of the network.

## [0.1.3] - 2026-12-31

### Security

- `ws` 8.23.4 in the lock (GHSA-rx28-c24h-x234, memory exhaustion through retained buffers;
  dependency of the integration SDK).

### Added

- The timetable (Transitous) completes the real time: the buses MiWay does not
  announce yet are listed too, marked "~". A stop no longer says "no departure" (999)
  when a bus is due in twenty minutes: 999 now means no departure, neither tracked nor
  scheduled. Each stop asks Transitous once every half hour.
- Scene trigger "Departure approaching (choice)": the choice of the departures that
  count, tracked live only or also scheduled. The scenes made with "Departure
  approaching" keep working unchanged, for the buses tracked live.
- Scene variables "Tracked live (yes/no)" and "Tracked or scheduled", for both
  triggers and for "Read the next departures", which also gets "Following one tracked
  live".

### Changed

- "Read the next departures", the widget and the devices give a scheduled departure
  when no tracked bus comes before it. The action fails when the list may miss the
  route asked for, instead of answering "0 departure".
- "Departure approaching" starts once per passage of a bus and number of minutes, even
  when the estimate swings (a loop that comes back starts it again); never for a bus
  already gone. An event Gladys refuses is sent once more.

### Fixed

- "No departure" (999) at one stop in ten where a bus was due within the hour.
- A bus ending its trip at the stop was listed as a departure.
- A timetable that does not answer or does not cover today is said: "(incomplete
  list)", or "departures unknown".
- A real-time feed older than 10 minutes, or without a date, is refused: its departures
  are said unknown (999, "no data right now") instead of being shown as fresh.
- A stop the timetable service refuses each time no longer deprives the others of their
  timetable.
- A bus waiting at a stop, its arrival and its departure listed apart, is shown at the
  time it leaves.
- The logs hold neither the name of the house nor those of the stops.
- Requests failing together no longer double the pause of a source each time (up to 6
  hours).
- A feed withdrawn, moved or refused is said as such, and read again after 5 minutes to
  an hour.

## [0.1.2] - 2026-12-10

### Fixed

- Line status widget: the title showed "[object Object]".

## [0.1.1] - 2026-12-09

### Added

- First version, derived from gladys-york-region-transit (the code base shared
  with gladys-stm, gladys-ttc and the other Canadian networks).
- Next departures of every MiWay stop, in real time, without any key or
  account (MiWay GTFS-Realtime TripUpdates).
- Status of the eight MiWay Express routes (101, 103, 107, 108, 109, 110,
  126, 135), from the MiWay service alerts.
- The closest stops suggested from the house location; stop search by name
  or number, in the stop list shipped with the image; a stop number typed
  without its leading zeros ("477") is the stop "0477".
- MiWay headsigns read destination first: "Meadowvale (N)".
- The message of an Express route is the text of the MiWay alert, not its
  title when the title only repeats the route name.
- Dashboard widgets, scene triggers and scene actions.
- A pause per source after a 429, a 5xx or no answer (1 minute doubling up to
  6 hours, `Retry-After` kept), saved in `/data`; bounded response bodies; the
  configuration read again on `connected` until Gladys answers.

[Unreleased]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.4...HEAD
[0.1.4]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-mississauga-transit/releases/tag/v0.1.1
