/** QA_URL must point at this branch's production preview, never the live site. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

assert(process.env.QA_URL, 'Set QA_URL to the V-next local preview.');
const base = new URL(process.env.QA_URL);
assert(['127.0.0.1', 'localhost'].includes(base.hostname), 'Archive QA is local-only.');
const url = path => new URL(path, base).href;
const archivePath = 'open-water';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { at: new Date().toISOString(), url: base.href, browser: browser.version(), filter: process.env.QA_ONLY || null, checks: [], errors: [] };
const selected = process.env.QA_ONLY ? new RegExp(process.env.QA_ONLY, 'i') : null;
const output = process.env.QA_OUTPUT || 'design/v-next/qa';
await mkdir(output, { recursive: true });
const checks = async (name, task) => {
  if (selected && !selected.test(name)) return;
  await task();
  report.checks.push(name);
  console.log(`PASS ${name}`);
};
const worldRequest = request => /(?:\.(?:glb|gltf|mp4)(?:\?|$)|\/(?:archive|OpenWater|ScrollDive)[^/]*\.(?:js|css)(?:\?|$)|\/open-water\/scene\/)/i.test(new URL(request.url()).pathname);
const launch = page => page.getByRole('button', { name: /^(Launch|Explore) Open Water|^Launch expedition/i }).first();
const make = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => report.errors.push(e.message));
  return { context, page };
};
const disableWebGL = context => context.addInitScript(() => {
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
    return /webgl/i.test(type) ? null : getContext.call(this, type, ...args);
  };
});
try {
  await checks('Archive and legacy deep link remain light until explicit launch', async () => {
    const { context, page } = await make();
    const requests = []; page.on('request', request => { if (worldRequest(request)) requests.push(request.url()); });
    await page.goto(url(`${archivePath}#dive-connections`));
    await launch(page).waitFor();
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('canvas, video, #voyage').count(), 0);
    assert.deepEqual(requests, []);
    assert(await page.getByRole('link', { name: /Elda/i }).count() > 0, 'Field guide exposes real work before launch.');
    await context.close();
  });
  await checks('Home and index.html legacy hashes map only the ten known archive destinations', async () => {
    const { context, page } = await make();
    const fragments = ['voyage','descent','dive-surface','dive-connections','dive-fieldwork','dive-depth','dive-link-surface','dive-link-connections','dive-link-fieldwork','dive-link-depth'];
    for (const entry of ['', 'index.html']) for (const fragment of fragments) {
      await page.goto(url(`${entry}#${fragment}`));
      await page.waitForURL(url(`${archivePath}#${fragment}`));
      await launch(page).waitFor();
      assert.equal(await page.locator('#voyage').count(), 0, 'A legacy hash must not start graphics.');
    }
    await page.goto(url('#dive-unknown'));
    assert.equal(new URL(page.url()).pathname, base.pathname);
    await context.close();
  });
  await checks('No-JavaScript archive exposes field guide and project links', async () => {
    const { context, page } = await make({ javaScriptEnabled: false });
    await page.goto(url(archivePath));
    assert.equal(await page.locator('canvas, video').count(), 0);
    for (const slug of ['elda', 'anticipy', 'stellar-learning', 'global-health-research', 'docubridge', 'soma-ai']) {
      assert(await page.locator(`a[href$="case-studies/${slug}"]`).count() > 0, `${slug} link without JS`);
    }
    await context.close();
  });
  await checks('Unavailable WebGL preserves real navigation and modified click behavior', async () => {
    const { context, page } = await make();
    await disableWebGL(context);
    await page.goto(url(archivePath));
    await launch(page).click();
    await page.locator('#voyage.exp-fallback').waitFor({ timeout: 45000 });
    assert.equal(await page.locator('.exp-nav a').filter({ hasText: 'About' }).getAttribute('href'), `${base.pathname}#about`);
    assert.equal(await page.locator('#dive-link-surface').getAttribute('href'), `${base.pathname}#current-work`);
    assert.equal(await page.locator('#dive-link-connections').getAttribute('href'), `${base.pathname}case-studies/anticipy`);
    await page.locator('#open-work-index').click();
    const caseLink = page.locator('.exp-work-list a[href$="case-studies/docubridge"]');
    assert.equal(await caseLink.evaluate(anchor => {
      let prevented;
      const observe = event => { prevented = event.defaultPrevented; event.preventDefault(); };
      window.addEventListener('click', observe, { once: true });
      anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true, button: 0 }));
      return prevented;
    }), false);
    await page.evaluate(() => { window.__archiveDocument = 'old-document'; });
    await caseLink.click();
    await page.waitForURL(url('case-studies/docubridge'));
    assert.equal(await page.evaluate(() => window.__archiveDocument), undefined, 'Case link must load a reading document, not Wouter-only history.');
    assert.match(await page.locator('h1').innerText(), /DocuBridge/);
    await context.close();
  });
  await checks('Archive closes and can relaunch at phone widths', async () => {
    for (const width of [390, 320]) {
      const { context, page } = await make({ viewport: { width, height: 844 } });
      await disableWebGL(context);
      await page.goto(url(`${archivePath}#dive-link-connections`));
      await launch(page).click();
      await page.locator('#voyage.exp-fallback').waitFor({ timeout: 45000 });
      await page.locator('#dive-link-connections').waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `No overflow at ${width}`);
      await page.getByRole('button', { name: 'Close expedition', exact: true }).click();
      assert.equal(await page.locator('#voyage').count(), 0);
      await launch(page).waitFor({ state: 'visible' });
      assert.equal(await launch(page).isDisabled(), false);
      await launch(page).click();
      await page.locator('#voyage').waitFor();
      await context.close();
    }
  });
  await checks('Failed archive CSS reloads the document and restores a genuinely styled expedition', async () => {
    const { context, page } = await make();
    await disableWebGL(context);
    const cssPattern = /\/assets\/archive-[^/]+\.css$/;
    const cssRequests = [];
    page.on('request', request => { if (cssPattern.test(request.url())) cssRequests.push(request.url()); });
    await page.route(cssPattern, route => route.abort('failed'));
    await page.goto(url(archivePath));
    await page.evaluate(() => { window.__archiveFailedDocument = true; });
    await launch(page).click();
    const reload = page.getByRole('button', { name: 'Reload to retry Open Water', exact: true });
    await reload.waitFor();
    assert.equal(cssRequests.length, 1, 'Failure was injected into the real bundled archive stylesheet.');
    assert.equal(await page.locator('#voyage').count(), 0, 'Failed CSS must not mount an unstyled expedition.');
    assert.equal(await page.locator('.field-guide[open]').count(), 1, 'The ordinary field guide remains available.');
    await page.unroute(cssPattern);
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), reload.click()]);
    await launch(page).waitFor();
    assert.equal(await page.evaluate(() => window.__archiveFailedDocument), undefined, 'Retry must create a fresh document, not reuse the failed preload graph.');
    await launch(page).click();
    await page.locator('#voyage.exp-fallback').waitFor({ timeout: 45000 });
    assert.equal(cssRequests.length, 2, 'The new document fetches the archive CSS again.');
    const style = await page.locator('#voyage').evaluate(element => ({
      position: getComputedStyle(element).position,
      background: getComputedStyle(element).backgroundColor,
      height: element.getBoundingClientRect().height,
    }));
    assert.equal(style.position, 'relative');
    assert.notEqual(style.background, 'rgba(0, 0, 0, 0)');
    assert(style.height >= 600 && style.height <= 1200, 'Restored CSS lays out the expedition viewport.');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')]
      .some(link => /\/archive-[^/]+\.css$/.test(link.href) && link.sheet?.cssRules.length > 0)), true);
    await page.locator('#open-work-index').click();
    await page.locator('.exp-work-list a[href$="case-studies/docubridge"]').click();
    await page.waitForURL(url('case-studies/docubridge'));
    assert.match(await page.locator('h1').innerText(), /DocuBridge/);
    await context.close();
  });
  await checks('Real WebGL scene launches, accepts helm input, and opens native cases at desktop and phone widths', async () => {
    for (const width of [1440, 390]) {
    const { context, page } = await make({ reducedMotion: 'no-preference', viewport: { width, height: width === 1440 ? 960 : 844 } });
    await page.goto(url(archivePath));
    await launch(page).click();
    await page.locator('#voyage.is-ready').waitFor({ timeout: 45000 });
    assert.equal(await page.locator('#voyage canvas').count(), 1);
    assert.equal(await page.locator('#voyage.exp-fallback').count(), 0);
    await page.locator('#take-helm').click();
    await page.waitForFunction(() => document.querySelector('#voyage')?.getAttribute('data-state') === 'SAILING');
    const start = Number(await page.locator('#voyage').getAttribute('data-boat-z'));
    await page.locator('#yacht-controls').focus();
    await page.keyboard.down('w');
    await page.waitForFunction(initial => Math.abs(Number(document.querySelector('#voyage')?.getAttribute('data-boat-z')) - initial) > 0.5, start, { timeout: 15000 });
    await page.keyboard.up('w');
    await page.keyboard.press('Escape');
    await page.screenshot({ path: `${output}/archive-${width === 1440 ? 'desktop' : 'phone'}.png` });
    const stage = await page.locator('#voyage').boundingBox();
    const viewport = await page.evaluate(() => document.documentElement.clientWidth);
    assert(Math.abs(stage.width - viewport) <= 1 && Math.abs(stage.x) <= 1, 'Expedition fills the content viewport without horizontal overflow.');
    await page.locator('#open-work-index').click();
    await page.locator('.exp-work-list a[href$="case-studies/elda"]').click();
    await page.waitForURL(url('case-studies/elda'));
    assert.match(await page.locator('h1').innerText(), /Elda/);
    await context.close();
    }
  });
  assert.deepEqual(report.errors, [], 'No uncaught browser exceptions.');
} finally {
  await browser.close();
  await writeFile(`${output}/archive-browser.json`, `${JSON.stringify(report, null, 2)}\n`);
}
