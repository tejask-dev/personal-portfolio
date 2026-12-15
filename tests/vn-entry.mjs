import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = (process.env.QA_URL || 'http://127.0.0.1:4187').replace(/\/$/, '');
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/, 'Use a local preview');
const fingerprint = async () => createHash('sha256').update(await (await fetch(base)).text()).digest('hex');
const buildHash = await fingerprint();
const output = process.env.QA_OUTPUT || '/tmp/portfolio-entry-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];

async function fresh(options = {}, initialize) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', ...options });
  await context.addInitScript(() => {
    window.__entryAudio = { contexts: 0, starts: [] };
    window.__entryRafCalls = 0;
    const requestFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => requestFrame(time => { window.__entryRafCalls++; callback(time); });
    const Audio = window.AudioContext;
    if (Audio) window.AudioContext = new Proxy(Audio, {
      construct(target, args) {
        const context = Reflect.construct(target, args);
        window.__entryAudio.contexts++;
        const oscillator = context.createOscillator.bind(context);
        context.createOscillator = () => {
          const voice = oscillator();
          const start = voice.start.bind(voice);
          voice.start = (...args) => { window.__entryAudio.starts.push(voice.frequency.value); return start(...args); };
          return voice;
        };
        return context;
      },
    });
  });
  if (initialize) await context.addInitScript(initialize);
  const page = await context.newPage();
  const requests = [], errors = [];
  page.on('request', request => { if (/coastal-dusk-loop\.mp4/.test(request.url())) requests.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  return { context, page, requests, errors };
}
const noGate = async page => assert.equal(await page.locator('.entry-gate').count(), 0, 'Reading page bypasses the opening');
const audio = page => page.evaluate(() => window.__entryAudio);
async function gateReady(page) {
  await page.locator('.entry-gate[open]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('body').getAttribute('data-entry-state'), 'ready');
}
async function observeCommand(page) {
  const expected = 'npm start @Tejass_Kaushik007', samples = [];
  const deadline = Date.now() + 6000;
  let previous = '';
  while (Date.now() < deadline) {
    const text = await page.locator('.terminal-command').textContent();
    assert.ok(expected.startsWith(text) && text.startsWith(previous), 'Terminal command reveals a growing character prefix');
    if (text !== samples.at(-1)) samples.push(text);
    if (text === expected) return samples;
    previous = text;
    await page.waitForTimeout(80);
  }
  assert.fail('Terminal command did not finish within its bounded entrance window');
}
async function clickRun(page) {
  // The fluid glass deliberately never has stable bounds. Use the real pointer
  // after entrance, checking that its center reaches Run before clicking it.
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.entry-glass')).opacity) >= .99);
  const point = await page.locator('.entry-enter').evaluate(el => {
    const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    return { x, y, hit: document.elementFromPoint(x, y)?.closest('button') === el };
  });
  assert.equal(point.hit, true, 'Run is pointer-accessible during the glass animation');
  await page.mouse.click(point.x, point.y);
}
async function typingSnapshot(page) {
  const snapshot = await page.locator('.intro-typing').evaluate(clone => {
    const source = document.querySelector('.intro-copy:not(.intro-typing)');
    const chars = [...clone.querySelectorAll('.typed-char')];
    const visible = chars.filter(el => el.classList.contains('is-visible'));
    const revealing = chars.filter(el => el.classList.contains('is-revealing'));
    const rect = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    return {
      total: chars.length,
      visible: visible.length,
      revealing: revealing.length,
      progressed: chars.filter(el => el.classList.contains('is-visible') || el.classList.contains('is-revealing')).length,
      fullText: clone.textContent,
      sourceText: source.textContent,
      settledWrong: visible.filter(el => el.textContent !== el.dataset.char).length,
      blocks: [...clone.querySelectorAll('[data-reveal-block]')].map(block => ({
        id: block.dataset.revealBlock,
        total: block.querySelectorAll('.typed-char').length,
        visible: block.querySelectorAll('.typed-char.is-visible').length,
        revealing: block.querySelectorAll('.typed-char.is-revealing').length,
      })),
      hiddenPainted: chars.filter(el => {
        if (el.classList.contains('is-visible') || el.classList.contains('is-revealing')) return false;
        const css = getComputedStyle(el);
        return Number(css.opacity) > .01 && css.color !== 'rgba(0, 0, 0, 0)' && !/rgba\([^)]*,\s*0\)$/.test(css.color);
      }).length,
      layout: ['p', 'a'].flatMap(selector => {
        const originals = [...source.querySelectorAll(selector)];
        return [...clone.querySelectorAll(selector)].map((el, index) => ({ selector, original: rect(originals[index]), clone: rect(el) }));
      }).concat(['.identity', '.identity em'].map(selector => ({
        selector,
        original: rect(document.querySelector(selector)),
        clone: rect(document.querySelector(selector.replace('.identity', '.identity-typing'))),
      }))),
    };
  });
  assert.ok(snapshot.total > 0, 'Typing exposes independently observable character glyphs');
  assert.equal(snapshot.fullText, snapshot.sourceText, 'The full paragraph content is retained during the visual glyph reveal');
  assert.equal(snapshot.settledWrong, 0, 'Settled glyphs show their original characters');
  assert.equal(snapshot.hiddenPainted, 0, 'Unrevealed glyphs remain visually hidden');
  for (const { selector, original, clone } of snapshot.layout) {
    for (const axis of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(original[axis] - clone[axis]) < 1.5, `${selector}: typing preserves ${axis} without word or link reflow`);
  }
  return { total: snapshot.total, visible: snapshot.visible, revealing: snapshot.revealing, progressed: snapshot.progressed, blocks: snapshot.blocks };
}
async function assertAnimationIdle(page, label) {
  const deadline = Date.now() + 5000;
  let previous = await page.evaluate(() => window.__entryRafCalls), stable = 0;
  while (Date.now() < deadline) {
    await page.waitForTimeout(150);
    const current = await page.evaluate(() => window.__entryRafCalls);
    stable = current === previous ? stable + 1 : 0;
    if (stable === 3) return;
    previous = current;
  }
  assert.fail(label + ': application animation callbacks did not stop');
}

try {
  for (const [width, height] of [[1440, 900], [1280, 720], [1280, 600], [390, 844], [320, 700], [844, 390]]) {
    const { context, page, requests, errors } = await fresh({ viewport: { width, height } });
    await page.goto(base);
    await gateReady(page);
    assert.equal(await page.locator('.entry-enter').evaluate(el => el === document.activeElement), true, 'Enter receives dialog focus');
    assert.deepEqual(requests, [], 'Scenic film is deferred while entry is open');
    assert.equal((await audio(page)).contexts, 0, 'Fresh entry does not start audio');
    assert.equal(await page.locator('[data-entry-sound]').isChecked(), true);
    assert.match(await page.locator('.entry-gate').innerText(), /Turn on sound and use headphones for best experience\./);
    const commandSamples = await observeCommand(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector('.entry-gate').scrollWidth <= innerWidth + 1), `${width}: no opening overflow`);
    assert.ok(await page.locator('.entry-glass').evaluate(el => {
      const css = getComputedStyle(el);
      return ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'].every(side => parseFloat(css[side]) === 0) && css.outlineStyle === 'none';
    }), `${width}: fluid container has no CSS border or outline`);
    for (const selector of ['.entry-enter', '.entry-skip']) {
      assert.ok(await page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') === el; }), `${width} ${selector}: actual visible target`);
    }
    for (const selector of ['.entry-enter', '.entry-skip', '.entry-footnote label']) {
      assert.ok(await page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44; }), `${width}×${height} ${selector}: entire control fits the viewport`);
    }
    assert.equal(await page.locator('.terminal-command').innerText(), 'npm start @Tejass_Kaushik007');
    assert.equal(await page.locator('.entry-enter').getAttribute('aria-label'), 'Run portfolio');
    assert.match(await page.locator('.entry-run-hint').innerText(), /Press Return to Run/);
    assert.ok(await page.locator('.terminal-command').evaluate(el => el.getBoundingClientRect().width > 100), 'Typed command reaches its readable final width');
    assert.ok(await page.locator('.terminal-command').evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${width}: complete command fits its visible field`);
    await page.screenshot({ path: `${output}/entry-${width}${width === 1280 ? `-${height}` : ''}.png` });
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    results.push({ check: `${width}×${height} entry axe`, commandSamples, violations: axe.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), incomplete: axe.incomplete.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })) });
    assert.equal(axe.violations.length, 0, `${width}: opening axe violations`);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('.entry-gate').evaluate(el => el.contains(document.activeElement) || document.activeElement === document.body), true, 'Tab does not reach inert background controls');
    }
    assert.equal(await page.locator('.entry-gate').evaluate(el => el.contains(document.activeElement)), true, 'Tab returns to a dialog control after the browser focus boundary');
    await page.mouse.wheel(0, 800);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(220);
    await gateReady(page);
    assert.equal(await page.evaluate(() => scrollY + document.querySelector('.entry-gate').scrollTop), 0);
    await page.keyboard.press('Escape');
    await gateReady(page);
    assert.ok(await page.locator('.entry-skip').evaluate(el => document.activeElement === el));
    assert.equal((await audio(page)).contexts, 0, 'Escape focuses Skip without opening audio');
    await page.keyboard.press('Enter');
    await noGate(page);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('vn:coastal-entry-seen')), '1');
    await page.reload();
    await noGate(page);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS entry layout ${width}×${height}`);
  }

  const fluid = await fresh();
  await fluid.page.goto(base);
  await gateReady(fluid.page);
  await fluid.page.locator('.entry-liquid[data-state="running"] canvas').waitFor({ timeout: 10000 });
  await fluid.page.waitForTimeout(1800);
  const frameA = await fluid.page.screenshot({ path: `${output}/liquid-frame-a-1440.png` });
  const callbacksA = await fluid.page.evaluate(() => window.__entryRafCalls);
  await fluid.page.waitForTimeout(1500);
  const frameB = await fluid.page.screenshot({ path: `${output}/liquid-frame-b-1440.png` });
  const callbacksB = await fluid.page.evaluate(() => window.__entryRafCalls);
  const changedFraction = await fluid.page.evaluate(async ({ a, b }) => {
    const pixels = async src => {
      const image = new Image(); image.src = src; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const [first, second] = await Promise.all([pixels(a), pixels(b)]);
    let changed = 0;
    for (let i = 0; i < first.length; i += 4) if (Math.abs(first[i] - second[i]) + Math.abs(first[i + 1] - second[i + 1]) + Math.abs(first[i + 2] - second[i + 2]) > 18) changed++;
    return changed / (first.length / 4);
  }, { a: `data:image/png;base64,${frameA.toString('base64')}`, b: `data:image/png;base64,${frameB.toString('base64')}` });
  assert.ok(callbacksB - callbacksA > 5, 'The liquid surface produces ongoing animation frames');
  assert.ok(changedFraction > .001, 'Rendered fluid frames visibly change beyond a blinking caret');
  await fluid.page.locator('.entry-liquid canvas').evaluate(canvas => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  assert.equal(await fluid.page.locator('.entry-liquid').getAttribute('data-state'), 'still', 'Context-loss handler restores the still fallback');
  assert.equal(await fluid.page.locator('.entry-liquid canvas').count(), 0, 'Context-loss handler removes the failed canvas');
  await fluid.page.screenshot({ path: `${output}/liquid-fallback-1440.png` });
  await fluid.page.locator('.entry-skip').click();
  await noGate(fluid.page);
  await assertAnimationIdle(fluid.page, 'Disposed liquid surface');
  assert.deepEqual(fluid.errors, []);
  results.push({ check: 'Liquid frame progression and context-loss fallback', changedFraction, callbacks: callbacksB - callbacksA, passed: true });
  await fluid.context.close();

  const hidden = await fresh();
  await hidden.page.goto(base);
  await gateReady(hidden.page);
  await hidden.page.locator('.entry-liquid[data-state="running"] canvas').waitFor({ timeout: 10000 });
  await hidden.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await gateReady(hidden.page);
  assert.equal(await hidden.page.locator('.entry-liquid canvas').count(), 0);
  await assertAnimationIdle(hidden.page, 'Hidden opening');
  await hidden.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await gateReady(hidden.page);
  await hidden.page.locator('.entry-liquid[data-state="running"] canvas').waitFor({timeout: 10000});
  await hidden.page.locator('.entry-skip').click();
  await noGate(hidden.page);
  results.push({ check: 'Hidden opening releases the shader and stays open on return', passed: true });
  await hidden.context.close();

  for (const failure of ['blocked WebGL', 'failed mask']) {
    const broken = await fresh({}, failure === 'blocked WebGL' ? () => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return kind === 'webgl2' ? null : getContext.call(this, kind, ...args); };
    } : undefined);
    if (failure === 'failed mask') await broken.context.route('**/portfolio/entry-liquid-mask.png', route => route.abort());
    await broken.page.goto(base);
    await gateReady(broken.page);
    await broken.page.locator('.entry-liquid[data-state="still"]').waitFor({ timeout: 10000 });
    assert.equal(await broken.page.locator('.entry-liquid canvas').count(), 0, failure + ': failed canvas is absent');
    await clickRun(broken.page);
    await broken.page.locator('.entry-gate').waitFor({ state: 'detached', timeout: 5000 });
    await broken.page.keyboard.press('Tab');
    assert.equal(await broken.page.locator('.entry-text-clone').count(), 0);
    assert.ok(await broken.page.locator('.identity').isVisible(), failure + ': Run still reaches the reading page');
    await assertAnimationIdle(broken.page, failure);
    assert.deepEqual(broken.errors, []);
    results.push({ check: failure + ' fallback', passed: true });
    await broken.context.close();
  }

  const late = await fresh();
  let releaseModule, heldModule;
  const moduleRelease = new Promise(resolve => { releaseModule = resolve; });
  const moduleHeld = new Promise(resolve => { heldModule = resolve; });
  await late.context.route(/entry-liquid-[^/]+\.js(?:\?.*)?$/, async route => { heldModule(); await moduleRelease; await route.continue(); });
  await late.page.goto(base, { waitUntil: 'domcontentloaded' });
  await gateReady(late.page);
  await Promise.race([moduleHeld, new Promise((_, reject) => setTimeout(() => reject(new Error('Lazy liquid module was not requested')), 8000))]);
  await late.page.locator('.entry-skip').click();
  await noGate(late.page);
  releaseModule();
  await late.page.waitForTimeout(700);
  assert.equal(await late.page.locator('.entry-liquid canvas').count(), 0, 'A late lazy import cannot recreate the dismissed opening');
  await assertAnimationIdle(late.page, 'Late liquid import after Skip');
  assert.deepEqual(late.errors, []);
  results.push({ check: 'Dismissal before lazy shader import resolves', passed: true });
  await late.context.close();

  const entered = await fresh();
  await entered.page.goto(base);
  await gateReady(entered.page);
  await entered.page.locator('[data-entry-sound]').uncheck();
  await entered.page.evaluate(() => {
    window.__originalIntro = document.querySelector('.intro-copy');
    window.__originalIntroHtml = window.__originalIntro.innerHTML;
    window.__originalIdentity = document.querySelector('.identity');
    window.__originalIdentityHtml = window.__originalIdentity.innerHTML;
    window.__entryRevealDelay = [];
    const gate = document.querySelector('.entry-gate');
    const snapshot = () => ({
      elapsed: performance.now() - window.__entryLeavingAt,
      clones: document.querySelectorAll('.entry-text-clone').length,
      originalOpacity: [window.__originalIdentity, window.__originalIntro].map(el => getComputedStyle(el).opacity),
      revealing: document.querySelectorAll('.entry-text-clone .is-revealing, .entry-text-clone .typed-char.is-visible').length,
      glyphs: document.querySelectorAll('.entry-text-clone .typed-char').length,
    });
    const leavingObserver = new MutationObserver(() => {
      if (!gate.classList.contains('is-leaving')) return;
      leavingObserver.disconnect();
      window.__entryLeavingAt = performance.now();
      window.__entryRevealDelay.push(snapshot());
      setTimeout(() => window.__entryRevealDelay.push(snapshot()), 200);
      setTimeout(() => window.__entryRevealDelay.push(snapshot()), 400);
    });
    leavingObserver.observe(gate, { attributes: true, attributeFilter: ['class'] });
    const closedObserver = new MutationObserver(() => {
      if (gate.isConnected) return;
      window.__entryClosedAt = performance.now();
      closedObserver.disconnect();
    });
    closedObserver.observe(document.body, { childList: true });
    document.querySelector('.entry-enter').addEventListener('click', () => { window.__entryClickedAt = performance.now(); }, { once: true });
  });
  const start = Date.now();
  await clickRun(entered.page);
  assert.equal(await entered.page.locator('.terminal-command').textContent(), 'npm start @Tejass_Kaushik007', 'Run completes a still-typing command immediately');
  assert.equal(await entered.page.locator('body').getAttribute('data-entry-state'), 'leaving');
  assert.deepEqual(entered.requests, [], 'Film is still deferred during the exit transition');
  await entered.page.waitForTimeout(300);
  assert.ok((await entered.page.locator('.terminal-log').innerText()).length > 0, 'Launch logs type before exit');
  await entered.page.screenshot({ path: `${output}/entry-transition-1440.png` });
  await entered.page.locator('.entry-gate.is-leaving').waitFor({ timeout: 5000 });
  await entered.page.waitForTimeout(300);
  await entered.page.screenshot({ path: `${output}/entry-fade-1440.png` });
  await entered.page.locator('.entry-gate').waitFor({ state: 'detached', timeout: 5000 });
  await entered.page.locator('.intro-typing').waitFor();
  const transitionMs = await entered.page.evaluate(() => window.__entryClosedAt - window.__entryClickedAt);
  assert.ok(transitionMs >= 3500 && transitionMs < 5000, `Unhurried terminal launch transition timing: ${transitionMs}ms`);
  const revealDelay = await entered.page.evaluate(() => window.__entryRevealDelay);
  assert.equal(revealDelay.length, 3, 'Leaving start and two delayed preparation states were observed');
  for (const sample of revealDelay) {
    assert.ok(sample.elapsed < 510, 'Preparation was sampled before the 520ms reveal boundary');
    assert.equal(sample.clones, 2, 'Heading and paragraph clones exist from the start of leaving');
    assert.ok(sample.glyphs > 0, 'The delayed reveal has its full glyph layout prepared');
    assert.deepEqual(sample.originalOpacity, ['0', '0'], 'Original text stays hidden throughout the reveal delay');
    assert.equal(sample.revealing, 0, 'Prepared clones do not reveal early through the fade');
  }
  assert.equal(await entered.page.evaluate(() => window.__originalIntro === document.querySelector('.intro-copy:not(.intro-typing)') && window.__originalIntro.innerHTML === window.__originalIntroHtml), true, 'Original paragraphs and links survive typing unchanged');
  assert.equal(await entered.page.evaluate(() => window.__originalIdentity === document.querySelector('.identity:not(.identity-typing)') && window.__originalIdentity.innerHTML === window.__originalIdentityHtml), true, 'Original heading survives the decorative reveal unchanged');
  assert.equal(await entered.page.locator('.intro-typing').getAttribute('aria-hidden'), 'true');
  assert.equal(await entered.page.locator('.intro-typing [id]').count(), 0, 'Typing clone has no duplicate IDs');
  assert.equal(await entered.page.locator('.intro-typing a').evaluateAll(links => links.every(link => link.tabIndex === -1)), true, 'Typing clone has no keyboard stops');
  assert.equal((await audio(entered.page)).contexts, 0, 'Unchecked Enter is silent');
  const firstTyping = await typingSnapshot(entered.page);
  await entered.page.screenshot({ path: `${output}/entry-dither-early-1440.png` });
  await entered.page.waitForTimeout(500);
  const laterTyping = await typingSnapshot(entered.page);
  assert.ok(laterTyping.progressed > firstTyping.progressed && laterTyping.visible < laterTyping.total, 'Character reveal progresses while the full text retains its layout');
  await entered.page.screenshot({ path: `${output}/entry-typing-1440.png` });
  await entered.page.locator('.intro-typing').waitFor({ state: 'detached', timeout: 5200 });
  const typingMs = await entered.page.evaluate(() => performance.now() - window.__entryLeavingAt);
  assert.ok(typingMs >= 4000 && typingMs < 6500, `Introduction reveals deliberately without a long lockout: ${typingMs}ms`);
  assert.equal(await entered.page.locator('.entry-text-clone').count(), 0, 'All decorative text copies are removed at completion');
  assert.ok(Date.now() - start - transitionMs < 5500, 'Typing completes within roughly five seconds after entry');
  assert.equal(await entered.page.locator('.intro-copy').evaluate(el => getComputedStyle(el).opacity), '1');
  assert.deepEqual(entered.requests, [], 'The closing shot is still deferred until the contact section');
  await entered.page.screenshot({ path: `${output}/entry-finished-1440.png` });
  await assertAnimationIdle(entered.page, 'Completed entry');
  await entered.page.locator('#contact').scrollIntoViewIfNeeded();
  await entered.page.locator('.coast-film.is-ready').waitFor();
  assert.ok(entered.requests.length > 0, 'Desktop film starts when its contact section comes into view');
  await entered.page.reload();
  await noGate(entered.page);
  results.push({ check: 'Enter transition and typing', transitionMs, typingMs, revealDelay, typingSamples: [firstTyping, laterTyping], passed: 'Original text hidden from leaving start; prepared clones wait through the reveal delay; original DOM preserved; glyph reveal progresses without paragraph or link reflow; decorative clone completes; film starts after entry; mute remains silent' });
  await entered.context.close();

  // Start while only system fonts are available. The text after a late swap
  // must settle onto the same baseline as the still-animating copy.
  const lateFonts = await fresh();
  let releaseFonts;
  const holdFonts = new Promise(resolve => { releaseFonts = resolve; });
  await lateFonts.page.route('**/fonts/*.woff2', async route => { await holdFonts; await route.continue(); });
  try {
    await lateFonts.page.goto(base, { waitUntil: 'domcontentloaded' });
    await lateFonts.page.locator('.entry-gate[open]').waitFor();
    await lateFonts.page.keyboard.press('Enter');
    await lateFonts.page.locator('.intro-typing').waitFor();
    assert.equal(await lateFonts.page.evaluate(() => document.fonts.status), 'loading');
    await typingSnapshot(lateFonts.page);
    releaseFonts();
    await lateFonts.page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    await typingSnapshot(lateFonts.page);
    assert.deepEqual(lateFonts.errors, []);
    results.push({ check: 'Late web fonts preserve the greeting and paragraph baselines', passed: true });
  } finally {
    releaseFonts();
    await lateFonts.context.close();
  }

  for (const [width, blocked] of [[390, false], [320, false], [320, true]]) {
    const label = blocked ? width + '-fallback' : String(width);
    const mobile = await fresh({ viewport: { width, height: 844 } });
    if (blocked) await mobile.page.route('**/fonts/*.woff2', route => route.abort());
    await mobile.page.goto(base);
    await gateReady(mobile.page);
    await clickRun(mobile.page);
    await mobile.page.locator('.entry-gate').waitFor({ state: 'detached', timeout: 5000 });
    await mobile.page.locator('.intro-typing').waitFor();
    const sample = await typingSnapshot(mobile.page);
    await mobile.page.screenshot({ path: `${output}/entry-dither-${label}.png` });
    await mobile.page.locator('.intro-typing').waitFor({ state: 'detached', timeout: 5200 });
    assert.equal(await mobile.page.locator('.entry-text-clone').count(), 0);
    assert.equal(await mobile.page.locator('.intro-copy').evaluate(el => getComputedStyle(el).opacity), '1');
    await mobile.page.screenshot({ path: `${output}/entry-finished-${label}.png` });
    results.push({ check: `${label} text reveal geometry and settlement`, sample, passed: true });
    await mobile.context.close();
  }

  for (const action of ['Skip intro', 'muted Skip intro', 'checked Enter', 'keyboard Enter', 'checkbox Enter', 'typing interruption', 'pointer interruption', 'replay']) {
    const { context, page, requests } = await fresh();
    await page.goto(base);
    await gateReady(page);
    if (action.startsWith('muted')) await page.locator('[data-entry-sound]').uncheck();
    if (action.includes('Skip') || action === 'replay') {
      await page.locator('.entry-skip').click();
      await noGate(page);
      assert.equal(await page.locator('.intro-typing').count(), 0, 'Skip omits typing');
      assert.equal((await audio(page)).contexts, action.startsWith('muted') ? 0 : 1, 'Skip respects sound without running the terminal');
      if (action === 'replay') {
        await page.getByRole('button', { name: 'Replay opening', exact: true }).click();
        await gateReady(page);
        assert.ok(await page.locator('.coast-film').evaluateAll(videos => videos.every(video => video.paused)), 'Replay pauses background film');
        await page.locator('.entry-skip').click();
        await noGate(page);
        assert.equal(await page.locator('[data-replay-entry]').evaluate(el => document.activeElement === el), true, 'Replay restores focus');
      }
    } else {
      if (action === 'checkbox Enter') {
        await page.locator('[data-entry-sound]').focus();
        await page.keyboard.press('Enter');
      } else if (action === 'keyboard Enter') await page.keyboard.press('Enter');
      else await clickRun(page);
      if (action === 'checked Enter') {
        await page.waitForFunction(() => window.__entryAudio.starts.length > 0, null, { polling: 50 });
        const observed = await audio(page);
        assert.ok(observed.contexts > 0 && observed.starts.length > 0, 'Checked Enter starts the original cue after consent');
      }
      await page.locator('.entry-gate').waitFor({ state: 'detached', timeout: 5000 });
      await page.locator('.intro-typing').waitFor();
      if (action === 'pointer interruption') {
        await page.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Work', exact: true }).click();
        assert.equal(new URL(page.url()).hash, '#work');
      } else await page.keyboard.press('Tab');
      assert.equal(await page.locator('.intro-typing').count(), 0, 'User interaction cancels typing immediately');
      assert.equal(await page.locator('.intro-copy').evaluate(el => getComputedStyle(el).opacity), '1');
    }
    await page.reload();
    await noGate(page);
    results.push({ check: action, passed: true, filmRequests: requests.length });
    await context.close();
  }

  for (const mode of ['hash', 'case', 'reduced', 'static', 'blocked storage']) {
    const { context, page } = await fresh(mode === 'reduced' ? { reducedMotion: 'reduce' } : {}, mode === 'blocked storage' ? () => { Storage.prototype.getItem = () => { throw new DOMException('Test storage denial', 'SecurityError'); }; } : undefined);
    await page.goto(base + ({ hash: '/#work', case: '/case-studies/elda', static: '/?motion=static' }[mode] || '/'));
    await noGate(page);
    assert.ok(await page.locator('h1').isVisible(), mode + ': reading is available');
    assert.equal(await page.locator('.intro-typing').count(), 0);
    assert.equal((await audio(page)).contexts, 0);
    if (mode === 'reduced' || mode === 'static') {
      await page.getByRole('button', { name: 'Replay opening', exact: true }).click();
      await gateReady(page);
      assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0, mode + ': explicit replay also honors no motion');
      const transform = await page.locator('.entry-glass').evaluate(el => getComputedStyle(el).transform);
      await page.mouse.move(100, 100);
      assert.equal(await page.locator('.entry-glass').evaluate(el => getComputedStyle(el).transform), transform, mode + ': explicit replay has no pointer tilt');
      assert.equal(await page.locator('.entry-liquid canvas').count(), 0, mode + ': no active WebGL liquid surface');
      await assertAnimationIdle(page, mode + ' replay');
      await page.locator('.entry-skip').click();
      await noGate(page);
    }
    results.push({ check: mode + ' bypass', passed: true });
    await context.close();
  }

  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await noJs.newPage();
  await page.goto(base);
  await noGate(page);
  assert.equal(await page.locator('[data-replay-entry]:visible').count(), 0, 'No dead replay control without JavaScript');
  assert.ok(await page.locator('.identity').isVisible());
  assert.equal(await page.locator('.intro-copy').evaluate(el => getComputedStyle(el).opacity), '1');
  await page.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Work', exact: true }).click();
  assert.equal(new URL(page.url()).hash, '#work');
  await page.screenshot({ path: `${output}/entry-no-js-390.png` });
  await noJs.close();
  results.push({ check: 'No-JS reading', passed: true });
  assert.equal(await fingerprint(), buildHash, 'Preview build must remain unchanged during the QA run');
} catch (error) {
  results.push({ check: 'Failure', error: String(error), stack: error.stack });
  throw error;
} finally {
  await browser.close();
  await writeFile(`${output}/results.json`, JSON.stringify({ base, buildHash, generated: new Date().toISOString(), results }, null, 2));
}
console.log(`PASS opening checks; evidence: ${output}`);
