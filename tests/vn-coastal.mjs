import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = (process.env.QA_URL || 'http://127.0.0.1:4186').replace(/\/$/, '');
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/, 'Use a local preview');
const fingerprint = async () => createHash('sha256').update(await (await fetch(base)).text()).digest('hex');
const buildHash = await fingerprint();
const output = process.env.QA_OUTPUT || '/tmp/portfolio-coastal-qa';
await mkdir(output, { recursive: true });
const cases = ['elda', 'anticipy', 'stellar-learning', 'global-health-research', 'docubridge', 'soma-ai'];
const results = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const noOverflow = async (page, label) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: no horizontal overflow`);
async function ready(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => img.getBoundingClientRect().top < innerHeight).map(img => img.decode().catch(() => {})));
  });
}
async function accessible(page, label) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  const violations = axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }));
  results.push({ check: label + ' axe', violations, incomplete: axe.incomplete.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })) });
  assert.deepEqual(violations, [], label + ': axe accessibility');
}

async function atmosphere() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  await context.addInitScript(() => sessionStorage.setItem('vn:coastal-entry-seen', '1'));
  await context.addInitScript(() => {
    window.__coastalFrames = 0;
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => request(time => { window.__coastalFrames++; callback(time); });
  });
  const page = await context.newPage();
  const videoRequests = [];
  page.on('request', request => { if (/coastal-dusk-loop\.mp4/.test(request.url())) videoRequests.push(request.url()); });
  const state = () => page.evaluate(() => ({
    state: document.body.dataset.coastState,
    frames: window.__coastalFrames,
    x: parseFloat(document.querySelector('.coast-scene').style.getPropertyValue('--coast-x')) || 0,
    y: parseFloat(document.querySelector('.coast-scene').style.getPropertyValue('--coast-y')) || 0,
  }));
  async function idle(label, videoPaused = true) {
    const before = await state();
    await page.waitForTimeout(300);
    const after = await state();
    assert.equal(after.frames, before.frames, label + ': no animation-frame callbacks');
    assert.equal(after.x, 0, label + ': scenery x reset');
    assert.equal(after.y, 0, label + ': scenery y reset');
    if (videoPaused) assert.ok(await page.locator('.coast-film').evaluateAll(videos => videos.every(video => video.paused)), label + ': no film playback');
  }
  await page.goto(base);
  await page.locator('.scene-toggle').waitFor();
  assert.equal((await state()).state, 'running');
  assert.deepEqual(videoRequests, [], 'Film stays deferred above its contact section');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => { const video = document.querySelector('.coast-film'); return video?.readyState >= 2 && !video.paused; }, null, { polling: 50 });
  assert.ok(await page.locator('.coast-film').evaluate(video => video.muted && video.loop && video.playsInline), 'Desktop film is muted, looping and inline');
  await page.evaluate(() => {
    const video = document.querySelector('.coast-film');
    window.__coastalFilmProof = { frames: 0, first: video.currentTime, last: video.currentTime, wrapped: false, duration: video.duration };
    const frame = (_time, metadata) => {
      const proof = window.__coastalFilmProof;
      proof.frames++;
      if (metadata.mediaTime + .5 < proof.last) proof.wrapped = true;
      proof.last = metadata.mediaTime;
      if (!proof.wrapped) video.requestVideoFrameCallback(frame);
    };
    video.requestVideoFrameCallback(frame);
  });
  await page.screenshot({ path: `${output}/film-start-1440.png` });
  await page.waitForFunction(() => document.querySelector('.coast-film').currentTime >= 4, null, { polling: 100 });
  await page.screenshot({ path: `${output}/film-mid-1440.png` });
  await page.waitForFunction(() => window.__coastalFilmProof.wrapped, null, { polling: 100, timeout: 15000 });
  const filmProof = await page.evaluate(() => window.__coastalFilmProof);
  assert.ok(filmProof.frames > 20 && filmProof.duration >= 9 && filmProof.duration <= 11, 'Real browser video frames advance through the ten-second loop');
  results.push({ check: 'Film frame progression', ...filmProof });
  await page.getByRole('button', {name:'Pause film'}).click();
  await page.waitForFunction(() => document.querySelector('.coast-film').paused);
  await page.getByRole('button', {name:'Play film'}).click();
  await page.waitForFunction(() => !document.querySelector('.coast-film').paused);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => document.querySelector('.coast-film').paused && document.querySelector('.scenery').dataset.motion === 'on', null, { polling: 50 });
  await page.mouse.move(1400, 100);
  await page.waitForFunction(() => parseFloat(document.querySelector('.coast-scene').style.getPropertyValue('--coast-x')) < -5.6, null, { polling: 50 });
  await page.waitForFunction(() => {
    if (window.__coastalStableCount !== window.__coastalFrames) {
      window.__coastalStableCount = window.__coastalFrames;
      window.__coastalStableSince = performance.now();
    }
    return performance.now() - window.__coastalStableSince >= 300;
  }, null, { polling: 50, timeout: 8000 });
  const settled = await state();
  assert.ok(settled.frames > 0 && Math.abs(settled.x) <= 6 && Math.abs(settled.y) <= 4, 'Pointer movement is bounded');
  await page.waitForTimeout(300);
  assert.equal((await state()).frames, settled.frames, 'Pointer motion stops scheduling when settled');
  await page.locator('.scene-toggle').click();
  assert.equal((await state()).state, 'paused');
  assert.equal(await page.locator('.scene-toggle').innerText(), 'Play scenery');
  await page.mouse.move(20, 800);
  await idle('Explicit pause');
  await page.locator('.scene-toggle').click();
  assert.equal((await state()).state, 'running');
  await page.mouse.move(1400, 100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.body.dataset.coastState === 'reduced', null, { polling: 50 });
  assert.equal(await page.locator('.scene-toggle').isVisible(), false);
  await page.mouse.move(20, 800);
  await idle('Runtime reduced motion');
  videoRequests.length = 0;
  await page.goto(base);
  await page.locator('.scene-toggle').waitFor({ state: 'attached' });
  assert.equal((await state()).state, 'reduced');
  assert.equal(await page.locator('.scene-toggle').isVisible(), false, 'Initial reduced-motion control is hidden');
  await page.mouse.move(1400, 100);
  await idle('Initial reduced motion');
  assert.deepEqual(videoRequests, [], 'Initial reduced motion never fetches film');
  assert.equal(await page.locator('.coast-film').count(), 0);
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0, 'Reduced motion has no running CSS or Web Animations');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => document.body.dataset.coastState === 'running', null, { polling: 50 });
  await page.mouse.move(20, 800);
  // Simulates the visibility transition; this is not a physical background-tab measurement.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal((await state()).state, 'paused');
  await page.mouse.move(1400, 100);
  await idle('Synthetic hidden document');
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await state()).state, 'running');
  await idle('Visibility restored without pointer input', false);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await idle('Synthetic pagehide');
  videoRequests.length = 0;
  await page.goto(base + '/?motion=static');
  await page.locator('.scene-toggle').waitFor({ state: 'attached' });
  assert.equal((await state()).state, 'reduced');
  assert.equal(await page.locator('.scene-toggle').isVisible(), false);
  await page.mouse.move(20, 800);
  await idle('Static motion query');
  assert.deepEqual(videoRequests, [], 'Static query never fetches film');
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0, 'Static query has no running animations');
  await context.close();

  for (const mode of ['touch', 'save-data', 'failed-fetch', 'rejected-play']) {
    const guarded = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: mode === 'touch', isMobile: mode === 'touch', reducedMotion: 'no-preference' });
    await guarded.addInitScript(() => sessionStorage.setItem('vn:coastal-entry-seen', '1'));
    if (mode === 'save-data') await guarded.addInitScript(() => Object.defineProperty(navigator.connection, 'saveData', { get: () => true }));
    if (mode === 'rejected-play') await guarded.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('Test autoplay denial', 'NotAllowedError')); });
    if (mode === 'failed-fetch') await guarded.route('**/coastal-dusk-loop.mp4', route => route.abort());
    const guardedPage = await guarded.newPage();
    const requests = [];
    guardedPage.on('request', request => { if (/coastal-dusk-loop\.mp4/.test(request.url())) requests.push(request.url()); });
    await guardedPage.goto(base);
    await guardedPage.locator('.scene-toggle').waitFor();
    await guardedPage.waitForFunction(() => document.querySelector('.coast-art')?.naturalWidth > 0, null, { polling: 50 });
    if (mode === 'touch' || mode === 'save-data') {
      assert.equal(await guardedPage.locator('body').getAttribute('data-coast-state'), 'paused', mode + ': starts paused');
      assert.deepEqual(requests, [], mode + ': no automatic video fetch');
      await guardedPage.locator('.scene-toggle').click();
      assert.deepEqual(requests, [], mode + ': media still waits for contact');
      await guardedPage.locator('#contact').scrollIntoViewIfNeeded();
      await guardedPage.waitForFunction(() => { const video = document.querySelector('.coast-film'); return video?.readyState >= 2 && !video.paused; }, null, { polling: 50 });
      assert.ok(requests.length > 0, mode + ': explicit Play loads film');
      await guardedPage.locator('.scene-toggle').click();
      assert.equal(await guardedPage.locator('.coast-film').evaluate(video => video.paused), true, mode + ': Pause stops film');
    } else {
      await guardedPage.locator('#contact').scrollIntoViewIfNeeded();
      await guardedPage.waitForFunction(() => document.querySelector('[data-film-toggle]').hidden);
      await guardedPage.waitForFunction(() => !document.querySelector('.coast-film'), null, { polling: 50 });
      assert.ok(await guardedPage.locator('h1').isVisible(), mode + ': reading remains visible');
      assert.ok(await guardedPage.locator('.coast-art').isVisible(), mode + ': still-art fallback remains');
    }
    await guarded.close();
  }
  results.push({ check: 'Atmosphere lifecycle', passed: 'Bounded pointer motion settles, explicit pause, initial/runtime reduced motion, static query, synthetic hidden/visible transition stop rAF work' });
  results.push({ check: 'Scenic film lifecycle', passed: 'Contact-only muted desktop loop, explicit Play on touch/save-data, no initial reduced/static fetch, pause/hidden/pagehide stop playback, failed fetch/rejected play keep still art' });
  console.log('PASS atmosphere lifecycle');
}

try {
  await atmosphere();
  for (const [width, height] of [[1440, 900], [390, 844], [320, 700], [844, 390]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', colorScheme: 'dark' });
    await context.addInitScript(() => sessionStorage.setItem('vn:coastal-entry-seen', '1'));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await ready(page);
    await noOverflow(page, `${width} home`);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('[data-motion="opening"]').count(), 0, 'No legacy opening playback panel');
    assert.equal(await page.locator('#work article').count(), 6);
    assert.equal(await page.locator('#work article').first().getAttribute('id'), 'current-work');
    assert.match(await page.locator('.intro-copy').innerText(), /COO at Anticipation Labs/);
    assert.match(await page.locator('.intro-copy').innerText(), /develop software for hardware–software integration/);
    assert.match(await page.locator('.intro-copy').innerText(), /bracelet in development/);
    assert.match(await page.locator('.intro-copy').innerText(), /CTO at Stellar Learning/);
    assert.match(await page.locator('#project-anticipy').innerText(), /Paused prototype.*Fellowship coming soon/);
    assert.deepEqual(await page.evaluate(() => {
      const button = document.querySelector('.scene-toggle').getBoundingClientRect();
      const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
      const covered = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const word of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length);
          if ([...range.getClientRects()].some(r => r.left < button.right && r.right > button.left && r.top < button.bottom && r.bottom > button.top)) covered.push(word[0]);
        }
      }
      return covered;
    }), [], `${width}: scenery control does not cover reading text`);
    const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
    for (const [name, href] of [['Work', '#work'], ['About', '#about'], ['Résumé', '/resume'], ['Contact', '#contact']]) {
      const link = nav.getByRole('link', { name, exact: true });
      assert.equal(await link.getAttribute('href'), href, `${name}: native link`);
      assert.ok(await link.isVisible(), `${width} ${name}: visible`);
      const box = await link.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, `${width} ${name}: 44px touch target`);
    }
    await page.screenshot({ path: `${output}/home-${width}.png` });
    await page.screenshot({ path: `${output}/home-full-${width}.png`, fullPage: true });
    await accessible(page, `${width} home`);
    await nav.getByRole('link', { name: 'Work', exact: true }).click();
    assert.equal(new URL(page.url()).hash, '#work');
    assert.ok(await page.locator('#current-work').evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), 'Work reaches the first project');
    await page.screenshot({ path: `${output}/work-${width}.png` });
    await nav.getByRole('link', { name: 'Contact', exact: true }).click();
    assert.equal(new URL(page.url()).hash, '#contact');
    assert.ok(await page.locator('#contact h2').evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight; }), 'Contact heading is in the viewport');
    assert.equal(await page.locator('#contact a[href^="mailto:"]').getAttribute('href'), 'mailto:tejas.kaushik@outlook.com');
    await page.screenshot({ path: `${output}/contact-${width}.png` });

    await page.goto(base);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').innerText(), 'Skip to content');
    assert.ok(await page.locator(':focus').evaluate(el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.top >= 0 && r.bottom <= innerHeight && s.outlineStyle !== 'none'; }), 'Keyboard focus is visible');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#main');
    await page.goto(base);
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').innerText(), 'Work');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#work', 'Keyboard activates native Work navigation');

    for (const slug of cases) {
      await page.goto(base);
      const link = page.locator(`#work a[href="/case-studies/${slug}"]`);
      assert.equal(await link.count(), 1, `${slug}: one direct work link`);
      const box = await link.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, `${slug}: 44px case-link target`);
      await link.click();
      await page.waitForURL(base + '/case-studies/' + slug);
      await ready(page);
      assert.ok(await page.locator('h1').isVisible(), slug + ': case reads immediately');
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://tejasskaushik.com/case-studies/' + slug);
      assert.equal(await page.locator('meta[property="og:type"]').getAttribute('content'), 'article');
      assert.ok((await page.locator('meta[name="description"]').getAttribute('content')).length > 20, slug + ': nonempty description');
      await noOverflow(page, `${width} ${slug}`);
      await accessible(page, `${width} ${slug}`);
      if (slug === 'elda') {
        assert.match(await page.locator('main').innerText(), /Develop software for the hardware–software integration/);
        assert.match(await page.locator('main').innerText(), /Apple Watch is a prototype platform/);
        assert.match(await page.locator('figcaption').first().innerText(), /Concept image. Product in development/);
      }
      if (slug === 'anticipy') {
        assert.equal(await page.locator('#contribution-index details').count(), 12);
        await page.locator('#contribution-C5 summary').click();
        assert.match(await page.locator('#contribution-C5').innerText(), /audio not fully verified/);
        await page.locator('#contribution-C12 summary').click();
        assert.match(await page.locator('#contribution-C12').innerText(), /Product work across apps and hardware/);
      }
      if (slug === 'elda' || slug === 'anticipy') {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({ path: `${output}/${slug}-${width}.png` });
      }
      await page.goBack();
      assert.equal(new URL(page.url()).pathname, '/', 'Browser Back returns to work');
    }
    assert.deepEqual(errors, [], `${width}: no runtime errors`);
    results.push({ check: `${width}×${height}`, passed: 'Six case links, disclosures, content, native anchors, keyboard, overflow, axe, screenshots' });
    await context.close();
    console.log(`PASS coastal ${width}×${height}`);
  }

  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  const page = await noJs.newPage();
  for (const route of ['/', ...cases.map(slug => '/case-studies/' + slug)]) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 200, route + ': server-rendered response');
    assert.ok(await page.locator('h1').isVisible(), route + ': no-JS title');
    assert.equal(await page.locator('[data-motion-controls]:visible, [data-demo-controls]:visible, [data-sound-toggle]:visible, [data-replay-entry]:visible, .scene-toggle:visible').count(), 0, route + ': no dead enhancement controls');
    await noOverflow(page, route + ' no-JS');
  }
  await page.goto(base);
  await page.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Work', exact: true }).click();
  assert.equal(new URL(page.url()).hash, '#work', 'No-JS native Work anchor');
  await page.locator('#read-anticipy-feature').click();
  await page.locator('#contribution-C12 summary').click();
  assert.equal(await page.locator('#contribution-C12').getAttribute('open'), '', 'No-JS native disclosure');
  await page.goto(base);
  await ready(page);
  assert.match(await page.evaluate(() => getComputedStyle(document.body, '::before').backgroundImage), /coastal-dusk-poster\.jpg/, 'No-JS scenery has a CSS poster');
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /coastal-dusk-loop\.mp4/.test(r.name))), false, 'No-JS never fetches film');
  await page.screenshot({ path: `${output}/home-no-js-390.png` });
  results.push({ check: 'No JavaScript', passed: 'All seven reading routes, Work anchor, twelve-record native disclosure, no dead controls' });
  await noJs.close();
  assert.equal(await fingerprint(), buildHash, 'Preview build must remain unchanged during the QA run');
} catch (error) {
  results.push({ check: 'Failure', error: String(error), stack: error.stack });
  throw error;
} finally {
  await browser.close();
  await writeFile(`${output}/results.json`, JSON.stringify({ base, buildHash, generated: new Date().toISOString(), results }, null, 2));
}
console.log(`PASS coastal browser checks; evidence: ${output}`);
