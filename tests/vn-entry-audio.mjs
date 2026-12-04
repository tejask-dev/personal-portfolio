// The actual chime module in native, muted Chrome; entry-dialog wiring is tested separately.
// QA_URL=http://127.0.0.1:4187 node tests/vn-entry-audio.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { chromium } from 'playwright';

const base = process.env.QA_URL || 'http://127.0.0.1:4187';
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/, 'Use a local server');
const source = await readFile(new URL('../client/src/vn/entry-chime.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext } });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const results = [];

async function scenario(mode, run) {
  const context = await browser.newContext();
  await context.addInitScript(mode => {
    const NativeAudio = window.AudioContext;
    window.__chime = { contexts: 0, active: 0, maximum: 0, resumes: 0, closes: 0, starts: 0, ticks: 0, cancelledTicks: 0, lastTick: 0 };
    if (mode === 'unsupported') {
      window.AudioContext = window.webkitAudioContext = undefined;
      return;
    }
    if (mode === 'offline') {
      class RenderAudio {
        constructor() {
          this.audio = new OfflineAudioContext(1, 62400, 48000);
          this.destination = this.audio.destination;
          this.sampleRate = this.audio.sampleRate;
          this.currentTime = 0;
          this.state = 'running';
          window.__renderChime = async () => {
            const buffer = await this.audio.startRendering();
            const samples = buffer.getChannelData(0);
            let peak = 0, lastSample = 0;
            for (let i = 0; i < samples.length; i++) {
              peak = Math.max(peak, Math.abs(samples[i]));
              if (Math.abs(samples[i]) > 0.000001) lastSample = i;
            }
            return { peak, peakDbFS: 20 * Math.log10(peak), duration: lastSample / buffer.sampleRate };
          };
        }
        resume() { return Promise.resolve(); }
        close() { this.state = 'closed'; return Promise.resolve(); }
        createGain() { return this.audio.createGain(); }
        createOscillator() { return this.audio.createOscillator(); }
        createBuffer(...args) { return this.audio.createBuffer(...args); }
        createBufferSource() { return this.audio.createBufferSource(); }
      }
      window.AudioContext = RenderAudio;
      return;
    }
    class AuditedAudio extends NativeAudio {
      constructor() {
        super();
        const audit = window.__chime;
        audit.contexts++;
        audit.active++;
        audit.maximum = Math.max(audit.maximum, audit.active);
      }
      resume() {
        window.__chime.resumes++;
        if (mode === 'reject') return Promise.reject(new Error('Audio unavailable'));
        if (mode === 'pending') return new Promise(resolve => { window.__resolveChime = resolve; });
        return super.resume();
      }
      close() {
        return super.close().then(() => { window.__chime.closes++; window.__chime.active--; });
      }
      createOscillator() {
        const voice = super.createOscillator();
        const start = voice.start.bind(voice);
        voice.start = time => { start(time); window.__chime.starts++; };
        return voice;
      }
      createBufferSource() {
        const tick = super.createBufferSource();
        const start = tick.start.bind(tick), stop = tick.stop.bind(tick);
        tick.start = time => {
          start(time);
          window.__chime.ticks++;
          window.__chime.lastTick = Math.max(window.__chime.lastTick, time - this.currentTime + tick.buffer.duration);
        };
        tick.stop = time => {
          if (time === undefined) window.__chime.cancelledTicks++;
          stop(time);
        };
        return tick;
      }
    }
    window.AudioContext = AuditedAudio;
  }, mode);
  await context.route('**/__entry-audio-module.js', route => route.fulfill({ contentType: 'text/javascript', body: outputText }));
  await context.route('**/__entry-audio-test', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><label><input type="checkbox">Enable sound</label><button id="enter">Enter portfolio</button><button id="stop">Stop</button><script type="module">
    import { playEntryChime } from '/__entry-audio-module.js';
    let stop = () => {};
    document.querySelector('#enter').onclick = () => { if (document.querySelector('input').checked) stop = playEntryChime(); };
    document.querySelector('#stop').onclick = () => stop();
    document.documentElement.dataset.ready = '';
  </script>` }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(new URL('/__entry-audio-test', base).href);
    await page.waitForFunction(() => document.documentElement.dataset.ready !== undefined);
    await run(page);
    assert.deepEqual(errors, [], `${mode}: no browser errors`);
    results.push({ mode, ...await page.evaluate(() => window.__chime) });
  } finally { await context.close(); }
}

const enable = async page => {
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enter portfolio' }).click();
};

try {
  await scenario('native', async page => {
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => window.__chime.contexts), 0, 'Import and page load are silent');
    await page.getByRole('button', { name: 'Enter portfolio' }).click();
    assert.equal(await page.evaluate(() => window.__chime.contexts), 0, 'Unchecked Enter is silent');
    await enable(page);
    await page.waitForFunction(() => window.__chime.starts === 3);
    await page.getByRole('button', { name: 'Enter portfolio' }).click();
    assert.equal(await page.evaluate(() => window.__chime.contexts), 1, 'Repeated Enter never overlaps contexts');
    await page.waitForFunction(() => window.__chime.closes === 1);
    assert.equal(await page.evaluate(() => window.__chime.starts), 3, 'One chord ends without looping');
    assert.equal(await page.evaluate(() => window.__chime.ticks), 10, 'One bounded typing sequence accompanies the chord');
    assert.ok(await page.evaluate(() => window.__chime.lastTick < 1), 'Typing ends within the one-second boot');
    await enable(page);
    await page.waitForFunction(() => window.__chime.starts === 6);
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.waitForFunction(() => window.__chime.closes === 2);
    await enable(page);
    await page.waitForFunction(() => window.__chime.starts === 9);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await page.waitForFunction(() => window.__chime.closes === 3);
    await enable(page);
    await page.waitForFunction(() => window.__chime.starts === 12);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForFunction(() => window.__chime.closes === 4);
    assert.equal(await page.evaluate(() => window.__chime.maximum), 1, 'At most one live chime context');
    assert.equal(await page.evaluate(() => window.__chime.cancelledTicks), 40, 'All scheduled tick sources are stopped on completion or cancellation');
  });
  await scenario('unsupported', async page => {
    await enable(page);
    assert.equal(await page.evaluate(() => window.__chime.contexts), 0);
  });
  await scenario('reject', async page => {
    await enable(page);
    await page.waitForFunction(() => window.__chime.closes === 1);
    assert.equal(await page.evaluate(() => window.__chime.starts), 0, 'Denied resume makes no sound');
  });
  await scenario('pending', async page => {
    await enable(page);
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.waitForFunction(() => window.__chime.closes === 1);
    await page.evaluate(() => window.__resolveChime());
    assert.equal(await page.evaluate(() => window.__chime.starts), 0, 'Late resume cannot resurrect a stopped chime');
    assert.equal(await page.evaluate(() => window.__chime.ticks), 0, 'Late resume cannot schedule typing ticks');
  });
  await scenario('offline', async page => {
    await enable(page);
    const rendered = await page.evaluate(() => window.__renderChime());
    assert.ok(rendered.peak > 0.015 && rendered.peak < 0.12, 'Actual mixed waveform has conservative digital headroom without clipping');
    assert.ok(rendered.duration <= 1.06, 'Chord and ticks finish within the declared duration');
    results.push({ mode: 'rendered-mix', ...rendered });
  });
  console.log(JSON.stringify({ passed: true, results, limits: ['Actual module transpiled into an isolated browser fixture; no entry-dialog integration claim', 'Muted headless Chrome; no physical audition', 'Visibility and pagehide events simulated'] }, null, 2));
} finally { await browser.close(); }
