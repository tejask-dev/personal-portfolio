import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const base = process.env.QA_URL?.replace(/\/$/, '');
assert.match(base || '', /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[^?#]+)?$/, 'Use a local preview');
const out = process.env.QA_OUTPUT || await mkdtemp(join(tmpdir(), 'vn-life-'));
await mkdir(out, { recursive: true });
let browser;
async function run(name, options, check, permittedPlayer) {
  const ctx = await browser.newContext(options);
  const p = await ctx.newPage();
  const issues = [];
  p.setDefaultTimeout(7500);
  p.on('pageerror', e => issues.push(e.message));
  p.on('request', req => {
    if (!req.url().startsWith(base + '/') && req.url().startsWith('http') && req.url() !== permittedPlayer) issues.push(req.url());
  });
  try {
    await check(p);
    assert.deepEqual(issues, []);
    console.log('PASS', name);
  } finally { await ctx.close(); }
}
const mark = async (p, id) => {
  await p.locator('.life-nav a[href="#' + id + '"]').click();
  await p.waitForFunction(id => document.querySelector('.life').dataset.scene === id, id);
  await p.waitForTimeout(650);
};
const shot = async (p, label) => p.screenshot({ path: join(out, label + '.jpg'), quality: 92 });
const pixels = c => {
  const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let v = 0;
  for (let i = 0; i < a.length; i += 116) v = (Math.imul(31, v) + a[i]) | 0;
  return v;
};
async function access(p, name) {
  const scan = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(scan.violations.map(v => [v.id, v.nodes.map(n => n.target)]), [], name);
}
const widthOK = async p => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

browser = await chromium.launch({ channel: 'chrome' });
try {
  await run('A single optional ticket, six stops, drag, guest picks and no external lookup', { viewport: { width: 1440, height: 900 } }, async p => {
    await p.goto(base + '/#about');
    await p.locator('.life-ticket').waitFor();
    assert.equal(await p.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('/portfolio/life/'))), false);
    await p.locator('.life-ticket').focus();
    await p.keyboard.press('Enter');
    await p.waitForURL(base + '/life');
    await p.locator('.map-ready').waitFor();
    await p.locator('[data-takeoff]').waitFor({state:'detached'});
    await access(p, 'Places');
    await shot(p, 'globe');
    const globe = p.locator('[data-globe]');
    const box = await globe.boundingBox();
    const before = await globe.evaluate(pixels);
    await p.mouse.move(box.x + box.width * .39, box.y + box.height * .37);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width * .64, box.y + box.height * .51, { steps: 8 });
    await p.mouse.up();
    await p.waitForTimeout(620);
    assert.notEqual(before, await globe.evaluate(pixels));
    for (const [name, code] of [['Vancouver','YVR'], ['California','CA'], ['Mexico','MX'], ['Goa','GOA'], ['New York City','NYC'], ['Bangkok','BKK']]) {
      const stop = p.getByRole('button', { name, exact: true });
      await stop.focus();
      await p.keyboard.press('Space');
      assert.equal(await stop.getAttribute('aria-pressed'), 'true');
      assert.equal(await p.locator('.passport-mark text').textContent(), code);
      assert.equal(await p.locator('.atlas-caption strong').textContent(), name);
    }
    await p.waitForTimeout(1400);
    await shot(p, 'bangkok');
    await p.getByRole('button', { name: 'Up next' }).click();
    const search = p.locator('#suggest-city');
    assert.equal(await search.isVisible(), false);
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Dominican Republic');
    assert.equal(await p.locator('.passport-mark text').textContent(), 'DOM');
    await p.waitForTimeout(1300);
    await shot(p, 'up-next');
    await p.locator('[data-suggest]').click();
    await search.fill('New Yo');
    await p.locator('.city-results button').first().waitFor();
    assert.equal(await p.locator('.city-results button').count(), 1, 'NYC appears once');
    await search.fill('Van');
    assert.equal(await p.locator('.city-results button').filter({ hasText: 'Vancouver' }).count(), 2, 'Both Vancouvers are real options');
    await search.fill('Jap');
    await p.getByRole('button', { name: 'Japan, Asia', exact: true }).click();
    assert.match(await p.locator('.suggest-trip').getAttribute('href'), /^mailto:tejas\.kaushik@outlook\.com\?.*Japan/);
    await p.getByRole('button', { name: 'Bucket list' }).click();
    assert.equal(await search.inputValue(), '');
    await search.press('Enter');
    assert.equal(await p.locator('.suggest-trip').getAttribute('href'), null, 'No hidden pin from a different list');
    await search.fill('Taipei');
    await p.locator('.city-results button').first().waitFor();
    await search.press('Enter');
    assert.match(await p.locator('#place-status').innerText(), /Your suggestion, Taipei/);
    await p.locator('[data-pin]').click();
    assert.equal(await search.inputValue(), '');
    await search.press('Enter');
    assert.equal(await search.inputValue(), '', 'A cleared result stays cleared');
    await search.fill('43.7, -79.4');
    await search.press('Enter');
    assert.match(await search.inputValue(), /43.7° N/);
    await globe.click({ position: { x: Math.round(box.width * .45), y: Math.round(box.height * .38) } });
    assert.doesNotMatch(await search.inputValue(), /43.7° N/);
    await p.getByRole('button', { name: 'Up next' }).click();
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Dominican Republic');
    await p.locator('[data-suggest]').click();
    assert.equal(await search.inputValue(), 'Japan, Asia');
    await p.getByRole('button', { name: 'Been to' }).click();
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Bangkok');
    assert.equal(await p.locator('.journey-pins button').count(), 6);
    assert.doesNotMatch(await p.locator('.journey-pins').innerText(), /Japan/);
    await p.reload();
    await p.getByRole('button', { name: 'Up next' }).click();
    await p.locator('[data-suggest]').click();
    assert.equal(await search.inputValue(), '');
    await access(p, 'Visitor suggestion');
  });

  await run('Lift selection, joint motion, independent sets of two, six and eight reps', { viewport: { width: 1440, height: 900 } }, async p => {
    await p.goto(base + '/life#lifts');
    await p.locator('[data-press]').waitFor();
    await p.waitForTimeout(800);
    const athlete = p.locator('[data-athlete]');
    const rep = p.locator('[data-press]');
    for (const [i, weight] of ['255', '1,200', '90'].entries()) {
      await p.locator('[data-lift]').nth(i).click();
      assert.ok((await p.locator('.iron-art').textContent()).includes(weight));
      const before = await athlete.innerHTML();
      await rep.click();
      await p.waitForTimeout(370);
      assert.notEqual(await athlete.innerHTML(), before);
      assert.match(await p.locator('.lift-count').innerText(), /Your reps · 1/);
      await shot(p, 'lift-' + i);
    }
    await rep.focus();
    for (let i = 1; i < 8; i++) await p.keyboard.press('Enter');
    assert.match(await p.locator('.lift-count').innerText(), /8 of 8/);
    await p.locator('[data-lift]').first().click();
    assert.equal(await p.locator('.lift-count').innerText(), 'Your reps · 1 of 2');
    await rep.click();
    assert.match(await p.locator('.lift-count').innerText(), /2 of 2/);
    await p.locator('[data-lift]').nth(1).click();
    await rep.focus();
    for (let i = 1; i < 6; i++) await p.keyboard.press('Space');
    assert.match(await p.locator('.lift-count').innerText(), /6 of 6/);
    await p.locator('[data-lift]').last().click();
    assert.match(await p.locator('.lift-count').innerText(), /8 of 8/);
    await p.locator('[data-reset]').focus();
    await p.keyboard.press('Space');
    assert.equal(await p.locator('[data-press]').evaluate(el => el === document.activeElement), true);
    assert.match(await p.locator('.lift-count').innerText(), /0 of 8/);
    await access(p, 'Lifting');
  });

  await run('Mixer, lyrics, mute and chapter changes share one user-activated output', { viewport: { width: 1366, height: 820 } }, async p => {
    await p.addInitScript(() => {
      window.osc = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) { window.osc++; return start.apply(this, args); };
      window.getMic = false;
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.getMic = true; throw Error('unexpected mic'); };
    });
    await p.goto(base + '/life#music');
    await p.locator('[data-deck]').waitFor();
    await p.waitForTimeout(900);
    assert.equal(await p.evaluate(() => window.osc), 0);
    await p.evaluate(() => {
      window.soundChanges = [];
      document.querySelector('.life').addEventListener('life:sound', e => window.soundChanges.push(e.detail));
    });
    await p.locator('[data-groove]').click();
    await p.waitForFunction(() => window.osc > 4);
    assert.equal(await p.evaluate(() => window.soundChanges.includes(false)), false, 'No false mute on first play');
    await p.locator('[data-track]').nth(1).click();
    assert.equal(await p.locator('[data-track]').nth(1).getAttribute('aria-pressed'), 'false');
    await p.locator('[data-silent]').click();
    assert.equal(await p.locator('[data-silent]').textContent(), 'Unmute');
    const muted = await p.evaluate(() => window.osc);
    assert.equal(await p.locator('[data-sound-toggle]').getAttribute('aria-pressed'), 'false');
    await p.waitForTimeout(620);
    assert.equal(await p.evaluate(() => window.osc), muted);
    await p.locator('[data-choice="karaoke"]').click();
    assert.equal(await p.locator('.playing').count(), 0);
    assert.equal(await p.locator('iframe').count(), 0);
    assert.match(await p.locator('.deck-pick').innerText(), /Beauty and a Beat/);
    await p.locator('.vinyl').evaluate(el => Promise.allSettled(el.getAnimations().map(a => a.finished)));
    await shot(p, 'favourite');
    await access(p, 'Karaoke pick');
    await p.locator('[data-flip-song]').click();
    await p.locator('[data-groove]').click();
    await p.locator('.sung').first().waitFor();
    await p.locator('[data-silent]').click();
    await p.waitForFunction(v => window.osc > v, muted);
    await p.waitForTimeout(530);
    await shot(p, 'karaoke');
    await access(p, 'Karaoke');
    await mark(p, 'places');
    assert.equal(await p.locator('.playing').count(), 0);
    assert.equal(await p.evaluate(() => window.getMic), false);
  });

  const song = 'https://embed.music.apple.com/us/album/beauty-and-a-beat-feat-nicki-minaj/1440804754?i=1440805856';
  await run('Opening the preview is opt-in. Escape and Close both discard the player', { viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' }, async p => {
    let loads = 0;
    await p.route(song, route => {
      loads++;
      return route.fulfill({contentType:'text/html', body:'<title>Test player</title><button>Play</button>'});
    });
    await p.goto(base + '/life#music');
    await p.locator('[data-choice=karaoke]').click();
    assert.equal(loads, 0);
    const preview = p.locator('[data-sing]');
    const full = p.getByRole('link', {name:'Sing karaoke'});
    assert.equal(await full.getAttribute('href'), 'https://www.youtube.com/watch?v=xO3u3T8ztsA');
    for (const escape of [true, false]) {
      await preview.click();
      const frame = p.locator('dialog iframe');
      await p.frameLocator('dialog iframe').getByText('Play').waitFor();
      assert.equal(await frame.getAttribute('src'), song);
      assert.doesNotMatch(await frame.getAttribute('allow'), /autoplay|microphone|camera/);
      assert.equal(await p.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
      if (escape) await p.keyboard.press('Escape');
      else await p.locator('[data-end-song]').click();
      await frame.waitFor({state:'detached'});
      assert.equal(await preview.evaluate(el => el === document.activeElement), true);
    }
    assert.equal(loads, 2);
  }, song);

  await run('The page works when the atlas assets fail', {}, async p => {
    await p.route('**/life/land.bin', r => r.abort());
    await p.route('**/life/cities.json', r => r.abort());
    await p.goto(base + '/life');
    await p.locator('.map-offline').waitFor();
    assert.match(await p.locator('#place-status').innerText(), /unavailable/);
    await p.locator('[data-choice="bucket"]').click();
    await p.locator('#suggest-city').fill('25, -46');
    await p.locator('#suggest-city').press('Enter');
    assert.match(await p.locator('#place-status').innerText(), /Your suggestion/);
    await mark(p, 'lifts');
    await p.locator('[data-press]').click();
    assert.match(await p.locator('.lift-count').innerText(), /1/);
  });

  await run('A printout has the places, training log and four lyrics with no controls', {}, async p => {
    await p.goto(base + '/life#music');
    await p.locator('[data-deck]').waitFor();
    await p.emulateMedia({ media: 'print' });
    const main = await p.locator('main').innerText();
    assert.match(main, /Vancouver.*Bangkok/);
    assert.match(main, /90 lb × 8/);
    assert.match(main, /That was three songs ago/);
    assert.doesNotMatch(main, /Play record|Lift a rep|Pin it/);
  });

  await run('A slow record stylesheet keeps the pick readable without stray label text',
    { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async p => {
      const pattern = /\/assets\/record-[^/]+\.css$/;
      let release;
      const hold = new Promise(resolve => { release = resolve; });
      await p.route(pattern, async route => { await hold; await route.continue(); });
      try {
        await Promise.all([
          p.waitForRequest(pattern),
          p.goto(base + '/life#music', { waitUntil: 'domcontentloaded' }),
          p.locator('.life[data-scene="music"]').waitFor(),
        ]);
        assert.ok(await p.getByRole('link', {name: 'Beauty and a Beat'}).isVisible());
        assert.equal(await p.locator('.record-label').isVisible(), false);
      } finally { release(); }
      await p.locator('[data-deck]').waitFor();
      assert.ok(await p.locator('.record-label').isVisible());
    });

  await run('Unavailable activity chunks preserve their own text and the working map', {}, async p => {
    await p.route(/\/assets\/(?:iron|record)-[^/]+\.js$/, r => r.abort());
    await p.goto(base + '/life');
    await p.locator('.map-ready').waitFor();
    for (const place of ['lifts','music']) {
      await mark(p, place);
      await p.locator('[data-chapter=' + place + '].art-offline').waitFor();
    }
    assert.match(await p.locator('main').innerText(), /90 lb × 8/);
    assert.match(await p.locator('main').innerText(), /That was three songs ago/);
    await mark(p, 'places');
    await p.getByRole('button', { name:'Bangkok' }).click();
    assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Bangkok');
  });

  await run('Preference survives reload and a deliberate Play works with reduced motion', { reducedMotion: 'reduce' }, async p => {
    await p.goto(base + '/life#music');
    const on = () => p.locator('[data-sound-toggle]').getAttribute('aria-pressed');
    await p.locator('[data-groove]').waitFor();
    assert.equal(await on(), 'false');
    await p.locator('[data-groove]').click();
    await p.waitForTimeout(410);
    assert.equal(await on(), 'true');
    await p.locator('[data-silent]').click();
    await p.reload();
    await p.locator('[data-groove]').click();
    await p.waitForTimeout(410);
    assert.equal(await on(), 'false');
    assert.equal(await p.locator('.vinyl').evaluate(el => el.style.getPropertyValue('--angle')), '');
  });

  await run('No script leaves the travel log, all lifts and return path intact', { javaScriptEnabled: false, viewport: { width: 320, height: 640 } }, async p => {
    await p.goto(base + '/life');
    assert.match(await p.locator('main').innerText(), /Vancouver.*Bangkok/);
    assert.match(await p.locator('main').innerText(), /90 lb × 8/);
    assert.equal(await p.locator('.lift-list button').count(), 0);
    assert.match(await p.locator('main').innerText(), /Take the long way home/);
    await widthOK(p);
    await p.locator('.life-back').click();
    await p.waitForURL(base + '/#about');
  });
} finally { await browser.close(); }

for (const engine of [chromium, webkit, firefox]) {
  browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
  try {
    const size = engine === chromium ? [320, 700] : engine === webkit ? [390, 844] : [844, 390];
    const options = { viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: engine !== firefox, reducedMotion: 'reduce' };
    await run(engine.name() + ' touch, no animation, chapter links and back navigation', options, async p => {
      await p.goto(base + '/life');
      await p.locator('.map-ready').waitFor();
      await p.getByRole('button', { name: 'Goa', exact: true }).tap();
      assert.equal(await p.locator('.atlas-caption strong').textContent(), 'Goa');
      await widthOK(p);
      await mark(p, 'lifts');
      if (size[0] <= 390) {
        const primary = await p.locator('[data-press]').boundingBox();
        assert.ok(primary && primary.y >= 0 && primary.y + primary.height <= size[1], 'The rep button fits after following the Gym link');
      }
      await p.locator('[data-lift]').last().tap();
      const pose = await p.locator('[data-athlete]').innerHTML();
      await p.locator('[data-press]').tap();
      await p.waitForTimeout(90);
      assert.equal(await p.locator('[data-athlete]').innerHTML(), pose);
      assert.match(await p.locator('.lift-count').innerText(), /1 of 8/);
      await widthOK(p);
      await mark(p, 'music');
      await p.locator('[data-choice=karaoke]').tap();
      await widthOK(p);
      await p.locator('[data-flip-song]').tap();
      await p.locator('[data-groove]').tap();
      await p.waitForTimeout(300);
      assert.equal(await p.locator('.vinyl').evaluate(el => el.style.getPropertyValue('--angle')), '');
      await widthOK(p);
      await p.getByRole('link', { name: 'Back to the portfolio' }).tap();
      await p.waitForURL(base + '/#about');
      assert.equal(await p.locator('.entry-gate').count(), 0);
    });
  } finally { await browser.close(); }
}
