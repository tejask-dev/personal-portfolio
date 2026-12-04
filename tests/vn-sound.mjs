// Native Web Audio lifecycle in muted headless Chrome; no physical listening claim.
// QA_URL=http://127.0.0.1:4187 node tests/vn-sound.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.QA_URL || 'http://127.0.0.1:4187';
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/, 'Use a local server');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const results = [];

async function scenario(mode, run) {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.addInitScript(mode => {
    const NativeAudio = window.AudioContext;
    window.__soundMode = mode;
    window.__soundPending = [];
    window.__soundAudit = { contexts: 0, resumes: 0, closes: 0, starts: 0, active: 0, maximum: 0 };
    if (mode === 'unsupported') {
      window.AudioContext = window.webkitAudioContext = undefined;
      return;
    }
    class AuditedAudio extends NativeAudio {
      releases = new Set();
      constructor() {
        super();
        window.__soundAudit.contexts++;
      }
      resume() {
        window.__soundAudit.resumes++;
        if (window.__soundMode === 'reject') return Promise.reject(new Error('Audio denied'));
        if (window.__soundMode === 'pending') return new Promise((resolve, reject) => window.__soundPending.push({ resolve, reject }));
        return super.resume();
      }
      close() {
        for (const release of this.releases) release();
        return super.close().then(() => { window.__soundAudit.closes++; });
      }
      createOscillator() {
        if (window.__soundMode === 'throw') throw new Error('Audio device unavailable');
        const oscillator = super.createOscillator();
        const start = oscillator.start.bind(oscillator);
        oscillator.start = time => {
          start(time);
          const audit = window.__soundAudit;
          audit.starts++;
          audit.active++;
          audit.maximum = Math.max(audit.maximum, audit.active);
          let released = false;
          const release = () => {
            if (released) return;
            released = true;
            audit.active--;
            this.releases.delete(release);
          };
          this.releases.add(release);
          oscillator.addEventListener('ended', release, { once: true });
        };
        return oscillator;
      }
    }
    window.AudioContext = AuditedAudio;
    window.webkitAudioContext = undefined;
  }, mode);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(base);
    const toggle = page.getByRole('button', { name: /Sound (off|on): interface sound/ });
    await toggle.waitFor({ state: 'visible' });
    await page.evaluate(() => {
      const fixture = document.createElement('div');
      fixture.innerHTML = '<button id="sound-test-button" type="button"><span>Test sound</span></button><input id="sound-test-input" aria-label="Test typing"><button id="sound-test-demo" data-play="sound">Demo control</button><button id="sound-test-disabled" disabled>Disabled control</button>';
      document.body.append(fixture);
    });
    await run(page, toggle);
    assert.deepEqual(errors, [], `${mode}: no browser errors`);
    results.push({ mode, ...await page.evaluate(() => window.__soundAudit) });
  } finally {
    await context.close();
  }
}

const hover = page => page.locator('#sound-test-button').dispatchEvent('pointerover', { pointerType: 'mouse' });
const audit = page => page.evaluate(() => window.__soundAudit);
const quiet = async page => {
  await page.waitForTimeout(170);
  // Native audio completion can lag wall time when parallel browser checks are busy.
  await page.waitForFunction(() => window.__soundAudit.active === 0);
};

try {
  await scenario('native', async (page, toggle) => {
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    await hover(page);
    await page.locator('#sound-test-button').focus();
    await page.locator('#sound-test-button').evaluate(element => element.click());
    assert.equal((await audit(page)).contexts, 0, 'Load, hover, focus and click remain silent until opted in');

    await toggle.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    assert.deepEqual(await audit(page), { contexts: 1, resumes: 1, closes: 0, starts: 0, active: 0, maximum: 0 }, 'Keyboard enable creates one context without a surprise cue');
    await hover(page);
    await page.waitForFunction(() => window.__soundAudit.starts === 1);
    await quiet(page);
    await page.locator('#sound-test-input').focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'sound-test-button');
    assert.equal((await audit(page)).starts, 2, 'Keyboard focus has an equivalent cue, including reduced motion');
    await quiet(page);
    const beforeBurst = (await audit(page)).starts;
    await page.evaluate(() => {
      const button = document.querySelector('#sound-test-button');
      for (let i = 0; i < 100; i++) button.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    });
    assert.equal((await audit(page)).starts, beforeBurst + 1, 'A rapid hover burst schedules one cue');
    await quiet(page);
    await page.locator('#sound-test-button span').evaluate(element => element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', relatedTarget: element.parentElement })));
    assert.equal((await audit(page)).starts, beforeBurst + 1, 'Moving within a control does not retrigger');
    await page.locator('#sound-test-demo').dispatchEvent('pointerover', { pointerType: 'mouse' });
    await page.locator('#sound-test-demo').evaluate(element => element.click());
    await page.locator('#sound-test-disabled').dispatchEvent('pointerover', { pointerType: 'mouse' });
    await page.locator('#sound-test-button').dispatchEvent('pointerover', { pointerType: 'touch' });
    await page.locator('#sound-test-input').fill('Typing stays silent');
    assert.equal((await audit(page)).starts, beforeBurst + 1, 'Demo controls, disabled controls, touch hover and typing are silent');

    for (let i = 0; i < 8; i++) {
      await page.locator('#sound-test-button').evaluate(element => element.click());
      await page.waitForTimeout(115);
    }
    assert.ok((await audit(page)).maximum <= 2, 'At most two simultaneous native oscillator voices');
    await toggle.click();
    await page.waitForFunction(() => window.__soundAudit.closes === 1);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    const afterMute = (await audit(page)).starts;
    await hover(page);
    assert.equal((await audit(page)).starts, afterMute, 'Mute prevents new voices');
    assert.equal((await audit(page)).active, 0, 'Mute closes active audio');

    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForFunction(() => window.__soundAudit.closes === 2);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await hover(page);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false', 'Becoming visible does not re-enable audio');
    assert.equal((await audit(page)).contexts, 2);

    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await page.waitForFunction(() => window.__soundAudit.closes === 3);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false', 'Persisted page lifecycle requires a new gesture');
    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    assert.equal((await audit(page)).contexts, 4, 'Toggle remains usable after persisted page lifecycle');
  });

  await scenario('unsupported', async (page, toggle) => {
    assert.equal(await toggle.isDisabled(), true);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    await hover(page);
    assert.equal((await audit(page)).contexts, 0);
  });

  await scenario('reject', async (page, toggle) => {
    await toggle.click();
    await page.waitForFunction(() => window.__soundAudit.closes === 1);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false', 'Denied resume fails quietly');
    await page.evaluate(() => { window.__soundMode = 'native'; });
    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    assert.equal((await audit(page)).contexts, 2, 'Visitor can retry after a denied resume');
    await page.evaluate(() => { window.__soundMode = 'throw'; });
    await hover(page);
    await page.waitForFunction(() => window.__soundAudit.closes === 2);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false', 'Audio graph errors safely mute');
  });

  await scenario('pending', async (page, toggle) => {
    await toggle.click();
    await page.waitForFunction(() => window.__soundPending.length === 1);
    await toggle.click();
    await page.waitForFunction(() => window.__soundAudit.closes === 1);
    await toggle.click();
    await page.waitForFunction(() => window.__soundPending.length === 2);
    await toggle.click();
    await page.waitForFunction(() => window.__soundAudit.closes === 2);
    await page.evaluate(() => { window.__soundMode = 'native'; });
    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
    await page.evaluate(() => {
      window.__soundPending[0].resolve();
      window.__soundPending[1].reject(new Error('Stale denial'));
    });
    await quiet(page);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true', 'Stale success and rejection cannot overwrite the current enable');
    assert.equal((await audit(page)).closes, 2);
    assert.equal((await audit(page)).starts, 0, 'Pending resume never schedules a cue');
  });
  console.log(JSON.stringify({ passed: true, results, limits: ['Muted headless Chrome; no physical speaker/headphone audition', 'Visibility and persisted page lifecycle events are simulated'] }, null, 2));
} finally {
  await browser.close();
}
