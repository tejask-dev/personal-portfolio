/** Render the real website's oscillator graph through an OfflineAudioContext facade.
 * This meters synthesized digital audio, not speakers/headphones or perceived quality.
 * QA_URL=http://127.0.0.1:4187 node tests/vn-audio.mjs
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = process.env.QA_URL || 'http://127.0.0.1:4187';
const out = process.env.QA_OUTPUT || path.join(root, 'design/v-next/qa');
await mkdir(out, {recursive:true});
const hash = input => createHash('sha256').update(input).digest('hex');
const sourceHash = hash(await readFile(path.join(root, 'client/src/vn/motion.ts')));
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
const results = [];
const version = await browser.version();
const ffmpegVersion = spawnSync('ffmpeg',['-version'],{encoding:'utf8'}).stdout.split('\n')[0];
function wav(floatBytes, sampleRate, channels) {
  const header = Buffer.alloc(44);
  header.write('RIFF',0); header.writeUInt32LE(36 + floatBytes.length,4); header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16); header.writeUInt16LE(3,20); header.writeUInt16LE(channels,22);
  header.writeUInt32LE(sampleRate,24); header.writeUInt32LE(sampleRate * 4 * channels,28); header.writeUInt16LE(4 * channels,32); header.writeUInt16LE(32,34);
  header.write('data',36); header.writeUInt32LE(floatBytes.length,40);
  return Buffer.concat([header,floatBytes]);
}
try {
  for (const cue of [{name:'decisions-quiet',kind:'decisions',variant:'quiet',duration:1.24,count:3},{name:'decisions-expressive',kind:'decisions',variant:'expressive',duration:2.4,count:3}]) {
    const context = await browser.newContext({viewport:{width:1440,height:2000},reducedMotion:'no-preference'});
    await context.addInitScript(({duration}) => {
      window.__audioCaptures = [];
      class CaptureContext {
        constructor() {
          this.offline = new OfflineAudioContext(2, Math.ceil(48000 * (duration + 0.1)), 48000);
          this.destination = this.offline.destination;
          this.state = 'running';
          this.events = [];
          window.__audioCaptures.push(this);
        }
        get currentTime() { return this.offline.currentTime; }
        resume() { this.events.push({action:'resume'}); return Promise.resolve(); }
        close() { this.events.push({action:'close'}); this.state = 'closed'; return Promise.resolve(); }
        createGain() { return this.offline.createGain(); }
        createOscillator() {
          const oscillator = this.offline.createOscillator();
          const start = oscillator.start.bind(oscillator), stop = oscillator.stop.bind(oscillator);
          oscillator.start = when => { this.events.push({action:'start',time:when,type:oscillator.type,frequency:oscillator.frequency.value}); start(when); };
          oscillator.stop = when => { this.events.push({action:'stop',time:when}); stop(when); };
          return oscillator;
        }
      }
      window.AudioContext = CaptureContext;
      window.webkitAudioContext = CaptureContext;
      window.__renderCue = async () => {
        const capture = window.__audioCaptures.at(-1);
        const buffer = await capture.offline.startRendering();
        const samples = new Float32Array(buffer.length * buffer.numberOfChannels);
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const values = buffer.getChannelData(channel);
          for (let frame = 0; frame < buffer.length; frame++) samples[frame * buffer.numberOfChannels + channel] = values[frame];
        }
        const bytes = new Uint8Array(samples.buffer);
        let binary = '';
        for (let i=0;i<bytes.length;i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
        let peak = 0;
        for (const sample of samples) peak = Math.max(peak,Math.abs(sample));
        return {base64:btoa(binary),sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels,frames:buffer.length,peak,events:capture.events};
      };
    },{duration:cue.duration});
    const page = await context.newPage();
    const motionResponses = [];
    page.on('response', response => { if (new URL(response.url()).pathname === '/src/vn/motion.ts') motionResponses.push(response); });
    const response = await page.goto(`${base}/case-studies/anticipy?motion=${cue.variant}`);
    const html = await response.text();
    const entries = [...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)].map(match => match[1]);
    const entry = entries.find(url => url.includes('/src/vn/main.ts')) ?? entries.find(url => url.includes('/assets/'));
    const bundleHash = entry ? hash(await (await context.request.get(new URL(entry, base).href)).body()) : null;
    const group = page.locator(`[data-motion="${cue.kind}"]`);
    await group.locator('[data-play="sound"]').waitFor({state:'visible'});
    assert.equal(await page.evaluate(() => window.__audioCaptures.length),0,'Page load must not create audio');
    await group.scrollIntoViewIfNeeded();
    await group.locator('[data-play="sound"]').click();
    await page.waitForFunction(() => window.__audioCaptures.length === 1);
    const captured = await page.evaluate(() => window.__renderCue());
    const runtimeMode = entry?.includes('/src/') ? 'development source transformed by Vite' : 'production bundle';
    const runtimeHash = motionResponses.length ? hash(await motionResponses.at(-1).body()) : bundleHash;
    const starts = captured.events.filter(event => event.action === 'start');
    assert.equal(starts.length,cue.count,`${cue.name}: actual scheduled voices`);
    const filename = `audio-${cue.name}.wav`;
    const file = path.join(out,filename);
    await writeFile(file,wav(Buffer.from(captured.base64,'base64'),captured.sampleRate,captured.channels));
    const meter = spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-af','loudnorm=I=-24:TP=-6:LRA=11:print_format=json','-f','null','-'],{encoding:'utf8'});
    assert.equal(meter.status,0,`ffmpeg metering failed: ${meter.stderr}`);
    const measured = JSON.parse(meter.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/s)[0]);
    const integratedLUFS = Number(measured.input_i), truePeakDbTP = Number(measured.input_tp);
    const withinTarget = integratedLUFS >= -26 && integratedLUFS <= -22 && truePeakDbTP <= -6;
    await context.close();
    results.push({cue:cue.name,filename,sourceHash,bundleHash,runtimeMode,runtimeHash,starts,sampleRate:captured.sampleRate,channels:captured.channels,frames:captured.frames,samplePeakDbFS:20*Math.log10(captured.peak),integratedLUFS,truePeakDbTP,withinTarget});
  }
  const context = await browser.newContext({viewport:{width:1440,height:2000},reducedMotion:'no-preference'});
  await context.addInitScript(() => {
    const Original = window.AudioContext;
    window.__audioAudit = {contexts:0,resumes:0,closes:0,destinations:[],starts:[],stops:[]};
    class AuditedContext extends Original {
      constructor() { super(); window.__audioAudit.contexts++; window.__audioAudit.destinations.push({channels:this.destination.channelCount,sampleRate:this.sampleRate}); }
      resume() { window.__audioAudit.resumes++; return super.resume(); }
      close() { return super.close().then(() => { window.__audioAudit.closes++; }); }
      createOscillator() {
        const oscillator = super.createOscillator();
        const start = oscillator.start.bind(oscillator), stop = oscillator.stop.bind(oscillator);
        oscillator.start = time => { window.__audioAudit.starts.push({time,at:this.currentTime}); start(time); };
        oscillator.stop = time => { window.__audioAudit.stops.push({time,at:this.currentTime}); stop(time); };
        return oscillator;
      }
    }
    window.AudioContext = AuditedContext;
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  await page.goto(`${base}/case-studies/anticipy?motion=quiet`);
  const opening = page.locator('[data-motion="decisions"]');
  await opening.scrollIntoViewIfNeeded();
  await opening.locator('[data-play="silent"]').waitFor({state:'visible'});
  await page.waitForTimeout(850);
  assert.equal(await page.evaluate(() => window.__audioAudit.contexts),0,'Page load is silent');
  await opening.locator('[data-play="silent"]').click();
  await page.waitForTimeout(850);
  assert.equal(await page.evaluate(() => window.__audioAudit.contexts),0,'Plain replay is silent');
  await opening.locator('[data-play="sound"]').click();
  await page.waitForFunction(() => window.__audioAudit.starts.length === 3);
  assert.equal(await opening.locator('[data-stop]').isEnabled(),true);
  await opening.locator('[data-stop]').click();
  await page.waitForFunction(() => window.__audioAudit.closes === 1);
  let audit = await page.evaluate(() => window.__audioAudit);
  assert.equal(audit.contexts,1);
  assert.equal(audit.resumes,1);
  assert.equal(audit.destinations[0].channels,2,'Offline stereo matches actual browser destination');
  assert.equal(audit.stops.length,6,'Stop reschedules all three actual oscillator stops');
  for (const stopped of audit.stops.slice(-3)) assert.ok(stopped.time - stopped.at <= 0.021,'Cancellation fades within 20 ms plus tolerance');
  assert.equal(await opening.locator('[data-stop]').isDisabled(),true);
  await opening.locator('[data-play="silent"]').click();
  await page.waitForTimeout(850);
  assert.equal(await page.evaluate(() => window.__audioAudit.starts.length),3,'Plain replay after audible run is silent');
  await page.emulateMedia({reducedMotion:'reduce'});
  await opening.locator('[data-play="sound"]').click();
  await page.waitForFunction(() => window.__audioAudit.starts.length === 6);
  assert.equal(await opening.locator('.decision-mark').first().evaluate(element => element.getAnimations().length),0,'Explicit sound works with still reduced-motion drawing');
  await opening.locator('[data-stop]').click();
  await page.waitForFunction(() => window.__audioAudit.closes === 2);
  assert.deepEqual(errors,[],'Real audio lifecycle emits no browser exceptions');
  audit = await page.evaluate(() => window.__audioAudit);
  await context.close();
  const report = {checkedAt:new Date().toISOString(),base,browser:version,ffmpeg:ffmpegVersion,sourceHash,method:'Actual website motion runtime (mode recorded per cue); its real oscillator graph rendered through a zero-time stereo (matching the default browser destination) OfflineAudioContext facade. ffmpeg loudnorm input measurements; output normalization not used. Separate native AudioContext lifecycle instrumented in muted headless Chrome.',targets:{integratedLUFS:[-26,-22],truePeakDbTP:-6},results,nativeLifecycle:{passed:true,...audit},limits:['No physical speaker/headphone audition','No device output latency measurement','Short sparse cues are sensitive to loudness gating; measurements are digital rather than perceived quality']};
  await writeFile(path.join(out,'audio-measurements.json'),JSON.stringify(report,null,2)+'\n');
  await writeFile(path.join(out,'audio-measurements.md'),`# Optional audio measurement\n\nChecked ${report.checkedAt} against ${base}. Chrome ${version}; ${ffmpegVersion}.\n\n${report.method}\n\n| Cue | Integrated LUFS | True peak dBTP | Target |\n|---|---:|---:|---|\n${results.map(result => `| ${result.cue} | ${result.integratedLUFS} | ${result.truePeakDbTP} | ${result.withinTarget ? 'Pass' : 'Below requested loudness'} |`).join('\n')}\n\nTarget: −24 ±2 LUFS and ≤−6 dBTP. Native AudioContext checks passed: no automatic or plain-replay audio, explicit activation, 20ms stop scheduling with completed context closure, and explicit audio while reduced motion leaves the drawing still.\n\nNo physical speaker/headphone audition or device-output-latency measurement. Sparse short-cue loudness is sensitive to gating. WAV files render the actual website runtime graph through browser Web Audio; no separately copied synthesizer or normalized output is substituted. Source and loaded entry bundle hashes are recorded in audio-measurements.json.\n`);
  console.log(JSON.stringify(report,null,2));
  assert.ok(results.every(result => result.withinTarget),'One or more real synthesized cues misses provisional loudness/true-peak target; see audio-measurements.json');
} finally {
  await browser.close();
}
