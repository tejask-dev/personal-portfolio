import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// The About ticket's plane flies to /life once: never on back, forward, reload,
// direct loads, new tabs, reduced motion or no script, and never in the way.
// QA_URL=http://127.0.0.1:4187[/prefix] node tests/vn-takeoff.mjs
const base = process.env.QA_URL?.replace(/\/$/, '');
assert.match(base || '', /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[^?#]+)?$/, 'Use a local preview');
const out = process.env.QA_OUTPUT || await mkdtemp(join(tmpdir(), 'vn-takeoff-'));
await mkdir(out, { recursive: true });

// Runs in every document before the site's scripts. Each frame, it notes when
// a [data-takeoff] is on screen and anything it does to the visitor's input.
function watchTakeoff() {
  const focusable = 'a[href],button,input,select,textarea,[tabindex]';
  const onScreen = el => {
    const r = el.getBoundingClientRect();
    return r.width * r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth &&
      (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true);
  };
  let log, t0;
  const flag = problem => log.problems.includes(problem) || log.problems.push(problem);
  const begin = since => { t0 = since; log = window.takeoffLog = { problems: [] }; };
  const frame = () => {
    const now = performance.now() - t0;
    for (const el of document.querySelectorAll('[data-takeoff]')) {
      for (const node of [el, ...el.querySelectorAll('*')].slice(0, 24)) {
        const r = node.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (hit && el.contains(hit) && !hit.closest('[inert]')) flag('catches pointer input');
      }
      if (!onScreen(el)) continue;
      log.seen ??= now;
      log.last = now;
      const opacity = Number(getComputedStyle(el).opacity);
      if (opacity > 0 && opacity < .98) log.faded = true;
      if (!el.closest('[aria-hidden="true"]')) flag('exposed to assistive technology');
      if (el.matches(focusable) || el.querySelector(focusable) || el.contains(document.activeElement)) flag('takes focus');
      if ([document.documentElement, document.body].some(n => n && getComputedStyle(n).overflowY === 'hidden')) flag('locks scrolling');
      if (document.documentElement.scrollWidth > innerWidth + 1) flag('widens the page');
    }
    requestAnimationFrame(frame);
  };
  begin(0);
  // A page restored from the back-forward cache must not resume a flight.
  addEventListener('pageshow', e => { if (e.persisted) begin(performance.now()); });
  requestAnimationFrame(frame);
}

let browser;
async function run(name, options, check) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript(watchTakeoff);
  const p = await ctx.newPage();
  const issues = [];
  p.setDefaultTimeout(7500);
  p.on('pageerror', e => issues.push(e.message));
  p.on('request', req => {
    if (!req.url().startsWith(base + '/') && req.url().startsWith('http')) issues.push(req.url());
  });
  try {
    await check(p);
    assert.deepEqual(issues, []);
    console.log('PASS', name);
  } catch (error) {
    // Keep going, so one run shows every behaviour still missing.
    process.exitCode = 1;
    console.log('FAIL', name, '\n   ', error.message);
  } finally { await ctx.close(); }
}
const shot = async (p, label) => p.screenshot({ path: join(out, 'takeoff-' + label + '.jpg'), quality: 92 });
// The page's own 0.52 s view transition already holds hit testing for about
// 0.5 s and Playwright retries at 500 ms steps. Two seconds still catches a
// flight that holds input for its whole length.
const act = async (target, how) => {
  if (how !== 'Enter') return target[how]({ timeout: 2000 });
  await target.focus();
  await target.page().keyboard.press('Enter');
};
// Nothing flew on this document in the 1.5 s after it loaded or was restored.
async function quiet(p, why) {
  await p.waitForLoadState('load');
  await p.waitForTimeout(1500);
  assert.equal((await p.evaluate(() => window.takeoffLog)).seen, undefined, why);
}

// Leave About by the ticket. The plane shows on arrival without holding the
// visitor back, a place picked mid-flight stands, and 3 s after arrival
// the plane has gone and New York City still works.
async function fly(p, how, shows = true) {
  await p.goto(base + '/#about');
  const ticket = p.locator('.life-ticket');
  await ticket.waitFor();
  const pressed = Date.now();
  await act(ticket, how);
  await p.waitForURL(base + '/life', { waitUntil: 'commit' });
  assert.ok(Date.now() - pressed < 1500, 'The ticket goes straight to /life');
  if (shows) {
    await p.waitForFunction(() => window.takeoffLog?.seen !== undefined, null, { timeout: 3000 });
    await shot(p, how);
  }
  const goa = p.getByRole('button', { name: 'Goa', exact: true });
  await goa.waitFor();
  await act(goa, how);
  await p.waitForFunction(() => performance.now() > 3100);
  const log = await p.evaluate(() => window.takeoffLog);
  assert.ok(!(log.last > 3000), 'The plane is gone within 3 s of arrival, last seen at ' + Math.round(log.last) + ' ms');
  assert.deepEqual(log.problems, [], 'The plane is decorative');
  assert.equal(await p.locator('[data-takeoff]:visible').count(), 0, 'Nothing is left behind');
  assert.equal(await goa.getAttribute('aria-pressed'), 'true', 'Touchdown keeps the place picked mid-flight');
  const nyc = p.getByRole('button', { name: 'New York City', exact: true });
  await act(nyc, how);
  assert.equal(await nyc.getAttribute('aria-pressed'), 'true');
  assert.equal(await p.locator('.atlas-caption strong').textContent(), 'New York City');
}

browser = await chromium.launch({ channel: 'chrome' });
try {
  await run('Uninterrupted takeoff draws the real globe, inks NYC and removes the layer', { viewport: { width: 1440, height: 900 } }, async p => {
    await p.goto(base + '/#about');
    const pass = p.locator('.life-ticket');
    await pass.hover();
    await pass.click();
    await p.waitForURL(base + '/life', {waitUntil: 'commit'});
    await p.locator('.in-flight.at-altitude').waitFor();
    await p.locator('.map-ready').waitFor();
    const peek = selector => p.locator(selector).evaluate(canvas => {
      const ctx = canvas.getContext('2d');
      // Sample the overlay and live globe separately. A moving plane alone
      // must not pass the check for globe motion.
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let ink = 0, hash = 0;
      for (let i = 0; i < data.length; i += 188) {
        if (data[i + 3]) ink++;
        hash = Math.imul(hash, 33) ^ data[i];
      }
      return { ink, hash };
    });
    const overlay = '[data-takeoff] canvas';
    const globe = '[data-globe]';
    const [a, earth] = await Promise.all([peek(overlay), peek(globe)]);
    assert.ok(a.ink > 500);
    assert.ok(earth.ink > 500);
    assert.equal(await p.locator('.passport-mark').evaluate(el => getComputedStyle(el).opacity), '0');
    assert.match(await p.locator('.flight-type div').textContent(), /Get to know me\./);
    await p.waitForTimeout(320);
    await shot(p, 'orbit');
    assert.notEqual((await peek(overlay)).hash, a.hash);
    assert.notEqual((await peek(globe)).hash, earth.hash);
    await p.locator('.in-flight.landed').waitFor();
    await p.locator('[data-takeoff]').waitFor({ state: 'detached' });
    await p.waitForFunction(() => getComputedStyle(document.querySelector('.passport-mark')).opacity === '1');
    const log = await p.evaluate(() => window.takeoffLog);
    assert.ok(log.last - log.seen > 2300 && log.last - log.seen < 3000);
    assert.deepEqual(log.problems, []);
    assert.equal(await p.locator('.passport-mark text').textContent(), 'NYC');
    assert.equal(await p.locator('[data-globe]').evaluate(el => getComputedStyle(el).opacity), '1');
    await shot(p, 'arrival');
  });

  await run('A delayed flight bundle cannot blank the journal or replay after recovery', {}, async p => {
    let resume;
    const hold = new Promise(resolve => { resume = resolve; });
    let requested = false;
    await p.route(/\/assets\/flight-[^/]+\.js$/, async r => {
      requested = true;
      await hold;
      await r.continue().catch(() => {});
    });
    try {
      await p.goto(base + '/#about');
      await p.locator('.life-ticket').click();
      await p.waitForURL(base + '/life', {waitUntil: 'commit'});
      await p.locator('.map-ready').waitFor();
      assert.ok(requested);
      await p.waitForFunction(() => !document.querySelector('[data-takeoff]') &&
        getComputedStyle(document.querySelector('.life')).opacity === '1', null, { timeout: 1200 });
    } finally { resume(); }
    await p.getByRole('button', {name:'Up next'}).click();
    await p.waitForTimeout(240);
    assert.equal(await p.locator('[data-takeoff]').count(), 0);
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Dominican Republic');
  });

  await run('A late main script never covers an already readable journal', {}, async p => {
    await p.goto(base + '/#about');
    const main = await p.locator('script[type=module][src]').first().getAttribute('src');
    let delayed = false;
    await p.route(new URL(main, p.url()).href, async route => {
      delayed = true;
      await new Promise(resolve => setTimeout(resolve, 850));
      await route.continue();
    });
    await p.locator('.life-ticket').click();
    await p.locator('.map-ready').waitFor();
    assert.ok(delayed);
    await quiet(p, 'Do not replay a late departure');
    assert.equal(await p.locator('.life').evaluate(el => getComputedStyle(el).opacity), '1');
  });

  await run('Slow coastlines fade the sky into a usable journal without a second flight', {}, async p => {
    let requests = 0;
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    await p.route('**/portfolio/life/land.bin', async route => {
      requests++;
      await hold;
      await route.continue();
    });
    try {
      await p.goto(base + '/#about');
      await p.locator('.life-ticket').click();
      await p.waitForURL(base + '/life', { waitUntil: 'commit' });
      await p.waitForFunction(() => window.takeoffLog?.faded && !document.querySelector('[data-takeoff]'));
      assert.equal(await p.locator('.life').evaluate(el => getComputedStyle(el).opacity), '1');
      await p.getByRole('button', { name: 'Up next' }).click();
    } finally { release(); }
    await p.locator('.map-ready').waitFor();
    assert.equal(requests, 1, 'The preload and map share one coastline request');
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Dominican Republic');
    assert.equal(await p.locator('[data-takeoff]').count(), 0);
  });

  await run('Older canvas drawing APIs still fly the pass', {}, async p => {
    await p.addInitScript(() => { delete CanvasRenderingContext2D.prototype.roundRect; });
    await p.goto(base + '/#about');
    await p.locator('.life-ticket').click();
    await p.locator('.in-flight.at-altitude').waitFor();
    await p.keyboard.press('Tab');
    assert.equal(await p.locator('[data-takeoff]').count(), 0);
  });

  await run('A blocked session store leaves the pass and map usable', {}, async p => {
    await p.addInitScript(() => Object.defineProperty(window, 'sessionStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); }
    }));
    await p.goto(base + '/#about');
    await p.locator('.life-ticket').click();
    await p.waitForURL(base + '/life');
    await p.locator('.map-ready').waitFor();
    await quiet(p, 'A blocked store cannot create a false departure');
  });

  await run('Switching to reduced motion interrupts a flight in progress', {}, async p => {
    await p.goto(base + '/#about');
    await p.locator('.life-ticket').click();
    await p.waitForURL(base + '/life');
    await p.locator('.in-flight.at-altitude').waitFor();
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.locator('[data-takeoff]').waitFor({state:'detached', timeout:600});
    await p.locator('[data-choice=next]').click();
    assert.equal(await p.locator('.passport-mark text').textContent(), 'DOM');
  });

  await run('A ticket click flies once; back, forward and reload stay still', { viewport: { width: 1440, height: 900 } }, async p => {
    await fly(p, 'click');
    await p.goBack();
    assert.equal(p.url(), base + '/#about');
    await quiet(p, 'Back to About leaves no plane');
    await p.goForward();
    await quiet(p, 'Forward to /life does not replay');
    await p.reload();
    await quiet(p, 'Reload does not replay');
  });

  await run('Enter on the ticket flies, and the keyboard keeps working', { viewport: { width: 1280, height: 800 } }, p => fly(p, 'Enter'));

  await run('A phone tap flies within the screen', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, p => fly(p, 'tap'));

  await run('A new-tab click and direct loads just open the page', { viewport: { width: 1440, height: 900 } }, async p => {
    await p.goto(base + '/#about');
    const [tab] = await Promise.all([
      p.context().waitForEvent('page'),
      p.locator('.life-ticket').click({ modifiers: ['ControlOrMeta'] }),
    ]);
    await tab.waitForURL(base + '/life');
    await quiet(tab, 'No flight in the new tab');
    assert.equal(p.url(), base + '/#about');
    await quiet(p, 'About stays put');
    await p.goto(base + '/life');
    await quiet(p, 'A later direct load does not fly');
  });

  await run('Reduced motion goes straight to the places', { reducedMotion: 'reduce' }, async p => {
    await p.goto(base + '/#about');
    await p.locator('.life-ticket').click();
    await p.waitForURL(base + '/life');
    await quiet(p, 'No flight with reduced motion');
  });

  await run('Without JavaScript the ticket is a plain link', { javaScriptEnabled: false }, async p => {
    await p.goto(base + '/#about');
    const ticket = p.getByRole('link', { name: /Get to know me/ });
    assert.equal(await ticket.evaluate(el => el.href), base + '/life');
    await ticket.scrollIntoViewIfNeeded();
    await ticket.click();
    await p.waitForURL(base + '/life');
    assert.equal(await p.locator('[data-takeoff]:visible').count(), 0);
    assert.match(await p.locator('main').innerText(), /New York City/);
  });
} finally { await browser.close(); }

// Other engines may skip the flight, but must arrive and never leave it behind.
for (const engine of [webkit, firefox]) {
  browser = await engine.launch();
  try {
    const options = engine === webkit ?
      { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } :
      { viewport: { width: 844, height: 390 }, hasTouch: true };
    await run(engine.name() + ' tap arrives and nothing lingers', options, p => fly(p, 'tap', false));
  } finally { await browser.close(); }
}
