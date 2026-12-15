import { chromium } from 'playwright';
import { writeFile, mkdtemp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
// Screenshot-based spot check of the lightest background behind each run.
// This samples still paintings with text temporarily transparent and no
// shadows. Animated footage and physical screens need separate review.
const site = process.env.QA_URL?.replace(/\/$/, ''),
  results = [];
assert.match(site || '', /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const out = process.env.QA_OUTPUT || (await mkdtemp(join(tmpdir(), 'vn-contrast-')));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const p = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [1120, 805],
  [1061, 830],
  [1024, 1024],
  [950, 667],
  [801, 970],
  [768, 1024],
  [600, 850],
  [520, 840],
  [430, 932],
  [390, 844],
  [360, 714],
  [320, 568],
  [844, 390],
  [568, 320],
];
const take = async (stage, w, h, sky) => {
  const selector =
    stage === 'resume' ? 'main > header' : stage === 'gate'
      ? '.entry-surround, .entry-copy,.entry-footnote,.entry-gate .scene-tools'
      : '.vn-header,.opening,.scene-tools';
  const boxes = await p.evaluate((selector) => {
    const out = [];
    for (const group of document.querySelectorAll(selector)) {
      let walker = document.createTreeWalker(group, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode;
        if (!t.textContent.trim().length) continue;
        const el = t.parentElement;
        if (el.closest('svg,[hidden],pre,.entry-sea') || el.parentElement.closest('[hidden]')) continue;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden') continue;
        const r = document.createRange();
        r.selectNodeContents(t);
        for (const box of r.getClientRects()) {
          if (box.bottom < 0 || box.top >= innerHeight || box.width === 0) continue;
          out.push({
            text: t.textContent.trim().slice(0, 24),
            x: Math.round(box.x),
            y: Math.round(box.y + box.height * 0.12),
            w: Math.round(box.width),
            h: Math.round(box.height * 0.75),
            rgb: s.color
              .match(/[0-9.]+/g)
              .slice(0, 3)
              .map(Number),
            target: parseFloat(s.fontSize) >= 23.99 ? 3 : 4.5,
          });
        }
      }
    }
    return out;
  }, selector);
  const png = (await p.screenshot()).toString('base64');
  const samples = await p.evaluate(
    async ({ png, boxes }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
      const table = Array.from({ length: 256 }, (_, i) =>
        i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4
      );
      const lum = (r, g, b) => 0.2126 * table[r] + 0.7152 * table[g] + 0.0722 * table[b];
      let out = [];
      for (const { text, x, y, w, h, rgb, target } of boxes) {
        const l = lum(...rgb),
          ratios = [];
        for (let a = Math.max(x, 0); a < Math.min(c.width, x + w); a += 2)
          for (let b = Math.max(y, 0); b < Math.min(c.height, y + h); b += 2) {
            const j = (b * c.width + a) * 4,
              bg = lum(pixels[j], pixels[j + 1], pixels[j + 2]);
            ratios.push((Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05));
          }
        if (ratios.length) {
          ratios.sort((a, b) => a - b);
          out.push({
            text,
            target,
            worst: +ratios[0].toFixed(2),
            p5: +ratios[Math.floor(ratios.length * 0.05)].toFixed(2),
          });
        }
      }
      return out;
    },
    { png, boxes }
  );
  results.push({ stage, w, h, sky, samples });
};
try {
  await p.goto(site + '/?motion=static');
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({
    content:
      'body *{ -webkit-text-fill-color: transparent !important;text-shadow:none!important;text-decoration-color: transparent!important; caret-color:transparent!important;} .entry-copy *{ animation: none!important; }',
  });
  for (const stage of ['home', 'gate']) {
    if (stage === 'gate') await p.locator('[data-replay-entry]').click();
    for (const sky of ['dusk', 'night', 'dawn']) {
      await p.locator('[data-sky=' + sky + ']').click();
      await p.locator('[data-sky=' + sky + '][aria-pressed=true]').waitFor();
      await p.mouse.move(2, 2);
      for (const [w, h] of sizes) {
        await p.setViewportSize({ width: w, height: h });
        await p.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          document.querySelector('.entry-gate')?.scrollTo({ top: 0, behavior: 'instant' });
        });
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await take(stage, w, h, sky);
      }
    }
  }
  await p.goto(site + '/resume');
  await p.evaluate(() => document.fonts.ready);
  const toggle = p.locator('[data-resume-toggle]');
  await toggle.waitFor();
  await p.addStyleTag({ content: 'header * { -webkit-text-fill-color:transparent !important; text-shadow:none!important; text-decoration-color:transparent!important; }' });
  for (const state of ['painting', 'ascii']) {
    if (state === 'ascii') await toggle.click();
    await p.mouse.move(2, 2);
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      await p.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await take('resume', w, h, state);
    }
  }
  await writeFile(join(out, 'contrast.json'), JSON.stringify(results));
  for (const stage of ['home', 'gate', 'resume'])
    for (const sky of stage === 'resume' ? ['painting', 'ascii'] : ['dusk', 'dawn', 'night']) {
      const screens = results.filter((a) => a.stage === stage && a.sky === sky);
      const samples = screens.flatMap((screen) =>
        screen.samples.map((sample) => ({ ...sample, w: screen.w, h: screen.h }))
      );
      assert.ok(screens.length === sizes.length && samples.length > 80, 'Missing screens or samples');
      const failures = samples.filter((s) => s.worst < s.target);
      console.log(stage, sky, samples.length, 'text rectangles,', failures.length, 'below target');
      assert.deepEqual(failures.slice(0, 4), []);
    }
} finally {
  await browser.close();
}
