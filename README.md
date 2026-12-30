# Mississauga Transit (MiWay) for Gladys

External integration for [Gladys Assistant](https://gladysassistant.com) that
brings MiWay, the transit service of the City of Mississauga (Ontario), into
your smart home:

- **next MiWay bus departures in real time** for every stop, completed with the
  timetable for the buses MiWay does not announce yet;
- **status of the MiWay Express routes** (101, 103, 107, 108, 109, 110, 126,
  135), from the MiWay service alerts.

**Nothing to configure, no key, no account:** the integration reads the
location of the house from Gladys and offers the closest stops in the
Discover tab, named the way people know them ("MiWay – City Centre Transit
Terminal Platform E (61 → Sheridan College (N))").

**Unofficial**: not affiliated with, nor endorsed by, MiWay or the City of
Mississauga. MiWay and its logo are trademarks of the City of Mississauga; no
MiWay or City logo is used (the City of Mississauga Terms of Use forbid them
without written consent). Data made publicly available by the City of
Mississauga under its
[Terms of Use](http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf).

User documentation: [français](docs/fr.md) · [English](docs/en.md).

## What you get in Gladys

| Kind                  | Content                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Devices               | one per stop (minutes to wait, route, summary), one for Express (status + message per route)          |
| Dashboard widgets     | departures board, Express route status                                                                |
| Scene triggers        | departure approaching (1–15 min), tracked live or also scheduled, route disrupted / restored / notice |
| Scene actions         | read the next departures of a stop, read the status of an Express route                               |
| Configuration buttons | find a stop by name                                                                                   |

Requires Gladys **5.3.0** or later.

## How it works

- **The stop table** (`gtfs/stops.json`, `gtfs/routes.json`) is generated
  from the MiWay static GTFS (`www.miapp.ca/GTFS/google_transit.zip`) by
  `npm run update-stops` and ships with the image. It answers the stop search
  and the "near my home" suggestions without any request. Stop codes have four
  digits; a code typed without its leading zeros ("477") is the stop of the
  table ("0477").
- **Departures**: the MiWay GTFS-Realtime TripUpdates
  (`www.miapp.ca/GTFS_RT/TripUpdate/TripUpdates.pb`, open, no key), read once
  a minute for every watched stop at once (never under 30 s; MiWay rebuilds it
  about every 15 s). Same stop, trip and route ids as the static GTFS. It only
  holds the trips under way or about to start (10 to 15 minutes before).
- **The timetable** completes them (`src/api/board.js`), marked "~": one bus is one
  departure, paired by trip_id. It comes from
  [Transitous](https://transitous.org/sources/), one request per watched stop every
  half hour (48 a day; up to four times that for a rare route filtered at a busy
  terminal). Not answering, or not covering today: the list is said incomplete, and
  an empty one unknown, never "no departure". 999 means no departure, neither
  tracked nor scheduled, in the next 999 minutes.
- **Express route status**: the MiWay GTFS-Realtime service alerts
  (`www.miapp.ca/gtfs_rt/Alerts/Alerts.pb`), every 2 minutes.
- **Directions and stop descriptions**: the same timetable, kept for a day.
- **Politeness**: a User-Agent naming the integration, one read of each feed
  per interval whatever the number of stops, bodies bounded (8 MB), and a
  pause per source after a 429, a 5xx or no answer (1 minute doubling up to
  6 hours, `Retry-After` kept; requests that fail together count once), saved in
  `/data/pauses.json`.

## Development

```bash
npm install
npm test               # node --test, no network access
npm run lint           # ESLint
npm run format:check   # Prettier, as the CI runs it
npm run update-stops   # regenerate gtfs/ from the MiWay static GTFS
node scripts/mutants.mjs   # the mutants of scripts/mutants.json, each must fail a test
npx github:GladysAssistant/integration-store .   # store admission checks
```

The project follows the official
[integration template](https://github.com/GladysAssistant/integration-template-js):
Node 22+, ES modules, the Gladys SDK as the only runtime dependency, a Docker
image published to GHCR by the Release workflow. It shares its code with
[gladys-york-region-transit](https://github.com/LM1LC3N7/gladys-york-region-transit),
[gladys-stm](https://github.com/LM1LC3N7/gladys-stm),
[gladys-ttc](https://github.com/LM1LC3N7/gladys-ttc) and the other Canadian
networks: the network lives in `src/network.js`. See [CLAUDE.md](CLAUDE.md)
for the architecture and the conventions.

### Publishing a version

1. In GitHub: **Actions → Release → Run workflow**. It bumps the version
   everywhere, rolls the changelog, tags, builds the multi-arch image
   (`linux/amd64`, `linux/arm64`) and creates the GitHub Release.
2. The first time only: make the GHCR package **public**
   (`github.com/LM1LC3N7/gladys-mississauga-transit/pkgs/container/gladys-mississauga-transit`
   → Package settings → Change visibility). The store refuses an image it
   cannot pull.
3. Add the topic `gladys-assistant-integration` to the repository: the store
   indexer picks the integration up within the hour.

## Data and licences

- Stop list, real time and alerts: MiWay data made publicly available by the
  City of Mississauga under its
  [Terms of Use](http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf)
  (world-wide, royalty-free, non-exclusive, revocable licence to use, modify
  and distribute for any lawful purpose; whoever receives the data is bound by
  the same terms; no endorsement or association implied; no trade-mark or logo
  granted; provided "as is"). Feeds listed on the
  [MiWay developer download](https://www.mississauga.ca/miway-transit/developer-download/)
  page.
- Timetable, directions and stop descriptions:
  [Transitous](https://transitous.org/sources/) (free community service; the
  integration sends a User-Agent naming it, keeps a timetable half an hour and a
  description a day).
- Code: Apache License 2.0. Parts of `src/devices/` are adapted from
  [prohand/gladys-transport-commun-lyonnais](https://github.com/prohand/gladys-transport-commun-lyonnais)
  (Apache-2.0), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
