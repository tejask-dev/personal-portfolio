import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import snapshot from '../client/src/data/github.json' with { type: 'json' };
const base = process.env.QA_URL?.replace(/\/$/, '');
assert.match(base || '', /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const ready = async (p, sky, auto) => {
  await p.waitForFunction(
    ({ sky, auto }) => {
      const image = document.querySelector('.coast-art');
      return (
        document.body.dataset.light === sky &&
        image?.naturalWidth > 0 &&
        image.currentSrc.endsWith('shore-' + sky + '.avif') &&
        document.querySelector('.sky-auto')?.getAttribute('aria-pressed') === String(auto)
      );
    },
    { sky, auto },
    { timeout: 5000 }
  );
  assert.equal(await p.locator('[data-sky][aria-pressed=true]').count(), 1);
};
try {
  // Identical instants yield different skies, with one request in each case.
  for (const [timezoneId, sky] of [
    ['Asia/Tokyo', 'night'],
    ['America/Toronto', 'dawn'],
    ['Europe/Paris', 'dusk'],
  ]) {
    const p = await browser.newPage({ timezoneId, reducedMotion: 'reduce' });
    const resources = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (/shore-\w+\.avif/.test(r.url())) resources.push(new URL(r.url()).pathname);
    });
    await p.clock.setFixedTime(new Date('2026-12-15T16:01:00Z'));
    await p.goto(base);
    await ready(p, sky, true);
    assert.deepEqual(resources, ['/portfolio/shore-' + sky + '.avif']);
    assert.equal(await p.locator('.clock-minute').getAttribute('transform'), 'rotate(6 12 12)');
    await p.close();
    console.log('PASS', timezoneId, sky, 'one painting');
  }

  const p = await browser.newPage({ timezoneId: 'UTC', reducedMotion: 'reduce' });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.clock.install({ time: new Date('2026-12-15T14:59:40Z') });
  await p.goto(base);
  await ready(p, 'dawn', true);
  await p.clock.fastForward(25000);
  await ready(p, 'dusk', true);
  await p.locator('[data-sky=dawn]').click();
  await ready(p, 'dawn', false);
  await p.clock.fastForward(5 * 3600000);
  await ready(p, 'dawn', false);
  await p.reload();
  await ready(p, 'dawn', false);
  await p.locator('.sky-auto').click();
  await ready(p, 'night', true);
  await p.clock.fastForward(9 * 3600000);
  await ready(p, 'dawn', true);
  await p.reload();
  await ready(p, 'dawn', true);
  await p.close();
  console.log('PASS clock rolls forward, session override sticks, Auto follows the next boundary');

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 700,
      isMobile: width < 700,
    });
    const q = await context.newPage();
    q.on('pageerror', (e) => errors.push(e.message));
    await q.goto(base + '/#github');
    assert.ok(await q.locator('.pixel-name').isVisible());
    assert.equal(await q.locator('.calendar').isVisible(), false);
    const grid = q.locator('.calendar');
    for (const { year, counts } of snapshot) {
      await q.locator('[data-view="' + year + '"]').click();
      assert.equal(await q.locator('.pixel-name').isVisible(), false);
      assert.equal(await grid.locator('i').count(), counts.length);
      assert.equal(await grid.locator('.month').count(), 12);
      const n = counts.reduce((sum, value) => sum + value, 0);
      assert.ok(
        (await q.locator('.git-total').innerText()).startsWith(n.toLocaleString('en-CA') + ' contributions ')
      );
      await grid.focus();
      await q.keyboard.press('Home');
      assert.equal(await grid.getAttribute('aria-valuenow'), '0');
      await q.keyboard.press('PageUp');
      await q.keyboard.press('ArrowUp');
      assert.equal(await grid.getAttribute('aria-valuenow'), '8');
      assert.match(await grid.getAttribute('aria-valuetext'), /Jan 9/);
      await q.keyboard.press('End');
      assert.equal(await grid.getAttribute('aria-valuenow'), String(counts.length - 1));
      const day = counts.findIndex((n) => n >= 3);
      const tile = grid.locator('i').nth(day);
      if (width < 700) await tile.tap();
      else await tile.hover();
      assert.equal(await grid.getAttribute('aria-valuenow'), String(day));
      assert.ok((await q.locator('.git-day').innerText()).includes(counts[day] + ' contributions'));
      if (width < 700) {
        await q.getByRole('button', { name: 'Previous day' }).tap();
        assert.equal(await grid.getAttribute('aria-valuenow'), String(day - 1));
        await q.getByRole('button', { name: 'Next day' }).tap();
        assert.equal(await grid.getAttribute('aria-valuenow'), String(day));
      }
      assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    const violations = (
      await new AxeBuilder({ page: q })
        .include('#github')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations;
    assert.deepEqual(
      violations.map((v) => [v.id, v.nodes[0].failureSummary]),
      []
    );
    await q.getByRole('button', { name: 'Signature' }).click();
    assert.ok(await q.locator('.pixel-name').isVisible());
    assert.equal(await q.locator('.git-footer').isVisible(), false);
    await context.close();
    console.log('PASS', width, 'signature and dated calendar, counts, input, axe');
  }
  const tall = await browser.newPage({ viewport: { width: 1440, height: 1400 } });
  await tall.goto(base + '/?intro=replay');
  await tall.mouse.wheel(0, 1200);
  await tall.keyboard.press('PageDown');
  await tall.keyboard.press('End');
  await tall.waitForTimeout(220);
  assert.equal(await tall.locator('.entry-gate[open]').count(), 1);
  assert.equal(await tall.evaluate(() => scrollY + document.querySelector('.entry-gate').scrollTop), 0);
  await tall.locator('.entry-skip').click();
  await tall.waitForFunction(
    () => !document.querySelector('#current-work').classList.contains('work-reveal-pending'),
    null,
    { timeout: 4000 }
  );
  assert.ok((await tall.locator('.work-reveal-pending').count()) > 0);
  assert.equal(await tall.evaluate(() => window.scrollY), 0);
  await tall.close();
  console.log('PASS tall screen starts visible work only');

  const swipe = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await swipe.goto(base + '/?intro=replay');
  await swipe.locator('.entry-gate[open]').waitFor();
  const cdp = await swipe.context().newCDPSession(swipe);
  for (const [type, y] of [
    ['touchStart', 490],
    ['touchMove', 408],
    ['touchEnd', 0],
  ]) {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 182, y }] : [] });
  }
  await swipe.waitForTimeout(300);
  assert.equal(await swipe.locator('.entry-gate[open]').count(), 1);
  assert.equal(await swipe.evaluate(() => scrollY + document.querySelector('.entry-gate').scrollTop), 0);
  await swipe.locator('.entry-skip').tap();
  await swipe.locator('.entry-gate').waitFor({ state: 'detached', timeout: 3500 });
  assert.equal(await swipe.locator('.intro-typing').count(), 0);
  for (const [type, y] of [['touchStart', 635], ['touchMove', 475], ['touchMove', 255], ['touchEnd', 0]]) {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 172, y }] : [] });
  }
  await swipe.waitForFunction(() => scrollY > 0, null, { timeout: 2000 });
  await swipe.close();
  console.log('PASS no scroll or accidental swipe dismissal, touch scrolling resumes after Skip');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
