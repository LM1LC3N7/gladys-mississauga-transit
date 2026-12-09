// -----------------------------------------------------------------------------
// The Express route status, from the MiWay GTFS-Realtime service alerts.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAlert,
  fetchLineStatus,
  boundMessage,
  isActive,
  MAX_MESSAGE,
  LINE_STATUS,
  parseAlerts,
  pickText,
} from '../src/api/lines.js';
import { clearRealtimeCache } from '../src/api/realtime.js';
import { decodeAlerts } from '../src/api/gtfsRealtime.js';
import { normalizeConfig } from '../src/config.js';
import { NETWORK } from '../src/network.js';
import { alertsFeed, lineAlert, routeOf } from './helpers/fixtures.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const NOW_MS = 1_760_100_000_000;
const NOW = NOW_MS / 1000;
const ALERTS = new URL(NETWORK.realtime.alertsUrl).pathname;

const statuses = (status) => Object.fromEntries(status.lines.map((line) => [line.id, line.status]));
const read = (alerts, language = 'en') =>
  parseAlerts(decodeAlerts(alertsFeed(alerts)), { language, now: NOW_MS });

beforeEach(() => clearRealtimeCache());
afterEach(() => restoreFetch());

test('no alert: every line runs normally', () => {
  const status = read([]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL && !line.message));
  assert.deepEqual(
    status.lines.map((line) => line.id),
    NETWORK.lines.map((line) => line.id),
  );
});

test('a line alert disrupts its line only, with its message', () => {
  const status = read([lineAlert('109')], 'fr');
  assert.equal(statuses(status)['109'], LINE_STATUS.DISRUPTED);
  assert.equal(statuses(status)['103'], LINE_STATUS.NORMAL);
  // No French text: the English one rather than nothing.
  assert.equal(
    status.lines.find((line) => line.id === '109').message,
    '109 Meadowvale Express: detour on Meadowvale Blvd.',
  );
});

test('station, accessibility and future alerts leave the line running', () => {
  const status = read([
    // An elevator: an accessibility issue.
    lineAlert('103', 'Elevator out of service at City Centre Transit Terminal', { effect: 11 }),
    // A platform closed at a station of the line.
    lineAlert('110', 'Platform closed', {
      effect: 9,
      informedEntities: [{ routeId: routeOf('110'), stopId: '1406' }],
    }),
    // Next weekend's closure, announced today.
    lineAlert('109', 'Weekend closure', {
      activePeriods: [{ start: NOW + 86_400 * 5, end: NOW + 86_400 * 6 }],
    }),
  ]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL));
});

test('a detour is a notice, the worst status wins, messages of that status only', () => {
  const status = read([
    lineAlert('110', 'Trains run on a modified schedule.', { effect: 6 }),
    lineAlert('103', 'Shuttle buses replace trains.', { effect: 4 }),
    lineAlert('103', 'No service between Meadowvale Town Centre and City Centre Transit Terminal.'),
  ]);
  assert.equal(statuses(status)['110'], LINE_STATUS.NOTICE);
  const metro = status.lines.find((line) => line.id === '103');
  assert.equal(metro.status, LINE_STATUS.DISRUPTED);
  assert.equal(
    metro.message,
    'No service between Meadowvale Town Centre and City Centre Transit Terminal.',
  );
});

test('helpers: texts, periods, effects', () => {
  const texts = [
    { text: 'Hello', language: 'en-CA' },
    { text: 'Bonjour', language: 'fr' },
  ];
  assert.equal(pickText(texts, 'fr'), 'Bonjour');
  assert.equal(pickText(texts, 'en'), 'Hello');
  assert.equal(pickText([{ text: 'Only' }], 'fr'), 'Only');
  assert.equal(pickText(undefined, 'fr'), '');
  assert.equal(isActive({ activePeriods: [] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ start: NOW - 10 }] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ end: NOW - 10 }] }, NOW), false);
  assert.equal(classifyAlert({ effect: 3 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7, severity: 4 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7 }), LINE_STATUS.NOTICE);
});

test('a MiWay title naming the route only gives way to the description', async () => {
  const described = (title, description) =>
    lineAlert('109', title, {
      effect: 7, // OTHER_EFFECT: a notice
      descriptionText: description === null ? [] : [{ text: description, language: 'en' }],
    });
  stubFetch({
    [ALERTS]: alertsFeed([
      described('109 Meadowvale Express', 'Detour on Meadowvale Blvd until December 20.'),
      {
        ...described('45/45A Winston Churchill', 'Stop moved.'),
        informedEntities: [{ routeId: '101' }],
      },
      // A real title is kept; a route title without description too.
      {
        ...described('Detour: Eglinton at Hurontario', 'Long text.'),
        informedEntities: [{ routeId: '135' }],
      },
      { ...described('126 Burnhamthorpe Express', null), informedEntities: [{ routeId: '126' }] },
    ]),
  });
  const status = await fetchLineStatus(normalizeConfig(), { now: NOW_MS });
  const message = (id) => status.lines.find((line) => line.id === id).message;
  assert.equal(message('109'), 'Detour on Meadowvale Blvd until December 20.');
  assert.equal(message('101'), 'Stop moved.');
  assert.equal(message('135'), 'Detour: Eglinton at Hurontario');
  assert.equal(message('126'), '126 Burnhamthorpe Express');
  assert.equal(statuses(status)['109'], LINE_STATUS.NOTICE);
});

test('the status is read from the open alerts feed, without a key', async () => {
  const calls = stubFetch({ [ALERTS]: alertsFeed([lineAlert('109')]) });
  const status = await fetchLineStatus(normalizeConfig(), { now: NOW_MS });
  assert.equal(statuses(status)['109'], LINE_STATUS.DISRUPTED);
  assert.equal(calls[0].url, NETWORK.realtime.alertsUrl);
  // Some operators refuse a strict protobuf Accept header (HTTP 406): */* is kept.
  assert.match(calls[0].headers.Accept, /\*\/\*/);
});

test('a title that only starts with a number is not a route name', () => {
  const tidy = (titles, description = 'What happens.') =>
    NETWORK.realtime.tidyAlerts({
      timestamp: 1,
      alerts: [
        {
          headerText: titles.map((text) => ({ text, language: 'en' })),
          descriptionText: [{ text: description, language: 'en' }],
        },
      ],
    }).alerts[0].headerText[0].text;
  // A sentence or a count after the number: a real title, kept.
  assert.equal(tidy(['101 Dundas Express detour.']), '101 Dundas Express detour.');
  assert.equal(tidy(['101 Dundas Express 2']), '101 Dundas Express 2');
  assert.equal(tidy(['10 Bristol: detour']), '10 Bristol: detour');
  assert.equal(tidy(['Detour']), 'Detour');
  // Route names alone give way to the description...
  assert.equal(tidy(['10 Bristol']), 'What happens.');
  assert.equal(tidy(['45/45A Winston Churchill']), 'What happens.');
  // ...but only when every title is one: a mix keeps its titles.
  assert.equal(tidy(['10 Bristol', '10 Bristol: detour']), '10 Bristol');
  assert.equal(tidy(['10 Bristol', 'Detour on Bristol']), '10 Bristol');
});

test('the message of a line is bounded, cut at a word', () => {
  const long = Array.from({ length: 4000 }, (_, index) => `word${index}`).join(' ');
  const status = read([lineAlert('109', long)]);
  const message = status.lines.find((line) => line.id === '109').message;
  assert.ok(message.length <= MAX_MESSAGE, `length ${message.length}`);
  assert.ok(message.length > MAX_MESSAGE - 20);
  assert.ok(message.endsWith('…'));
  assert.match(message.slice(0, -1), /word\d+$/);
  assert.equal(boundMessage('short'), 'short');
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE)), 'x'.repeat(MAX_MESSAGE));
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE + 1)).length, MAX_MESSAGE);
});
