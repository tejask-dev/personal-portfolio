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

try {
  for (const [width, height] of [[1440, 900], [1280, 720], [1280, 600], [390, 844], [320, 700], [844, 390]]) {
    const { context, page, requests, errors } = await fresh({ viewport: { width, height } });
    await page.goto(base);
    await gateReady(page);
    assert.equal(await page.locator('.entry-enter').evaluate(el => el === document.activeElement), true, 'Enter receives dialog focus');
    assert.deepEqual(requests, [], 'Scenic film is deferred while entry is open');
    assert.equal((await audio(page)).contexts, 0, 'Fresh entry does not start audio');
    assert.equal(await page.locator('[data-entry-sound]').isChecked(), false);
    await page.waitForTimeout(1700);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector('.entry-gate').scrollWidth <= innerWidth + 1), `${width}: no opening overflow`);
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
    results.push({ check: `${width} entry axe`, violations: axe.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), incomplete: axe.incomplete.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })) });
    assert.equal(axe.violations.length, 0, `${width}: opening axe violations`);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('.entry-gate').evaluate(el => el.contains(document.activeElement) || document.activeElement === document.body), true, 'Tab does not reach inert background controls');
    }
    assert.equal(await page.locator('.entry-gate').evaluate(el => el.contains(document.activeElement)), true, 'Tab returns to a dialog control after the browser focus boundary');
    await page.keyboard.press('Escape');
    await noGate(page);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('vn:coastal-entry-seen')), '1');
    assert.equal((await audio(page)).contexts, 0, 'Escape remains silent');
    await page.reload();
    await noGate(page);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS entry layout ${width}×${height}`);
  }

  const entered = await fresh();
  await entered.page.goto(base);
  await gateReady(entered.page);
  await entered.page.evaluate(() => {
    window.__originalIntro = document.querySelector('.intro-copy');
    window.__originalIntroHtml = window.__originalIntro.innerHTML;
    document.querySelector('.entry-enter').addEventListener('click', () => { window.__entryClickedAt = performance.now(); }, { once: true });
  });
  const start = Date.now();
  await clickRun(entered.page);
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
  const transitionMs = await entered.page.evaluate(() => performance.now() - window.__entryClickedAt);
  assert.ok(transitionMs >= 1500 && transitionMs < 5000, `Terminal launch transition timing: ${transitionMs}ms`);
  assert.equal(await entered.page.evaluate(() => window.__originalIntro === document.querySelector('.intro-copy:not(.intro-typing)') && window.__originalIntro.innerHTML === window.__originalIntroHtml), true, 'Original paragraphs and links survive typing unchanged');
  assert.equal(await entered.page.locator('.intro-typing').getAttribute('aria-hidden'), 'true');
  assert.equal(await entered.page.locator('.intro-typing [id]').count(), 0, 'Typing clone has no duplicate IDs');
  assert.equal(await entered.page.locator('.intro-typing a').evaluateAll(links => links.every(link => link.tabIndex === -1)), true, 'Typing clone has no keyboard stops');
  assert.equal((await audio(entered.page)).contexts, 0, 'Unchecked Enter is silent');
  await entered.page.waitForTimeout(500);
  const typedCount = await entered.page.locator('.intro-typing').innerText();
  assert.ok(typedCount.length > 0 && typedCount.length < (await entered.page.evaluate(() => window.__originalIntro.textContent.length)), 'Decorative typing progresses');
  await entered.page.screenshot({ path: `${output}/entry-typing-1440.png` });
  await entered.page.locator('.intro-typing').waitFor({ state: 'detached', timeout: 5200 });
  assert.ok(Date.now() - start - transitionMs < 5500, 'Typing completes within roughly five seconds after entry');
  assert.equal(await entered.page.locator('.intro-copy').evaluate(el => getComputedStyle(el).opacity), '1');
  assert.ok(entered.requests.length > 0, 'Desktop film starts after entry completes');
  await entered.page.screenshot({ path: `${output}/entry-finished-1440.png` });
  await entered.page.reload();
  await noGate(entered.page);
  results.push({ check: 'Enter transition and typing', transitionMs, passed: 'Original DOM preserved; decorative clone progresses, is hidden from AT, completes and leaves normal reading; film starts after entry; no sound by default' });
  await entered.context.close();

  for (const action of ['Skip intro', 'checked Skip intro', 'checked Enter', 'keyboard Enter', 'checkbox Enter', 'typing interruption', 'pointer interruption', 'replay']) {
    const { context, page, requests } = await fresh();
    await page.goto(base);
    await gateReady(page);
    if (action.startsWith('checked')) await page.locator('[data-entry-sound]').check();
    if (action.includes('Skip') || action === 'replay') {
      await page.locator('.entry-skip').click();
      await noGate(page);
      assert.equal(await page.locator('.intro-typing').count(), 0, 'Skip omits typing');
      assert.equal((await audio(page)).contexts, 0, 'Skip never starts chime, even when checked');
      if (action === 'replay') {
        await page.getByRole('button', { name: 'Replay opening', exact: true }).click();
        await gateReady(page);
        assert.ok(await page.locator('.coast-film').evaluateAll(videos => videos.every(video => video.paused)), 'Replay pauses background film');
        await page.keyboard.press('Escape');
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
        await page.waitForFunction(() => window.__entryAudio.starts.some(f => Math.abs(f - 196) < .1), null, { polling: 50 });
        const observed = await audio(page);
        for (const expected of [196, 246.94, 293.66]) assert.ok(observed.starts.some(f => Math.abs(f - expected) < .1), 'Checked Enter plays the chime voices');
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
      await page.keyboard.press('Escape');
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
