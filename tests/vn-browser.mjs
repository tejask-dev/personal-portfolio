import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = process.env.QA_URL?.replace(/\/$/, '');
assert.ok(base && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base), 'Set QA_URL to the local production preview');
const output = process.env.QA_OUTPUT || '/tmp/portfolio-vn-qa';
await mkdir(output, { recursive: true });
const results = [];
const routes = ['/', '/case-studies/elda', '/case-studies/anticipy', '/case-studies/stellar-learning', '/case-studies/global-health-research', '/case-studies/docubridge', '/case-studies/soma-ai', '/open-water', '/resume'];
for (const route of routes) {
  const response = await fetch(base + route);
  assert.equal(response.status, 200, route);
  const text = await response.text();
  assert.match(text, /<h1[^>]*>[^<]/, route + ' server-rendered title');
  assert.match(text, /rel="canonical" href="https:\/\/tejasskaushik\.com\//, route);
  assert.doesNotMatch(text, /<!--vn-content-->/, route);
}
assert.equal((await fetch(base + '/unknown-case')).status, 404);
assert.match((await fetch(base + '/Tejass-Kaushik-Resume.pdf')).headers.get('content-type'), /pdf/);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 700], [844, 390]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), width + ' no horizontal overflow');
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.pathway-entry, canvas:not(.letters)').count(), 0);
    assert.equal(await page.locator('.coast-scene[aria-hidden=true] canvas.letters').count(), 1);
    assert.equal(await page.locator('.scenery').getAttribute('data-motion'), 'off');
    const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
    for (const name of ['Work', 'About', 'Résumé', 'Contact']) {
      const link = nav.getByRole('link', { name, exact: true });
      assert.ok(await link.isVisible());
      const box = await link.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, `${name} has a 44px target`);
    }
    assert.equal(await page.locator('#work article').first().getAttribute('id'), 'current-work');
    const requests = await page.evaluate(() => performance.getEntriesByType('resource').map(r => r.name));
    assert.equal(requests.some(r => !r.endsWith('/portfolio/coastal-dusk-loop.mp4') && /\.glb|OpenWaterScene|ScubaScene|BufferGeometryUtils|archive-|\.mp4|expedition\.css|Spectral/i.test(r)), false, 'no ocean or old font requests on reading page');
    await page.screenshot({ path: `${output}/home-${width}.png` });
    if (width === 1440 || width === 390) await page.screenshot({ path: `${output}/home-full-${width}.png`, fullPage: true });
    await nav.getByRole('link', { name: 'Work', exact: true }).click();
    assert.ok(await page.locator('#current-work').evaluate(el => el.getBoundingClientRect().top < innerHeight), 'Work lands at Elda');
    await nav.getByRole('link', { name: 'Contact', exact: true }).click();
    assert.ok(await page.locator('#contact h2').evaluate(el => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().top < innerHeight), 'Contact reachable');
    assert.equal(await page.locator('#contact a[href^="mailto:"]').getAttribute('href'), 'mailto:tejas.kaushik@outlook.com');
    await page.goto(base);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').innerText(), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#main');
    await page.locator('#read-elda-feature').click();
    await page.waitForURL('**/case-studies/elda');
    assert.match(await page.locator('main').innerText(), /Develop software for the hardware–software integration/);
    await page.goBack();
    assert.ok(await page.locator('#read-elda-feature').isVisible());
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    assert.deepEqual(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], width + ' home axe');
    for (const route of ['/case-studies/elda', '/case-studies/anticipy', '/case-studies/docubridge', '/case-studies/global-health-research']) {
      await page.goto(base + route);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width} ${route} no overflow`);
      if (width === 390 || width === 1440) {
        const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        assert.deepEqual(a.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], width + route + ' axe');
      }
    }
    await page.goto(base + '/case-studies/anticipy');
    assert.equal(await page.locator('#contribution-index details').count(), 12);
    await page.locator('#contribution-C5 summary').click();
    assert.match(await page.locator('#contribution-C5').innerText(), /audio not fully verified/);
    await page.locator('#contribution-C5 summary').click();
    if (width === 1440 || width === 390) {
      await page.locator('#connector-journey').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${output}/connector-${width}.png` });
    }
    assert.deepEqual(errors, [], 'no runtime errors');
    results.push({ width, height, checks: 'canonical routes, readable nav, Elda-first Work, contact, keyboard, Back, no eager ocean, cases, axe, twelve records' });
    await context.close();
    console.log(`PASS reading ${width} × ${height}`);
  }
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  for (const route of routes) {
    await page.goto(base + route);
    assert.ok(await page.locator('h1').isVisible(), route + ' no JS');
    assert.equal(await page.locator('[data-motion-controls]:visible, [data-demo-controls]:visible, #launch-ocean:visible').count(), 0, route + ' no dead JS controls');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' no-JS overflow');
  }
  await page.goto(base + '/case-studies/anticipy');
  await page.locator('#contribution-C12 summary').click();
  assert.match(await page.locator('#contribution-C12').innerText(), /Product work across apps and hardware/);
  await context.close();
  const failed = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await failed.route('**/portfolio/elda-bracelet-concept.avif', route => route.abort());
  await failed.route('**/portfolio/stamp-elda-*.avif', route => route.abort());
  await failed.addInitScript(() => sessionStorage.setItem('vn:coastal-entry-seen', '1'));
  const failPage = await failed.newPage();
  await failPage.goto(base);
  assert.ok(await failPage.locator('#read-elda-feature').isVisible());
  await failPage.locator('#read-elda-feature').click();
  await failPage.waitForURL('**/case-studies/elda');
  await failPage.locator('.case-artifact').scrollIntoViewIfNeeded();
  await failPage.waitForFunction(() => document.querySelector('.case-artifact img').complete && !document.querySelector('.case-artifact img').naturalWidth);
  assert.match(await failPage.locator('.case-artifact figcaption').innerText(), /Concept image. Product in development/);
  await failed.close();
  results.push({ checks: 'no-JS all nine routes, native details, no dead controls, failed concept image retains case link/caption' });
} finally { await browser.close(); }

for (const [name, engine] of [['Firefox', firefox], ['WebKit', webkit]]) {
  const b = await engine.launch({ headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await p.goto(base);
    await p.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Work', exact: true }).click();
    assert.ok(await p.locator('#current-work').evaluate(el => el.getBoundingClientRect().top < innerHeight));
    await p.locator('#read-elda-feature').click();
    await p.waitForURL('**/case-studies/elda');
    await p.goBack();
    assert.ok(await p.locator('#read-elda-feature').isVisible());
    await p.goForward();
    assert.equal(await p.locator('h1').innerText(), 'Elda');
    await p.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Contact', exact: true }).click();
    assert.ok(await p.locator('#contact h2').evaluate(el => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().top < innerHeight));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    results.push({ engine: name, checks: 'native Work/case/Back/Forward/Contact, mobile overflow' });
    console.log('PASS native navigation', name);
  } finally { await b.close(); }
}
await writeFile(`${output}/browser-results.json`, JSON.stringify(results, null, 2));
console.log('PASS canonical reading and progressive enhancement checks');
