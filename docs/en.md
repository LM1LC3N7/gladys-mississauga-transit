# Mississauga Transit (MiWay)

The **next MiWay bus departures** in real time and the **status of the MiWay
Express routes** near your home, in Gladys.

Unofficial integration: it is not affiliated with, nor endorsed by, MiWay or
the City of Mississauga. It carries no MiWay or City logo: the City of
Mississauga Terms of Use forbid them without the City's written consent.

It was tested against the live MiWay feeds, never in a real home: tell us on
the Gladys forum how it behaves for you.

## Get started in 3 steps

No technical knowledge is needed, and no account: there is **nothing to
create, no key**.

1. **Check the address of your house in Gladys**: _Settings → Houses_. The
   house must have a position on the map. The integration uses it to find the
   stops near you. The position stays in your Gladys.
2. **Install the integration** from the integration catalog, and accept the
   access to the house location. Open its configuration page and press
   **Save**, without filling anything in.
3. Open the **Discover** tab of the integration. The 3 stops closest to your
   home are offered there, with their name and the direction of their routes,
   e.g. "MiWay – City Centre Transit Terminal Platform E (61 → Sheridan
   College (N))", as well as the **MiWay – Express** device. Press **Add** on
   each one you want.

That's it. You now get the **next departures** at each stop and the status of
the Express routes.

The message at the top of the configuration page tells you what to do next.
For example: "Ready: 3 stops and the lines to add. Open the Discover tab…".

Device names start with **MiWay –**, so they are easy to find in the device
list of Gladys. You can rename them freely in Gladys.

### Showing the departures on the dashboard

1. Open the dashboard, then press **Edit**.
2. Add a widget and choose **MiWay departures**.
3. Choose the stop, then save.

The **Express route status** widget is added the same way.

Departures tracked in real time are green. Scheduled times carry a **~** and
are grey: "~12 min" means "scheduled in 12 minutes". When something is missing
from the list, the card says it under the departures.

## Where the departures come from

- **Buses**: the MiWay real-time predictions (GTFS-Realtime, open, no key),
  read once a minute for all your stops at once. MiWay rebuilds them about
  every 15 seconds; the integration never reads them more often than every 30
  seconds.
- **Buses not announced yet**: MiWay only announces a bus 10 to 15 minutes
  before it leaves its first stop. The others come from the **timetable** of
  the stop (grey, with a **~**). A bus shows once: as soon as it is tracked, its
  prediction replaces the scheduled time. A bus late to leave its first stop goes
  off the list 30 seconds after its scheduled time, and comes back once MiWay
  tracks it. A cancelled trip, a bus gone by early and a bus ending its trip at
  your stop are not shown.
- **The timetable, the directions and the stop descriptions** come from
  Transitous, a free community service. Each of your stops asks it once every
  half hour (48 requests a day); a stop with a route filter at a busy terminal
  asks up to three times more, to find a rare route. The suggested stops and
  those you search are asked about once a day. A restart of the integration asks
  again.
- **If the timetable does not answer**, or does not cover today, the tracked
  buses still show, with "(incomplete list)" in the summary. If no tracked bus is
  coming either, the stop says that the departures are unknown, never a wrong "no
  departure". The timetable is asked again a few minutes later, then ever less often while
  the failure lasts (6 hours apart at most). A stop refused while the others are
  answered is asked again after 5 minutes, then 10, 20 and 30.
- **Express route status**: the MiWay service alerts, read every 2 minutes.

When a MiWay server answers with an error, is overloaded (HTTP 429, 5xx) or does
not answer, the integration leaves it alone for a minute, then 2, 4… up to 6
hours, or longer if the server asks for it (`Retry-After`, capped at 6 hours).
This pause survives a restart of the integration. One failed read changes
nothing on the devices; after about 3 minutes (3 failed reads in a row at
least), they show 999 and an empty route (stops), `Unknown` (Express routes) and
“No data right now” in the summary, and the status line of the integration says
when the next try is, until the next good read. A line that went down or came
back meanwhile starts its scenes at that read. After more than 5 minutes,
“Departure approaching” does not announce late the thresholds crossed meanwhile.
The widgets and the scene actions say it too.

## Watching other stops (work, school…)

For a stop far from home:

1. At the bottom of the configuration page, press **Find a stop**. Type a
   street, a terminal or the stop number, e.g. "City Centre Transit
   Terminal" or "Burnhamthorpe Cawthra".
2. The answer lists the stops with their number and the direction of their
   routes, e.g. `1402 — City Centre Transit Terminal Platform D (17 → …)`.
3. Copy the number (`1402`) in **Stops**, save, then add the stop in the
   **Discover** tab.

The number is the 4-digit one written on the MiWay stop sign. Leading zeros
may be left out: `477` is stop `0477`. Each platform of a terminal has its
own number (City Centre Transit Terminal Platform D is `1402`, Platform E is
`0477`).

### Going further

The **Stops** field accepts several numbers separated by commas, a route
filter after `@` and a name after `:`.

| Entry                 | Meaning                                |
| --------------------- | -------------------------------------- |
| `1402`                | every route calling at stop 1402       |
| `1402@17`             | route 17 only                          |
| `1402@17\|2`          | routes 17 and 2                        |
| `1402@17:Bus to work` | route 17, displayed as "Bus to work"   |
| `1406@109`            | the 109 Meadowvale Express, Platform A |
| `0477`                | stop 0477 (also typed `477`)           |

Routes are named by their number, as signed: `1`, `45A`, `109`.

## What each device holds

**Stop:**

- **Next departure**, **Departure 2**…: the minutes to wait, for a tracked bus or
  else a scheduled one. 999 means no departure in the next 16 hours, neither
  tracked nor in the timetable, or no data right now (the summary tells which).
- **Next departure route**…: the route ("17", "109").
- **Next departures**: a summary, e.g. `17 3 min · 109 ~25 min` ("~": scheduled,
  not tracked).

**Express:** for each Express route (101, 103, 107, 108, 109, 110, 126,
135), a **status** (`Normal`, `Disrupted`, `Notice` or `Unknown`) and the
**message** of the MiWay alert. No service, reduced service or major delays
are a disruption; a detour or any other announcement is a notice. Alerts about
a single stop (a stop moved, closed for works) do not change the status of a
route. `Unknown`: the MiWay alerts feed is more than 10 minutes old, or has
not been read for a while.

## Scenes

**Triggers:**

- **Departure approaching**: a bus **tracked live** gets under 1, 2, 3, 5, 10 or
  15 minutes. Example: "when the 17 is 5 minutes away, turn the hall light on".
  The scenes you already have keep working, without any change.
- **Departure approaching (choice)**: the same, with one more choice, **Departures
  that count**. "Tracked live only", the initial setting, is the trigger above.
  "Also scheduled, not tracked" counts the times marked **~** too: the scene may
  then start for a bus that comes much later, or that has gone by early.
- For both:
  - A bus starts the scene once per passage for a given number of minutes, even
    when its time swings, or when it is first scheduled, then tracked (restarting the
    integration forgets it). If Gladys refuses the event, it is sent once more, at
    the next read, if it still holds.
  - A bus already under that number of minutes when it comes on the list does not
    start the scene, nor does a bus that has already left.
  - When MiWay stops tracking a bus on its approach, its scheduled time counts
    again for "Also scheduled, not tracked", if the bus was within 2 minutes of it.
  - **Route**: write it exactly as the board shows it, capitals included (`17`,
    `45A`). "45a" never starts the scene.
  - The scene gets the stop, the route, the minutes, **Tracked live** (yes/no) and
    **Tracked or scheduled** (in words).
- **Line status changed**: an Express route is disrupted, gets back to
  normal, or receives a notice. Example: "if the 109 is disrupted, send me a
  message".

**Actions:**

- **Read the next departures**: e.g. a message every morning "Your 17 comes in
  {{minutes}} minutes ({{timing}})". It gives the first departure even when it is
  only scheduled: **Tracked live** and **Tracked or scheduled** say so, **Following
  one tracked live** says it for the one after. The action fails, rather than answer
  "0 departure", when the list may miss the route asked for.
- **Read a line status**: returns the status, the MiWay message and `normal`
  (true or false).

## Troubleshooting

| Message or symptom                                                         | What to do                                                                                                                                                                               |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "set the address of your house"                                            | _Settings → Houses_: place the house on the map, then save the configuration of the integration again.                                                                                   |
| "Gladys did not share the location of your house"                          | Reinstall the integration and accept the location access, or type stop numbers.                                                                                                          |
| Nothing in the Discover tab                                                | Read the message of the configuration page: it says what is missing.                                                                                                                     |
| "Stop … is not in the MiWay stop list"                                     | Check the number on the sign. A brand new stop comes with the next version of the integration.                                                                                           |
| "MiWay did not answer well lately: next try in …"                          | Nothing to do: the integration tries again by itself at that time; the devices show 999 / `Unknown`.                                                                                     |
| "(incomplete list)", "The timetable service (Transitous) is not answering" | Nothing to do: the tracked buses still show. The timetable is asked again, ever less often while the failure lasts (6 hours apart at most).                                              |
| "…has not been updated for … min"                                          | The MiWay feed has stopped: nothing to do, the devices come back with it.                                                                                                                |
| "The MiWay open data feed is gone", "…refuses the feed"                    | MiWay moved, withdrew or restricted its feed: watch the updates of this integration.                                                                                                     |
| A stop stays at 999                                                        | No departure in the next 16 hours, or a route filter matching no route of the stop.                                                                                                      |
| The "Departure approaching" scene does not start                           | The bus was not tracked live (**~**): use "Departure approaching (choice)" and choose "Also scheduled, not tracked". Or the **Route** is not written as on the board (`45A`, not `45a`). |

## Privacy, data and licences

- The house location is only used to look the nearby stops up, in the stop
  list shipped with the integration: it is sent nowhere.
- Data: the MiWay static GTFS (the stop list, updated with every version),
  the MiWay real time and the MiWay alerts, made publicly available by the
  City of Mississauga under its
  [Terms of Use](http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf)
  (open licence; anyone receiving the data is bound by these terms). The data
  comes "as is", without any guarantee from the City. Feeds:
  [MiWay developer download](https://www.mississauga.ca/miway-transit/developer-download/).
- MiWay and its logo are trademarks of the City of Mississauga; this
  integration is unofficial, not affiliated with nor endorsed by the City.
- Timetable, directions and stop descriptions: [Transitous](https://transitous.org/sources/),
  a free community service, from the MiWay data.
- Integration code: Apache 2.0 licence.
