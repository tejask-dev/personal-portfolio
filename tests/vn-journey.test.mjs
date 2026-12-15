import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { places, lifts } from '../client/src/vn/life/data.ts';
import { camera, halftone, vector, wrap } from '../client/src/vn/life/geo.ts';
import { readingRoutes, renderPage } from '../client/src/vn/templates.ts';
import { stampFor } from '../client/src/vn/life/stamps.ts';

test('Every owner-supplied stop and lift is accessible without JavaScript', () => {
  assert.ok(readingRoutes.includes('/life'));
  assert.match(renderPage('/', '/prefix/').body, /class="life-ticket" href="\/prefix\/life"/);
  const journey = renderPage('/life', '/prefix/');
  for (const place of places.visited) {
    assert.ok(journey.body.includes(place.name));
    assert.ok(!places.bucket.includes(place) && !places.next.includes(place));
  }
  for (const name of ['New York City', 'Vancouver', 'California', 'Mexico', 'Goa', 'Bangkok']) {
    assert.ok(places.visited.some(p => p.name === name));
    assert.match(stampFor(name), /^<svg/);
  }
  assert.ok(journey.body.includes('New York solo for Stan Launchpad'));
  assert.ok(journey.body.includes('/prefix/case-studies/anticipy'));
  assert.deepEqual(lifts.map(lift => [lift.name, lift.weight, lift.reps]), [
    ['Bench press', '255', 2], ['Leg press', '1,200', 6], ['Dumbbell shoulder press', '90', 8],
  ]);
  for (const { weight, reps } of lifts) assert.ok(journey.body.includes(weight + ' lb × ' + reps));
  assert.deepEqual(places.next.map(p => p.name), ['Dominican Republic']);
  assert.equal(places.bucket.length, 0);
  assert.match(journey.body, /Up next · Dominican Republic/);
  assert.match(stampFor(places.next[0].name), />DOM</);
  assert.ok(!places.visited.some(p => p.name === places.next[0].name));
  assert.doesNotMatch(journey.body, /\b\d{1,2}(st|nd|rd|th)\b|\b\d{4}-\d\d-\d\d\b/i);
  assert.doesNotMatch(journey.body, /one.rep max|world record|personal best/i);
});

test('Visible pins round trip through the camera under rotation, including across the date line', () => {
  for (const angle of [-179, -74, 0, 89, 151, 179]) {
    const view = camera({ lon: angle, lat: 28 });
    for (const pin of [...places.visited, ...places.next, { lon: -179.95, lat: 68 }]) {
      const projected = view.project(vector(pin));
      if (projected.z <= .001) continue;
      const result = view.invert(projected.x, projected.y);
      assert.ok(Math.abs(wrap(result.lon - pin.lon)) < 1e-6);
      assert.ok(Math.abs(result.lat - pin.lat) < 1e-6);
    }
    assert.equal(view.invert(.8, .8), undefined);
  }
  assert.equal(wrap(358), -2);
});

test('Bundled cartography is complete, on land at the sampled points and searchable offline', async () => {
  const map = await readFile('client/public/portfolio/life/land.bin');
  const points = halftone(map);
  assert.ok(points.length > 9000 && points.length < 15000);
  assert.throws(() => halftone(map.subarray(1)));
  const isLand = (lat, lon) => {
    const x = Math.floor((lon + 180) * 2);
    return Boolean(map[Math.floor((90 - lat) * 2) * 90 + (x >> 3)] & 1 << (x & 7));
  };
  assert.ok(isLand(43.0, -102) && isLand(25, 27) && isLand(-22, 135));
  assert.ok(!isLand(-10, -136) && !isLand(30, -48));
  const cities = JSON.parse(await readFile('client/public/portfolio/life/cities.json', 'utf8'));
  assert.ok(cities.length > 1400 && cities.some(([name]) => name === 'Japan'));
  assert.ok(cities.every(([name, code, lon, lat]) => name && code && code !== '-99' && Math.abs(lon) <= 180 && Math.abs(lat) <= 90));
});
