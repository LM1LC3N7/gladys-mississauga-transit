# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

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

[Unreleased]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/LM1LC3N7/gladys-mississauga-transit/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-mississauga-transit/releases/tag/v0.1.1
