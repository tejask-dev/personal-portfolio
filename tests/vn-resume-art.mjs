/** Browser checks for the résumé banner's optional ASCII print. QA_URL must be a
 * local production preview: QA_URL=http://127.0.0.1:4187 node tests/vn-resume-art.mjs */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = process.env.QA_URL?.replace(/\/$/, '');
assert.ok(base && /^http:\/\/(?:localhost|127\.0\.0\.1):\d+(?:\/[^?#]+)?$/.test(base), 'Set QA_URL to a local production preview');
const out = process.env.QA_OUTPUT || (await mkdtemp(join(tmpdir(), 'vn-resume-art-')));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const phone = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true });
const sizes = { desktop: { viewport: { width: 1440, height: 900 } }, phone: phone(390, 844), 'small-phone': phone(320, 640) };
const toggle = '[data-resume-toggle]';
const art = 'header canvas[data-resume-art]';

async function check(name, work, options = {}) {
  const context = await browser.newContext({ ...sizes.desktop, reducedMotion: 'no-preference', ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  try {
    await work(page);
    assert.deepEqual(errors, [], name + ' page errors');
    console.log('PASS ' + name);
  } catch (error) {
    await page.screenshot({ path: join(out, 'failure.jpg'), quality: 85 }).catch(() => {});
    throw error;
  } finally {
    await context.close();
  }
}

// The print lays characters over a filled backdrop, so coverage alone cannot prove
// ink: also count sharp light/dark steps between neighbouring pixels (glyph strokes).
function ink(c) {
  const w = c.width, h = c.height;
  if (!w || !h) return { cover: 0, strokes: 0 };
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  const luma = i => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  let cover = 0, strokes = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]) cover++;
    if ((i / 4) % w < w - 1 && Math.abs(luma(i) - luma(i + 4)) > 40) strokes++;
  }
  return { cover: cover / (w * h), strokes: strokes / (w * h) };
}
const printed = s => s.cover > 0.9 && s.strokes > 0.02;
const clear = s => s.cover < 0.02;
async function until(p, test, label, timeout = 6000) {
  let last;
  for (const end = Date.now() + timeout; Date.now() < end; await p.waitForTimeout(100)) {
    if (test((last = await p.locator(art).evaluate(ink)))) return last;
  }
  assert.fail(label + ': ' + JSON.stringify(last));
}
const press = async (p, touch) => (touch ? p.locator(toggle).tap() : p.locator(toggle).click());
const pressed = async (p, value) => assert.equal(await p.locator(toggle).getAttribute('aria-pressed'), String(value));
const box = loc => loc.boundingBox();
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const runningArt = p => p.evaluate(() => {
  const header = document.querySelector('header:has(canvas[data-resume-art])');
  return document.getAnimations().filter(a => a.playState === 'running' && header.contains(a.effect?.target)).length;
});

try {
  for (const [size, options] of Object.entries(sizes)) {
    await check(size + ': decorative header, persistent print toggle, PDF and home link', async p => {
      await p.goto(base + '/resume');
      const header = p.locator('header:has(canvas[data-resume-art])');
      assert.equal(await header.count(), 1);
      assert.ok(await header.locator('img').first().evaluate(img => img.decode().then(() => img.naturalWidth > 0)));
      await p.locator(toggle).waitFor();
      assert.equal(await header.locator(toggle).count(), 1, 'The toggle belongs to the banner');
      await pressed(p, false);
      const aria = await header.ariaSnapshot();
      assert.match(aria, /- button "[^"]+"/, 'The toggle has an accessible name');
      assert.doesNotMatch(aria, /- img\b/, 'The painting and canvas stay out of the accessibility tree');
      const target = await box(p.locator(toggle));
      assert.ok(target.width >= 44 && target.height >= 44 && target.x >= 0 && target.x + target.width <= options.viewport.width, 'Toggle target: ' + JSON.stringify(target));
      for (const text of await header.locator('h1, .location, a').all()) {
        assert.ok(!overlaps(target, await box(text)), 'Toggle overlaps ' + (await text.textContent()));
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'No sideways scroll');
      await until(p, clear, 'Any arrival effect settles to a clear canvas');
      await header.screenshot({ path: join(out, size + '-off.jpg'), quality: 88 });

      await press(p, options.hasTouch);
      await pressed(p, true);
      await until(p, printed, 'Pressing prints ASCII ink');
      await p.waitForTimeout(2500);
      assert.ok(printed(await p.locator(art).evaluate(ink)), 'The print persists without further input');
      await pressed(p, true);
      await header.screenshot({ path: join(out, size + '-on.jpg'), quality: 88 });
      await press(p, options.hasTouch);
      await pressed(p, false);
      await until(p, clear, 'Pressing again removes the print');

      const pdf = p.locator('a[href$=".pdf"][download]');
      assert.equal(await pdf.count(), 1);
      const [download] = await Promise.all([p.waitForEvent('download'), pdf.click()]);
      assert.match(download.suggestedFilename(), /\.pdf$/);
      const bytes = await readFile(await download.path());
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
      assert.deepEqual(bytes, Buffer.from(await (await fetch(new URL(await pdf.getAttribute('href'), p.url()))).arrayBuffer()));
      await p.locator('.toolbar a.home').click();
      await p.waitForURL(base + '/');
    }, options);
  }

  await check('A local wake fades and rotation keeps a deliberate print in register', async p => {
    await p.goto(base + '/resume');
    await p.locator(toggle).waitFor();
    const header = p.locator('header');
    const b = await box(header);
    const mark = { x: b.x + b.width * .79, y: b.y + b.height * .37 };
    await p.mouse.move(mark.x, mark.y);
    await until(p, s => s.cover > .006 && s.cover < .5, 'Pointer leaves a local wake', 1700);
    await until(p, clear, 'Wake settles', 2000);
    await press(p);
    await until(p, printed, 'Full print');
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(300);
    await pressed(p, true);
    await until(p, printed, 'Glyphs remain after resize');
    await press(p, false);
    await until(p, clear, 'Clear on a narrow viewport');
  });

  await check('keyboard reaches and operates the toggle', async p => {
    await p.goto(base + '/resume');
    await p.locator(toggle).waitFor();
    await until(p, clear, 'Arrival settles');
    for (let i = 0; i < 15 && !(await p.evaluate(s => document.activeElement?.matches(s), toggle)); i++) await p.keyboard.press('Tab');
    assert.ok(await p.locator(toggle).evaluate(el => el === document.activeElement && el.matches(':focus-visible')), 'Tab reaches a visibly focused toggle');
    await p.keyboard.press('Enter');
    await pressed(p, true);
    await until(p, printed, 'Enter prints');
    await p.keyboard.press('Space');
    await pressed(p, false);
    await until(p, clear, 'Space removes the print');
  });

  await check('reduced motion: nothing autoplays, an explicit press still prints', async p => {
    await p.goto(base + '/resume');
    await p.locator(toggle).waitFor();
    for (let i = 0; i < 4; i++, await p.waitForTimeout(400)) {
      assert.ok(clear(await p.locator(art).evaluate(ink)), 'No ink without a press');
      assert.equal(await runningArt(p), 0, 'No banner animation without a press');
    }
    await press(p, true);
    await pressed(p, true);
    await until(p, printed, 'A press prints under reduced motion', 1500);
    await press(p, true);
    await until(p, clear, 'A second press clears under reduced motion', 1500);
  }, { ...sizes['small-phone'], reducedMotion: 'reduce' });

  await check('print media hides the art and toggle, even while printed', async p => {
    await p.goto(base + '/resume');
    await p.locator(toggle).waitFor();
    await until(p, clear, 'Arrival settles');
    await press(p);
    await until(p, printed, 'Printed before switching media');
    await p.emulateMedia({ media: 'print' });
    for (const hidden of [art, 'header img', toggle]) assert.ok(await p.locator(hidden).first().isHidden(), hidden + ' prints');
    assert.ok(await p.locator('h1').isVisible());
    assert.ok(await p.locator('header a[href]').first().isVisible());
    await p.emulateMedia({ media: 'screen' });
    await pressed(p, true);
  });

  await check('a painting that fails to load leaves the toggle hidden', async p => {
    await p.route('**/*', route => (route.request().resourceType() === 'image' ? route.abort() : route.continue()));
    await p.goto(base + '/resume', { waitUntil: 'load' });
    await p.waitForTimeout(800);
    assert.ok(await p.locator(toggle).isHidden());
    assert.ok(await p.locator('a[href$=".pdf"][download]').isVisible());
  });

  await check('without JavaScript the résumé, contacts and PDF stay usable and no inert control shows', async p => {
    await p.goto(base + '/resume');
    assert.ok(await p.locator(toggle).isHidden());
    assert.equal(await p.locator('button:visible').count(), 0, 'No visible button that cannot work');
    const links = await p.locator('header a[href]').all();
    assert.ok(links.length >= 2);
    for (const link of links) {
      assert.ok(await link.isVisible());
      assert.match(await link.getAttribute('href'), /^(https:|mailto:)/);
    }
    const pdf = p.locator('a[href$=".pdf"][download]');
    const [download] = await Promise.all([p.waitForEvent('download'), pdf.click()]);
    assert.equal((await readFile(await download.path())).subarray(0, 5).toString(), '%PDF-');
  }, { javaScriptEnabled: false });
} finally {
  await browser.close();
  console.log('Screenshots: ' + out);
}
