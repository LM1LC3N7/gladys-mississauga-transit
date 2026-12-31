// -----------------------------------------------------------------------------
// The stop table (gtfs/) and the script that generates it.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  fold,
  normalizeRoute,
  routeLabel,
  searchStops,
  stopByCode,
  stopsNear,
} from '../src/api/stops.js';
import {
  buildRoutes,
  buildStops,
  parseCsv,
  routeLabel as gtfsRouteLabel,
  zipEntries,
} from '../scripts/update-stops.mjs';
import { NETWORK, tidyName } from '../src/network.js';

test('a stop code gives its name, its position and its GTFS stop_ids', () => {
  const stop = stopByCode('1402');
  assert.equal(stop.name, 'City Centre Transit Terminal Platform D');
  assert.deepEqual(stop.ids, ['1402']);
  assert.deepEqual(stop.query, ['1402']);
  assert.equal(stop.scheduleOnly, false);
  // MiWay codes have four digits: "477" is typed for stop 0477.
  assert.equal(stopByCode('0477').name, 'City Centre Transit Terminal Platform E');
  assert.equal(stopByCode('477'), stopByCode('0477'));
  assert.equal(stopByCode(' 477 '), stopByCode('0477'));
  // Never padded past four digits, nor for something else than digits.
  assert.equal(stopByCode('00477'), null);
  assert.equal(stopByCode('47a'), null);
  // The stations ("place_ccterm") have no stop_code: not in the table.
  assert.equal(stopByCode('place_ccterm'), null);
  assert.equal(stopByCode('00000'), null);
});

test('route ids become the labels riders use', () => {
  assert.equal(routeLabel('17'), '17');
  assert.equal(routeLabel('109'), '109');
  assert.equal(routeLabel('nope'), null);
  assert.equal(normalizeRoute(' 017 '), '17');
  assert.equal(normalizeRoute('0'), '0');
  assert.equal(normalizeRoute('45a'), '45A');
});

test('a route id of the feed is looked up in the table only', () => {
  assert.equal(routeLabel('constructor'), null);
  assert.equal(routeLabel('toString'), null);
});

test('what a sister network says of its routes', (t) => {
  const own = { routeLabel: NETWORK.routeLabel, keepRouteZeros: NETWORK.keepRouteZeros };
  t.after(() => Object.assign(NETWORK, own));
  // Hamilton, Guelph: the table of the day first, then the one shipped.
  NETWORK.routeLabel = (id) => (id === '5829' ? '10' : null);
  assert.deepEqual(['5829', '17', 'nope'].map(routeLabel), ['10', '17', null]);
  // Rome: "05" and "5" are two lines.
  NETWORK.keepRouteZeros = true;
  assert.equal(normalizeRoute(' 05b '), '05B');
});

test('the stops near a point come closest first, within the radius', () => {
  // City Centre Transit Terminal, Platform E.
  const near = stopsNear({ lat: 43.593809, lon: -79.646228 }, 150);
  assert.ok(near.length > 1);
  assert.ok(near.every((stop) => stop.distance <= 150));
  assert.deepEqual(
    near.map((stop) => stop.distance),
    [...near.map((stop) => stop.distance)].sort((a, b) => a - b),
  );
  assert.equal(near[0].code, '0477');
});

test('the search matches every word of the query, or the code itself', () => {
  // Two stops of a crossing share a name, not a code.
  const codes = searchStops('city centre dr at square one dr').map((stop) => stop.code);
  assert.ok(codes.includes('0481') && codes.includes('0666'), codes.join());
  assert.equal(searchStops('1402')[0].code, '1402');
  assert.deepEqual(searchStops('   '), []);
  assert.equal(fold('Côte-des-Neiges'), 'cote des neiges');
});

test('the feed names, in capitals, read in mixed case; acronyms stay', () => {
  assert.equal(tidyName('HURONTARIO / EGLINTON'), 'Hurontario / Eglinton');
  assert.equal(tidyName('PORT CREDIT GO STATION'), 'Port Credit GO Station');
  assert.equal(tidyName('CCTT PLATFORM E (EAST)'), 'CCTT Platform E (East)');
  // A name already in mixed case is the operator's choice (MiWay's are).
  assert.equal(tidyName('Burnhamthorpe Rd At Cawthra Rd'), 'Burnhamthorpe Rd At Cawthra Rd');
  assert.equal(stopByCode('1277').name, 'Burnhamthorpe Rd At Cawthra Rd');
  // MiWay routes keep their short name ("101", "45A").
  assert.equal(
    gtfsRouteLabel({ route_id: '101', route_short_name: '101', route_long_name: 'Dundas Express' }),
    '101',
  );
});

test('the CSV parser handles quotes, commas in fields and a byte order mark', () => {
  const rows = parseCsv('﻿stop_id,stop_name\r\n1,"Main St, ""North"""\n2,Plain\n');
  assert.deepEqual(rows, [
    { stop_id: '1', stop_name: 'Main St, "North"' },
    { stop_id: '2', stop_name: 'Plain' },
  ]);
});

test('the stop table groups the platforms of a station under its code', () => {
  const rows = parseCsv(
    [
      'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station',
      'S,3009,RIDEAU,45.4262,-75.6917,1,',
      'A,3009,RIDEAU A,45.4261,-75.6916,0,S',
      'B,3009,RIDEAU B,45.4263,-75.6918,0,S',
      'E,,RIDEAU ENTRANCE,45.4263,-75.6918,2,S',
      'X,0513,WOODROFFE / STRANDHERD,45.27,-75.75,0,',
      'Y,0513,STRANDHERD / WOODROFFE,45.27,-75.75,0,',
      'Z,,NO CODE,45,-75,0,',
    ].join('\n'),
  );
  const stops = buildStops(rows, (row) => row.stop_name);
  assert.deepEqual(stops, [
    ['0513', 'WOODROFFE / STRANDHERD', 45.27, -75.75, ['X', 'Y'], ['X', 'Y']],
    ['3009', 'RIDEAU', 45.4262, -75.6917, ['S', 'A', 'B'], ['S']],
  ]);
  assert.equal(gtfsRouteLabel({ route_id: '1', route_short_name: '099' }), '99');
  // A network versioning its route_ids (ETS): the short name maps too.
  assert.deepEqual(
    buildRoutes([
      { route_id: '201-20786', route_short_name: '201' },
      { route_id: '201-20801', route_short_name: '201' },
      { route_id: '7', route_short_name: '7' },
    ]),
    { 7: '7', 201: '201', '201-20786': '201', '201-20801': '201' },
  );
  assert.equal(
    gtfsRouteLabel({ route_id: '2', route_short_name: '', route_long_name: 'Expo Line' }),
    'Expo Line',
  );
});

test('the ZIP reader finds a deflated file in an archive', () => {
  const name = Buffer.from('stops.txt');
  const content = Buffer.from('stop_id\n1\n');
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  const zip = Buffer.concat([local, name, data, central, name, end]);
  const entries = zipEntries(zip);
  assert.equal(entries.get('stops.txt')().toString(), 'stop_id\n1\n');
  assert.throws(() => zipEntries(Buffer.alloc(40)), /Not a ZIP/);
});

test('the City of Mississauga terms travel with the data and every text', async () => {
  const { readFileSync } = await import('node:fs');
  const url = NETWORK.gtfs.termsUrl;
  assert.match(url, /^http:\/\/www5\.mississauga\.ca\/.*TermsofUse\.pdf$/);
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const path of ['README.md', 'docs/en.md', 'docs/fr.md', 'THIRD_PARTY_NOTICES.md']) {
    assert.ok(read(path).includes(url), `${path} lacks the terms URL`);
  }
  for (const path of ['gtfs/stops.json', 'gtfs/routes.json']) {
    assert.equal(JSON.parse(read(path)).terms, url, `${path} lacks the terms field`);
  }
  assert.ok(read('scripts/update-stops.mjs').includes('NETWORK.gtfs.termsUrl'));
});
