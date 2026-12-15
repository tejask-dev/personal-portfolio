import assert from 'node:assert/strict';
import test from 'node:test';
import { readCalendar } from '../scripts/github-contributions.mjs';
import activity from '../api/github-activity.js';
import { localLight } from '../client/src/vn/shore-clock.ts';
import snapshot from '../client/src/data/github.json' with { type: 'json' };

test('hours use the visitor clock and all three scenes have exact boundaries', () => {
  assert.deepEqual(
    Array.from({ length: 24 }, (_, hour) => localLight(hour)),
    [...Array(5).fill('night'), ...Array(10).fill('dawn'), ...Array(5).fill('dusk'), ...Array(4).fill('night')]
  );
});
const today = new Date('2026-01-03T19:15:00Z');
const calendar = (total = '1,003') => `
  <h2 id="js-contribution-activity-description">${total} contributions in 2026</h2>
  <td data-date="2026-01-02" id="contribution-day-component-1-2"></td>
  <td data-date="2026-01-01" id="contribution-day-component-1-1"></td>
  <td data-date="2026-01-04" id="contribution-day-component-1-4"></td>
  <td data-date="2026-01-03" id="contribution-day-component-1-3"></td>
  <tool-tip for="contribution-day-component-1-3">1 contribution on January 3rd.</tool-tip>
  <tool-tip for="contribution-day-component-1-1">No contributions on January 1st.</tool-tip>
  <tool-tip for="contribution-day-component-1-2">1,002 contributions on January 2nd.</tool-tip>`;

test('map dates by ID, trim future dates and distinguish counts from levels', () => {
  assert.deepEqual(readCalendar(calendar(), 2026, today), { year: 2026, counts: [0, 1002, 1] });
  assert.throws(() => readCalendar(calendar('1,000'), 2026, today));
  assert.throws(() => readCalendar(calendar().replace('1,002 contributions', 'missing'), 2026, today));
  assert.throws(() => readCalendar(calendar().replace('01-02', '01-03'), 2026, today));
  assert.throws(() => readCalendar('<html>temporarily unavailable</html>', 2026, today));
});

test('snapshot exposes just dated public counts', () => {
  assert.equal(snapshot[0].year, 2025);
  assert.equal(snapshot[0].counts.length, 365);
  for (const [i, item] of snapshot.entries()) {
    assert.deepEqual(Object.keys(item), ['year', 'counts']);
    assert.equal(item.year, 2025 + i);
    assert.ok(item.counts.length > 0 && item.counts.length <= 366);
    assert.ok(item.counts.every((n) => Number.isSafeInteger(n) && n >= 0));
  }
});

test('public endpoint ignores inputs, degrades safely, accepts GET and HEAD only', async (t) => {
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.code = code;
      return this;
    },
    end() {},
    json() {
      assert.fail('Unverified data escaped');
    },
  };
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('invalid data'));
  await activity({ method: 'POST' }, res);
  assert.equal(res.code, 405);
  assert.equal(upstream.mock.calls.length, 0);
  for (const method of ['GET', 'HEAD']) {
    await activity({ method, query: { login: 'other' }, headers: { Authorization: 'example' } }, res);
    assert.equal(res.code, 503);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    const [url, options] = upstream.mock.calls.at(-1).arguments;
    assert.equal(url.origin + url.pathname, 'https://github.com/users/tejask-dev/contributions');
    assert.equal(url.searchParams.has('login'), false);
    assert.equal('Authorization' in options.headers, false);
    assert.equal(options.redirect, 'error');
  }
});
