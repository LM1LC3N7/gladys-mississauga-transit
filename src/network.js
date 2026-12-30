// -----------------------------------------------------------------------------
// The transit network this integration serves: MiWay, the transit service of
// the City of Mississauga (Ontario), with its Express routes.
//
// Everything that names the operator, its feeds or its lines lives here, so
// the rest of the code reads "the network", "the bike share", "the lines" —
// and the sister integrations (TransLink, OC Transpo, RTC Québec, TTC,
// Calgary Transit, ETS Edmonton, YRT) differ from this one by this file, their
// gtfs/ folder and their texts, not by their logic.
// -----------------------------------------------------------------------------

/** The MiWay real-time server: open GTFS-Realtime feeds, no key. */
const FEEDS = 'https://www.miapp.ca';

/** Words of the stop names that stay in capitals once tidied. */
const ACRONYMS = new Set(['GO', 'SS', 'HS', 'PS', 'CCTT', 'UTM', 'TTC', 'II', 'III']);

/**
 * A name of the feed, written in capitals ("YONGE / ELGIN MILLS"), as riders
 * read it on the signs: "Yonge / Elgin Mills". A name already in mixed
 * case is kept.
 * @param {string} text
 */
export function tidyName(text) {
  const value = String(text ?? '').trim();
  if (/[a-z]/.test(value)) return value;
  return value
    .toLowerCase()
    .replace(/(^|[\s/(&-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())
    .replace(/\b\p{L}+\b/gu, (word) =>
      ACRONYMS.has(word.toUpperCase()) ? word.toUpperCase() : word,
    );
}

/** An alert title naming a route and nothing else: "10 Bristol", "45/45A Winston Churchill". */
const ROUTE_TITLE = /^\d+[A-Z]?(?:\/\d+[A-Z]?)*\s+[^.:!?\d]{1,40}$/;

export const NETWORK = {
  /** The operator, as riders call it. */
  operator: 'MiWay',
  /** The device names start with it: "MiWay – City Centre Transit Terminal Platform E". */
  stopPrefix: 'MiWay – ',
  /** The language of the texts when the user did not choose one. */
  defaultLanguage: 'en',
  /**
   * MiWay stop numbers have four digits ("0477"); a rider may type "477".
   * The table is looked up padded to this length when the code as typed is
   * not in it.
   */
  stopCodeDigits: 4,

  /**
   * The static GTFS the stop table (gtfs/stops.json, gtfs/routes.json) is
   * generated from, by `npm run update-stops`: the City of Mississauga's own
   * archive (mississauga.ca/miway-transit/developer-download/), under the
   * City of Mississauga Terms of Use (open licence, redistribution allowed
   * with a link to the terms).
   */
  gtfs: {
    url: `${FEEDS}/GTFS/google_transit.zip`,
    // The terms the redistributed stop table stays under; written into gtfs/*.json.
    termsUrl: 'http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf',
    // The names are already in mixed case ("Burnhamthorpe Rd At Cawthra Rd").
    stopName: (row) => tidyName(row.stop_name),
    // Every stop of the feed is a MiWay stop; the stations ("place_…", no
    // stop_code) are left out by the table, their platforms have codes.
    keepStop: () => true,
    // Every route is in the TripUpdates.
    scheduleOnlyRoutes: [],
    // The short names are the numbers riders read ("1", "101", "45A").
    routeLabel: () => null,
  },

  /**
   * MiWay headsigns, once the route is cut: the direction letter, the route
   * name, then the destination after "To" ("N Bristol To Meadowvale"). A
   * board reads the destination first, the direction after it:
   * "Meadowvale (N)". Without "To" ("S Express Meadowvale Exp"), only the
   * letter moves: "Express Meadowvale Exp (S)". Anything else is kept.
   * @param {string} value
   */
  tidyHeadsign: (value) => {
    const match = /^([NSEW])\s+(.+)$/.exec(value);
    if (!match) return value;
    const [, direction, rest] = match;
    const to = /\bTo\s+(.+)$/.exec(rest);
    return `${(to ? to[1] : rest).trim()} (${direction})`;
  },

  /** Transitous ids are the GTFS ids behind this prefix: `ca-on-MiWay_0477`. */
  transitousPrefix: 'ca-on-MiWay_',

  /**
   * A stop served every day, all day long: when it has no departure either, the
   * timetable does not cover today (src/api/transitous.js `timetableCovers`).
   */
  timetableLandmark: '1402',

  /**
   * The MiWay real time, open: no key, no account. The GTFS-Realtime
   * TripUpdates cover every route with the stop_ids, trip_ids and route_ids
   * of the static GTFS; the service alerts come from `Alerts.pb`.
   */
  realtime: {
    keyless: true,
    keyLabel: null,
    portal: 'https://www.mississauga.ca/miway-transit/developer-download/',
    tripUpdatesUrl: `${FEEDS}/GTFS_RT/TripUpdate/TripUpdates.pb`,
    alertsUrl: `${FEEDS}/gtfs_rt/Alerts/Alerts.pb`,
    /**
     * The TripUpdates are never read again sooner. MiWay rebuilds them about every
     * 15 s (Last-Modified 11:21:22 then 11:21:37 on 2026-12-09): 30 s stays well
     * above the data.
     */
    rebuildMs: 30_000,
    /**
     * The request of one feed: nothing to add.
     * @param {string} url
     */
    authorize: (url) => ({ url, headers: {} }),
    /**
     * MiWay titles its alerts with the route alone ("10 Bristol", "45/45A
     * Winston Churchill") and writes what happens in the description: a
     * title that is only a route name gives way to the description, which
     * becomes the message of the line. Any other title is kept.
     * @param {{ timestamp: number, alerts: object[] }} feed
     */
    tidyAlerts: (feed) => ({
      ...feed,
      alerts: feed.alerts.map((alert) => {
        const titles = alert.headerText ?? [];
        const routeOnly =
          titles.length > 0 &&
          titles.every((entry) => ROUTE_TITLE.test(String(entry?.text ?? '').trim()));
        const described = (alert.descriptionText ?? []).some((entry) => entry?.text?.trim());
        return routeOnly && described ? { ...alert, headerText: alert.descriptionText } : alert;
      }),
    }),
  },

  /**
   * The MiWay Express routes whose alerts make the "lines" device. `routeIds`
   * are the GTFS route_id values. The `id` keys are forever: Gladys keys the
   * features, the history and the scenes on them.
   */
  lines: [
    { id: '101', routeIds: ['101'], name: { en: '101 Dundas Express', fr: '101 Dundas Express' } },
    {
      id: '103',
      routeIds: ['103'],
      name: { en: '103 Hurontario Express', fr: '103 Hurontario Express' },
    },
    { id: '107', routeIds: ['107'], name: { en: '107 Malton Express', fr: '107 Malton Express' } },
    {
      id: '108',
      routeIds: ['108'],
      name: { en: '108 Financial Express', fr: '108 Financial Express' },
    },
    {
      id: '109',
      routeIds: ['109'],
      name: { en: '109 Meadowvale Express', fr: '109 Meadowvale Express' },
    },
    {
      id: '110',
      routeIds: ['110'],
      name: { en: '110 University Express', fr: '110 University Express' },
    },
    {
      id: '126',
      routeIds: ['126'],
      name: { en: '126 Burnhamthorpe Express', fr: '126 Burnhamthorpe Express' },
    },
    {
      id: '135',
      routeIds: ['135'],
      name: { en: '135 Eglinton Express', fr: '135 Eglinton Express' },
    },
  ],
  /** "Express" in the device and widget names. */
  linesName: { en: 'Express', fr: 'Express' },

  /** MiWay has no docked bike share of its own. */
  bike: null,

  /** The search example of the "Find a stop" answers: a network landmark. */
  examples: { search: 'City Centre Transit Terminal' },
};
