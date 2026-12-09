# Third-party notices

Mississauga Transit for Gladys (gladys-mississauga-transit)
Copyright 2026 the gladys-mississauga-transit contributors, Apache License 2.0
(see LICENSE).

## Code

This product includes software adapted from:

- gladys-transport-commun-lyonnais
  (https://github.com/prohand/gladys-transport-commun-lyonnais), licensed
  under the Apache License 2.0: src/devices/pollSchedule.js, stateCache.js,
  readings.js, featureRange.js, publish.js, refreshLoop.js, and the
  structure of index.js, src/devices/index.js, src/scenes/ and src/widgets/.
- integration-template-js
  (https://github.com/GladysAssistant/integration-template-js), licensed
  under the Apache License 2.0: the GitHub workflows, the release script, the
  Dockerfile and the lint configuration.
- gladys-york-region-transit
  (https://github.com/LM1LC3N7/gladys-york-region-transit), gladys-stm and
  their sister integrations, licensed under the Apache License 2.0: the rest
  of the code.

The only runtime dependency, @gladysassistant/integration-sdk, is licensed
under the Apache License 2.0.

## Data

This product includes data derived from the MiWay static GTFS
(gtfs/stops.json, gtfs/routes.json), made publicly available by the City of
Mississauga under the City of Mississauga Terms of Use:
http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf

Anyone receiving these data from this software receives them under, and is
bound by, those Terms of Use. The data are provided "as is", without
warranty. Their use here does not imply that the City of Mississauga
participates in, sponsors, approves or endorses this software, nor any
association with the City. No trade-mark, official mark, emblem or logo of the
City is used.

Data sources (not distributed with this software), listed on
https://www.mississauga.ca/miway-transit/developer-download/ :

- MiWay static GTFS (https://www.miapp.ca/GTFS/google_transit.zip);
- MiWay GTFS-Realtime trip updates and service alerts
  (https://www.miapp.ca/GTFS_RT/TripUpdate/TripUpdates.pb,
  https://www.miapp.ca/gtfs_rt/Alerts/Alerts.pb), under the same terms;
- Transitous (https://transitous.org/sources/), community routing service
  built on the MiWay timetables and OpenStreetMap (© OpenStreetMap
  contributors, ODbL).

## Trademarks

MiWay and its logo are trademarks of the City of Mississauga; this
integration is unofficial, not affiliated with nor endorsed by the City.
