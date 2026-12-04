// Actual entrance-audio source in native/muted Chrome and OfflineAudioContext.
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
    const audit = window.__audio = { contexts: 0, activeContexts: 0, maxContexts: 0, resumes: 0, resumed: 0, closes: 0, oscillators: 0, noise: 0, activeVoices: 0, maxVoices: 0, cancellations: 0, schedules: [] };
    const releases = new Set();
    function track(node, kind, audio) {
      const start = node.start.bind(node), stop = node.stop.bind(node);
      let release = () => {}, entry, frequency, endFrequency;
      if (node.frequency) {
        const set = node.frequency.setValueAtTime.bind(node.frequency);
        const ramp = node.frequency.exponentialRampToValueAtTime.bind(node.frequency);
        node.frequency.setValueAtTime = (value, time) => { frequency = value; return set(value, time); };
        node.frequency.exponentialRampToValueAtTime = (value, time) => { endFrequency = value; return ramp(value, time); };
      }
      node.start = (...args) => {
        start(...args);
        audit[kind]++;
        audit.activeVoices++;
        audit.maxVoices = Math.max(audit.maxVoices, audit.activeVoices);
        entry = { kind, start: args[0] ?? audio.currentTime, frequency, endFrequency };
        audit.schedules.push(entry);
        let released = false;
        release = () => {
          if (released) return;
          released = true;
          audit.activeVoices--;
          releases.delete(release);
        };
        releases.add(release);
        node.addEventListener('ended', release, { once: true });
      };
      node.stop = time => {
        if (time === undefined) { audit.cancellations++; release(); }
        else if (entry) entry.duration = time - entry.start;
        stop(time);
      };
      return node;
    }
    if (mode === 'unsupported') {
      window.AudioContext = window.webkitAudioContext = undefined;
      return;
    }
    if (mode === 'offline') {
      class RenderAudio {
        constructor() {
          this.audio = new OfflineAudioContext(1, 96000, 48000);
          this.destination = this.audio.destination;
          this.sampleRate = this.audio.sampleRate;
          this.state = 'running';
          Object.defineProperty(performance, 'now', { value: () => this.currentTime * 1000 });
          window.__renderAudio = async () => {
            const steps = [0.22, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63];
            const pauses = steps.map((time, i) => this.audio.suspend(time).then(() => {
              window.__engine.tick();
              if (i === 0) { window.__engine.resolve(); window.__engine.transition(); }
              return this.audio.resume();
            }));
            const buffer = await this.audio.startRendering();
            await Promise.all(pauses);
            const samples = buffer.getChannelData(0);
            let peak = 0, lastSample = 0;
            for (let i = 0; i < samples.length; i++) {
              peak = Math.max(peak, Math.abs(samples[i]));
              if (Math.abs(samples[i]) > 0.000001) lastSample = i;
            }
            window.__engine.stop();
            return { peak, peakDbFS: 20 * Math.log10(peak), duration: lastSample / buffer.sampleRate };
          };
        }
        get currentTime() { return this.audio.currentTime; }
        resume() { audit.resumed++; return Promise.resolve(); }
        close() { this.state = 'closed'; return Promise.resolve(); }
        createGain() { return this.audio.createGain(); }
        createOscillator() { return track(this.audio.createOscillator(), 'oscillators', this); }
        createBuffer(...args) { return this.audio.createBuffer(...args); }
        createBufferSource() { return track(this.audio.createBufferSource(), 'noise', this); }
        createBiquadFilter() { return this.audio.createBiquadFilter(); }
      }
      window.AudioContext = RenderAudio;
      return;
    }
    class AuditedAudio extends NativeAudio {
      constructor() {
        super();
        audit.contexts++;
        audit.activeContexts++;
        audit.maxContexts = Math.max(audit.maxContexts, audit.activeContexts);
      }
      resume() {
        audit.resumes++;
        if (mode === 'reject') return Promise.reject(new Error('Audio unavailable'));
        if (mode === 'pending' || mode === 'stalled') return new Promise(resolve => { window.__resolveAudio = resolve; });
        return super.resume().then(() => { audit.resumed++; });
      }
      close() {
        for (const release of releases) release();
        return super.close().then(() => { audit.closes++; audit.activeContexts--; });
      }
      createOscillator() { return track(super.createOscillator(), 'oscillators', this); }
      createBufferSource() { return track(super.createBufferSource(), 'noise', this); }
    }
    window.AudioContext = AuditedAudio;
  }, mode);
  await context.route('**/__entry-audio-module.js', route => route.fulfill({ contentType: 'text/javascript', body: outputText }));
  await context.route('**/__entry-audio-test', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><label><input type="checkbox">Enable sound</label><button id="run">Run</button><button id="stop">Stop</button><script type="module">
    import { createEntryAudio } from '/__entry-audio-module.js';
    document.querySelector('#run').onclick = () => {
      if (document.querySelector('input').checked) {
        window.__engine = createEntryAudio();
        if (window.__launchOnRun) window.__engine.launch();
      }
    };
    document.querySelector('#stop').onclick = () => window.__engine?.stop();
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
    const { schedules, ...counts } = await page.evaluate(() => window.__audio);
    results.push({ mode, ...counts });
  } finally { await context.close(); }
}

const enable = async page => {
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
};
const call = (page, method) => page.evaluate(method => window.__engine[method](), method);
const drain = page => page.waitForFunction(() => window.__audio.activeVoices === 0);

try {
  await scenario('native', async page => {
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__audio.contexts), 0, 'Import and unchecked Run are silent');
    await enable(page);
    await page.waitForFunction(() => window.__audio.resumed === 1);
    assert.equal(await page.evaluate(() => window.__audio.oscillators + window.__audio.noise), 0, 'Creation alone schedules no sounds');
    await call(page, 'launch');
    await page.waitForFunction(() => window.__audio.oscillators === 1 && window.__audio.noise === 1);
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__audio.contexts), 1, 'Repeated creation reuses the single context');
    await page.evaluate(() => { for (let i = 0; i < 100; i++) window.__engine.tick(); });
    assert.equal(await page.evaluate(() => window.__audio.noise), 2, 'A burst of typing callbacks schedules one tick');
    await drain(page);
    await page.waitForTimeout(50);
    await call(page, 'tick');
    assert.equal(await page.evaluate(() => window.__audio.noise), 3, 'Later typed characters can schedule new ticks');
    await call(page, 'resolve');
    await call(page, 'transition');
    await page.evaluate(() => { for (let i = 0; i < 20; i++) { window.__engine.launch(); window.__engine.resolve(); window.__engine.transition(); } });
    assert.equal(await page.evaluate(() => window.__audio.oscillators), 4, 'Launch and the three resolution tones play once');
    assert.equal(await page.evaluate(() => window.__audio.noise), 4, 'Transition plays once');
    assert.ok(await page.evaluate(() => window.__audio.maxVoices <= 6), 'Concurrent sources stay within the six-voice cap');
    const schedules = await page.evaluate(() => window.__audio.schedules);
    assert.deepEqual(schedules.filter(s => s.kind === 'oscillators').map(s => Math.round(s.frequency)), [190, 660, 990, 1320]);
    assert.equal(schedules[0].endFrequency, 70, 'Launch descends to its intended final pitch');
    assert.ok(schedules.some(s => s.kind === 'noise' && Math.abs(s.duration - 0.03) < 0.001), 'Typing sources last 30 ms');
    assert.ok(schedules.every(s => s.duration <= 0.901), 'Every individual source has a scheduled bounded stop');
    await drain(page);
    const beforeSilence = await page.evaluate(() => window.__audio.oscillators + window.__audio.noise);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.__audio.oscillators + window.__audio.noise), beforeSilence, 'No ambient or recurring sources');
    await call(page, 'stop');
    await page.waitForFunction(() => window.__audio.closes === 1);

    await page.evaluate(() => { window.__launchOnRun = true; });
    await enable(page);
    await page.waitForFunction(() => window.__audio.resumed === 2);
    await page.waitForFunction(() => window.__audio.oscillators === 5);
    assert.equal(await page.evaluate(() => window.__audio.noise), 5, 'Launch called in the Run gesture survives asynchronous resume');
    await page.evaluate(() => { window.__engine.launch(); window.__engine.resolve(); window.__engine.transition(); window.__engine.tick(); window.__engine.stop(); });
    await page.waitForFunction(() => window.__audio.closes === 2);
    assert.ok(await page.evaluate(() => window.__audio.cancellations >= 6), 'Stop cancels every current and future source');
    assert.equal(await page.evaluate(() => window.__audio.activeVoices), 0);
    await enable(page);
    await page.waitForFunction(() => window.__audio.resumed === 3);
    await call(page, 'launch');
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await page.waitForFunction(() => window.__audio.closes === 3);
    await enable(page);
    await page.waitForFunction(() => window.__audio.resumed === 4);
    await call(page, 'transition');
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForFunction(() => window.__audio.closes === 4);
    assert.equal(await page.evaluate(() => window.__audio.maxContexts), 1);
  });
  for (const mode of ['unsupported', 'reject', 'pending', 'stalled']) {
    await scenario(mode, async page => {
      await enable(page);
      await page.evaluate(() => { window.__engine.launch(); window.__engine.tick(); window.__engine.resolve(); window.__engine.transition(); });
      if (mode === 'pending') {
        await call(page, 'stop');
        await page.waitForFunction(() => window.__audio.closes === 1);
        await page.evaluate(() => window.__resolveAudio());
      } else if (mode !== 'unsupported') await page.waitForFunction(() => window.__audio.closes === 1);
      assert.equal(await page.evaluate(() => window.__audio.oscillators + window.__audio.noise), 0, `${mode}: unavailable or stale audio remains silent`);
    });
  }
  await scenario('offline', async page => {
    await enable(page);
    await page.waitForFunction(() => window.__audio.resumed === 1);
    await call(page, 'launch');
    const rendered = await page.evaluate(() => window.__renderAudio());
    assert.ok(rendered.peak > 0.015 && rendered.peak < 0.2, 'Actual mixed waveform retains digital headroom without clipping');
    assert.ok(rendered.duration < 1.3, 'The controlled sequence ends after its last scheduled cue');
    assert.equal(await page.evaluate(() => window.__audio.oscillators), 4, 'Offline graph includes launch and resolution');
    assert.equal(await page.evaluate(() => window.__audio.noise), 9, 'Offline graph includes seven ticks and both noise gestures');
    assert.ok(await page.evaluate(() => window.__audio.maxVoices <= 6));
    results.push({ mode: 'rendered-mix', ...rendered });
  });
  console.log(JSON.stringify({ passed: true, results, limits: ['Actual module transpiled into an isolated browser fixture; no entry-dialog integration claim', 'Muted headless Chrome; no physical audition', 'Visibility and pagehide events simulated'] }, null, 2));
} finally { await browser.close(); }
