import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const base = (process.env.QA_URL || 'http://127.0.0.1:4187').replace(/\/$/, '');
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/, 'Use a local preview');
const output = process.env.QA_OUTPUT || '/tmp/portfolio-work-reveal-qa';
await mkdir(output, { recursive: true });
const buildHash = createHash('sha256').update(await (await fetch(base)).text()).digest('hex');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const selector = '.work-section > .section-heading, .work-section > .project-row';
async function fresh(options = {}, initialize, path = '/') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', ...options });
  await context.addInitScript(() => {
    sessionStorage.setItem('vn:coastal-entry-seen', '1');
    window.__workReveals = {};
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.matches('.project-row, .work-section > .section-heading')) {
        const id = this.id || 'heading';
        window.__workReveals[id] = (window.__workReveals[id] || 0) + 1;
      }
      return animate.apply(this, args);
    };
  });
  if (initialize) await context.addInitScript(initialize);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + path);
  await page.evaluate(() => document.fonts.ready);
  return { context, page, errors };
}
const settled = page => page.locator(selector).evaluateAll(items => items.every(item => getComputedStyle(item).opacity === '1' && item.getAnimations().length === 0));
const scrollTo = async (page, selector) => {
  const distance = await page.locator(selector).evaluate(el => el.getBoundingClientRect().top - innerHeight * .3);
  await page.mouse.wheel(0, distance);
};
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 700 }]) {
    const { context, page, errors } = await fresh({ viewport });
    assert.equal(await page.locator('.work-reveal-pending').count(), 7, 'Work waits for deliberate scrolling');
    await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(() => window.__workReveals), {}, 'No reveal starts just because the introduction loads');
    const height = await page.locator('.work-section').evaluate(el => el.offsetHeight);
    await scrollTo(page, '#current-work');
    await page.waitForFunction(() => document.querySelector('#current-work').getAnimations().length > 0);
    await page.screenshot({ path: `${output}/work-entering-${viewport.width}.png` });
    await page.waitForFunction(() => !document.querySelector('#current-work').classList.contains('work-reveal-pending'));
    assert.ok(await page.locator('.work-reveal-pending').count() > 0, 'Later projects wait for their own viewport entry');
    for (const id of ['project-anticipy', 'project-stellar-learning', 'project-global-health-research', 'project-docubridge', 'project-soma-ai']) {
      await scrollTo(page, '#' + id);
      await page.waitForFunction(id => !document.getElementById(id).classList.contains('work-reveal-pending'), id);
    }
    await page.waitForTimeout(850);
    await scrollTo(page, '#work');
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.work-section').evaluate(el => el.offsetHeight), height, 'Reveals do not move document layout');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'No horizontal overflow');
    const counts = await page.evaluate(() => window.__workReveals);
    assert.equal(counts['current-work'], 1, 'Returning to Elda does not replay its motion');
    assert.ok(Object.values(counts).every(count => count === 1), 'Each work item animates at most once');
    await page.waitForTimeout(850);
    assert.ok(await settled(page), 'All visited work remains fully readable');
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/work-settled-${viewport.width}.png` });
    results.push({ check: `${viewport.width}px individual viewport reveals`, counts, passed: true });
    await context.close();
  }
  const keyboard = await fresh();
  await keyboard.page.locator('.intro-links a').last().focus();
  await keyboard.page.keyboard.press('Tab');
  assert.equal(await keyboard.page.evaluate(() => document.activeElement.id), 'read-elda-feature');
  assert.equal(await keyboard.page.locator('#current-work').evaluate(el => getComputedStyle(el).opacity), '1', 'Keyboard focus exposes its project immediately');
  assert.equal(await keyboard.page.locator('#current-work').evaluate(el => el.getAnimations().length), 0);
  await keyboard.context.close();
  results.push({ check: 'Keyboard focus never waits for a reveal', passed: true });

  const pointer = await fresh({ viewport: { width: 2056, height: 1112 } });
  const hitsElda = () => pointer.page.locator('#read-elda-feature').evaluate(link => {
    const rect = link.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return !!hit && (hit === link || link.contains(hit));
  });
  assert.equal(await hitsElda(), false, 'An invisible project cannot intercept a pointer');
  await pointer.page.mouse.wheel(0, 80);
  await pointer.page.waitForFunction(() => !document.querySelector('#current-work').classList.contains('work-reveal-pending'));
  await pointer.page.waitForTimeout(850);
  assert.equal(await hitsElda(), true, 'The revealed project restores its normal pointer target');
  await pointer.context.close();
  results.push({ check: 'Pending project pointer hit-testing before and after reveal', passed: true });

  for (const mode of ['initial tall viewport', 'resize to tall viewport', 'tall viewport after entrance']) {
    const tall = { width: 1440, height: 6000 };
    const withGate = mode === 'tall viewport after entrance';
    const { context, page, errors } = await fresh({ viewport: mode === 'resize to tall viewport' ? { width: 1440, height: 900 } : tall }, withGate ? () => sessionStorage.removeItem('vn:coastal-entry-seen') : undefined, withGate ? '/?intro=replay' : '/');
    if (mode === 'resize to tall viewport') {
      assert.equal(await page.locator('.work-reveal-pending').count(), 7);
      await page.setViewportSize(tall);
    }
    if (withGate) {
      await page.locator('.entry-gate[open]').waitFor();
      assert.equal(await page.locator('.work-reveal-pending').count(), 7, 'The open entrance does not trigger a false viewport decision');
      await page.getByRole('button', { name: 'Skip intro', exact: true }).click();
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight + 1), 'Fixture cannot scroll');
    await page.waitForFunction(() => !document.querySelector('.work-reveal-pending'));
    assert.ok(await settled(page), mode + ': nothing waits for an impossible scroll');
    assert.deepEqual(errors, []);
    await context.close();
    results.push({ check: mode + ' non-scrollable fallback', passed: true });
  }

  for (const mode of ['Work navigation', 'Explore my work', 'Direct work link']) {
    const anchor = await fresh({}, undefined, mode === 'Direct work link' ? '/#work' : '/');
    if (mode === 'Work navigation') await anchor.page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Work', exact: true }).click();
    if (mode === 'Explore my work') await anchor.page.getByRole('link', { name: /Explore my work/ }).click();
    assert.equal(new URL(anchor.page.url()).hash, '#work');
    await anchor.page.waitForFunction(() => document.querySelector('#current-work').getAnimations().length > 0);
    const sample = () => anchor.page.locator('#current-work').evaluate(el => {
      const style = getComputedStyle(el);
      return { opacity: +style.opacity, y: new DOMMatrixReadOnly(style.transform).m42, pointer: style.pointerEvents };
    });
    const before = await sample();
    assert.ok(before.y > 0 && before.opacity < 1, mode + ': the row starts below its final position');
    assert.equal(before.pointer, 'none', 'A delayed or moving project cannot intercept a pointer');
    await anchor.page.waitForTimeout(250);
    const during = await sample();
    assert.ok(during.y < before.y && during.opacity > before.opacity, mode + ': the row visibly travels and fades in');
    const headingOpacity = await anchor.page.locator('.work-section > .section-heading').evaluate(el => +getComputedStyle(el).opacity);
    assert.ok(headingOpacity > during.opacity, 'The heading leads the first project in the entrance sequence');
    await anchor.page.waitForFunction(() => !document.querySelector('#current-work').classList.contains('work-reveal-pending'));
    assert.deepEqual(await sample(), { opacity: 1, y: 0, pointer: 'auto' });
    assert.ok(await anchor.page.locator('.work-reveal-pending').count() > 0, 'Projects below the viewport still wait for scrolling');
    assert.deepEqual(anchor.errors, []);
    results.push({ check: mode + ' animates and staggers instead of popping in', before, during, passed: true });
    await anchor.context.close();
  }

  const focusedReveal = await fresh({}, undefined, '/#work');
  await focusedReveal.page.waitForFunction(() => document.querySelector('#current-work').getAnimations().length > 0);
  await focusedReveal.page.locator('#read-elda-feature').focus();
  assert.equal(await focusedReveal.page.locator('#current-work').evaluate(el => getComputedStyle(el).opacity), '1');
  assert.equal(await focusedReveal.page.locator('#current-work').evaluate(el => el.getAnimations().length), 0);
  await focusedReveal.context.close();
  results.push({ check: 'Keyboard focus cancels a delayed or active entrance immediately', passed: true });

  const preference = await fresh();
  await scrollTo(preference.page, '#current-work');
  await preference.page.emulateMedia({ reducedMotion: 'reduce' });
  assert.ok(await settled(preference.page), 'Changing motion preference settles pending and active items');
  await preference.context.close();
  results.push({ check: 'Live reduced-motion change', passed: true });

  const restored = await fresh();
  await restored.page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  assert.ok(await settled(restored.page), 'Page lifecycle cleanup leaves a readable restored document');
  await restored.context.close();
  results.push({ check: 'Pagehide/pageshow lifecycle simulation', passed: true });

  const gate = await fresh({}, () => sessionStorage.removeItem('vn:coastal-entry-seen'), '/?intro=replay');
  await gate.page.locator('.entry-gate[open]').waitFor();
  assert.equal(await gate.page.locator('.work-reveal-pending').count(), 7);
  await gate.page.evaluate(() => dispatchEvent(new Event('scroll')));
  assert.deepEqual(await gate.page.evaluate(() => window.__workReveals), {}, 'The modal cannot consume the later work reveals');
  await gate.page.getByRole('button', { name: 'Skip intro', exact: true }).click();
  assert.equal(await gate.page.locator('.work-reveal-pending').count(), 7, 'Closing the gate does not animate every project');
  await gate.context.close();
  results.push({ check: 'Entrance does not trigger the work sequence', passed: true });

  for (const mode of ['reduced', 'static', 'deep-link', 'no-JS', 'missing-observer', 'broken-observer', 'broken-observe']) {
    const init = mode === 'missing-observer' ? () => { window.IntersectionObserver = undefined; }
      : mode === 'broken-observer' ? () => { window.IntersectionObserver = class { constructor() { throw new Error('Test observer failure'); } }; }
      : mode === 'broken-observe' ? () => { IntersectionObserver.prototype.observe = () => { throw new Error('Test observe failure'); }; }
      : undefined;
    const { context, page, errors } = await fresh({ reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference', javaScriptEnabled: mode !== 'no-JS' }, init, mode === 'static' ? '/?motion=static' : mode === 'deep-link' ? '/#about' : '/');
    if (mode === 'broken-observe') await page.mouse.wheel(0, 50);
    await page.waitForFunction(() => !document.querySelector('.work-reveal-pending'));
    assert.ok(await settled(page), mode + ': full reading content is visible');
    assert.deepEqual(errors, []);
    await context.close();
    results.push({ check: mode + ' fallback', passed: true });
  }
  console.log('PASS work reveal checks; evidence: ' + output);
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify({ base, buildHash, results }, null, 2));
  await browser.close();
}
