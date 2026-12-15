// Capture the actual UI at a fixed clock. Chrome, Playwright and ffmpeg.
// QA_URL=http://127.0.0.1:4187 node scripts/portfolio-teaser.mjs [--portrait] [--proof]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { transformWithEsbuild } from 'vite';
import { renderScore } from './teaser-score.mjs';

const portrait = process.argv.includes('--portrait');
const proof = process.argv.includes('--proof');
const width = portrait ? 396 : 1280, height = portrait ? 704 : 720;
const fps = proof ? 6 : 30;
const scale = proof ? 1 : (portrait ? 1080 : 1920) / width;
const base = (process.env.QA_URL || 'http://127.0.0.1:4187').replace(/\/+$/, '');
const dest = resolve(process.env.TEASER_OUTPUT || 'design/v-next/implementation-qa/life');
const file = join(dest, 'Tejass-Kaushik-' + (portrait ? 'vertical' : 'widescreen') + (proof ? '-proof' : '') + '.mp4');
const scratch = await mkdtemp(join(tmpdir(), 'coastal-film-'));
const raw = join(scratch, 'picture.mp4'), pcm = join(scratch, 'score.s16le');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const ffmpeg = (...args) => {
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = once(ff, 'close');
  return { input: ff.stdin, check: async () => {
    const [code] = await done;
    if (code !== 0) throw new Error('ffmpeg exit ' + code);
  }};
};
const frames = ffmpeg('-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', 'pipe:0',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', proof ? '21' : '16', '-preset', 'veryfast',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', raw);
const clamp = n => Math.max(0, Math.min(n, 1));
const ease = t => { const k = clamp(t); return k * k * (3 - 2 * k); };
let page, session, elapsed = 0, frameNumber = 0;
const fail = [];
async function open(path) {
  await page?.close();
  page = await browser.newPage({
    viewport: { width, height }, timezoneId: 'America/Toronto', isMobile: portrait, hasTouch: portrait,
    deviceScaleFactor: scale,
  });
  page.on('pageerror', e => fail.push(String(e)));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === new URL(base).origin || !/^https?:$/.test(url.protocol) ? route.continue() : route.abort();
  });
  session = await page.context().newCDPSession(page);
  await session.send('Animation.enable');
  await session.send('Animation.setPlaybackRate', { playbackRate: 0 });
  const twilight = new Date('2026-12-15T18:00:00-05:00');
  await page.clock.install({ time: twilight });
  await page.clock.pauseAt(new Date(+twilight + 1000));
  await page.goto(base + path, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => {})));
  });
  elapsed = 0;
}
async function tick(ms) {
  const step = Math.round(elapsed + ms) - Math.round(elapsed);
  elapsed += ms;
  if (step > 0) await page.clock.runFor(step);
  // Playwright controls the JS clock. Align compositor transitions to it too.
  await page.evaluate(delta => {
    for (const a of document.getAnimations()) {
      if (a.playState !== 'running') continue;
      const time = (a.currentTime ?? 0) + delta;
      const end = a.effect.getComputedTiming().endTime;
      if (time >= end && a.playbackRate > 0) a.finish();
      else a.currentTime = time;
    }
  }, step);
}
async function capture() {
  // Keep the site's responsive layout. Push in on the actual lighthouse
  // type and the perforated invitation, with the rest at reading scale.
  const time = frameNumber / fps;
  let zoom = 1, x = 0, y = 0;
  if (time < 4.45 && !portrait) {
    zoom += .044 * ease(time / 3.3) * (1 - ease((time - 3.5) / .95)); x = .14; y = .5;
  } else if (!portrait && time >= 10 && time < 12.5) {
    zoom += 1.4 * ease((time - 10.94) / 1.1);
    x = 1; y = .187;
  } else if (!portrait && time >= 12.5 && time < 14.45) {
    zoom += .109 * ease((time - 12.5) / 1.4) * (1 - ease((time - 13.9) / .55)); x = .94; y = .35;
  }
  const top = await page.evaluate(() => scrollY);
  const w = width / zoom, h = height / zoom;
  const { data } = await session.send('Page.captureScreenshot', {
    format: 'jpeg', quality: proof ? 87 : 96, fromSurface: true,
    clip: { x: x * (width - w), y: top + y * (height - h), width: w, height: h, scale: zoom * scale }
  });
  if (!frames.input.write(Buffer.from(data, 'base64'))) await once(frames.input, 'drain');
}
async function take(until, speed = 1, animate = () => {}) {
  const start = frameNumber;
  const end = Math.round(until * fps);
  if (end < start) throw Error('Unordered edit at ' + until);
  while (frameNumber < end) {
    const progress = (frameNumber - start + 1) / (end - start);
    await animate(progress);
    await tick(1000 * speed / fps);
    await capture();
    frameNumber++;
    if (!(frameNumber % (2 * fps))) console.log('Rendered', frameNumber / fps, 'seconds');
  }
}
const topOf = selector => page.locator(selector).first().evaluate(el => el.getBoundingClientRect().top + scrollY);
const scroll = y => page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), y);
async function pan(y, until, speed = 1) {
  const start = await page.evaluate(() => scrollY);
  await take(until, speed, t => scroll(start + (y - start) * ease(t)));
}
async function tap(selector) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw Error('Missing ' + selector);
  const x = box.x + box.width * .55, y = box.y + box.height * .56;
  // Show a tap echo in the film. The input and ensuing response are native.
  await page.evaluate(({ x, y, selector }) => {
    const node = document.elementFromPoint(x, y);
    if (!node?.closest(selector)) throw Error('Obscured ' + selector + ' at ' + [x, y]);
    const halo = document.createElement('div');
    const s = halo.style;
    s.cssText = 'position:fixed;z-index:2147483647;inset:auto;width:48px;height:48px;border:2px solid #ffe2ac;background-color:#ffb26133;box-shadow:0 0 10px #0c254655;border-radius:50%;pointer-events:none';
    s.left = x - 24 + 'px'; s.top = y - 24 + 'px';
    (document.querySelector('dialog[open]') || document.body).append(halo);
    const ring = halo.animate([{ transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
    ring.onfinish = () => halo.remove();
  }, { x, y, selector });
  if (portrait) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function picture() {
  await open('/');
  await tick(980);
  await take(2.5, 1.5);
  await tap('.entry-enter');
  await take(4.5, 1.78);
  await take(7.5, 1.54);
  if (await page.locator('.entry-gate').count()) throw Error('Entry did not finish');
  await pan(await topOf('#work') - 18, 8.45);
  await take(10, 1.12);

  await open('/resume');
  await tick(80);
  await take(10.95, 1.55);
  await tap('[data-resume-toggle]');
  await take(12.5);
  await open('/#about');
  await tick(1150);
  const ticket = await topOf('.life-ticket');
  await scroll(ticket - height * .5);
  await tick(120);
  await pan(ticket - height * (portrait ? .45 : .51), 13.9);
  await tap('.life-ticket');
  // Retain the real tab and navigation so both the ticket and the globe
  // participate in the flight. The input and route are the ones visitors use.
  await page.waitForURL(base + '/life');
  // The new navigation resumes the clock. Pin it again so a slower encoder
  // cannot eat the first few seconds of the next scene.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 32)));
  await page.locator('.in-flight canvas').waitFor({state:'attached',timeout:4000});
  await page.locator('.map-ready').waitFor({state:'attached',timeout:4000});
  await page.evaluate(() => document.fonts.ready);
  await take(15.15, 1.04);
  if (!await page.locator('.in-flight.at-altitude').count()) throw Error('Orbit did not appear');
  await take(16.6, 1.04);
  if (await page.locator('[data-takeoff]').count()) throw Error('Flight did not arrive');
  if (portrait) await pan(await topOf('.atlas') - 76, 16.96);
  else await take(16.96);
  await tap('[data-choice="next"]');
  await take(18);
  await pan(await topOf('#lifts') - (portrait ? 76 : 106), 18.78, 1.22);
  await take(19);
  await tap('[data-press]');
  await take(19.95, 1.04);
  await tap('[data-lift="1"]');
  await take(20.4);
  await tap('[data-press]');
  await take(21.3);
  await tap('[data-lift="2"]');
  await take(21.75);
  await tap('[data-press]');
  await take(22.7);
  await pan(await topOf('#music') - (portrait ? 76 : 108), 23.45, 1.35);
  await take(23.55);
  await tap('[data-groove]');
  await take(24.8);
  await tap('[data-choice="karaoke"]');
  if (portrait) await pan(await topOf('[data-choice="karaoke"]') - height * .45, 25.2);
  await take(25.85);
  // The commercial track stays an opt-in link. Use the site's original
  // 16-second song and the local score for the sing-along shot.
  await tap('[data-flip-song]');
  await take(26.05);
  await tap('[data-groove]');
  await take(27);
  if (await page.locator('.lyric-sheet .sung').count() !== 1) throw Error('Karaoke did not start');

  // A film-only end title, using the same painting and type as the site.
  await page.evaluate(async () => {
    const title = document.createElement('div');
    title.id = 'end-title';
    title.innerHTML = `<style>
      #end-title { position:fixed;inset:0;z-index:99999;overflow:hidden;background:#071626;color:#fff4e3;display:grid;align-content:end;justify-items:start;padding:0 7vw 12vh; }
      #end-title img,#end-title i { position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:82% 50%; }
      #end-title i { background:linear-gradient(0deg,#071626 3%,#071626a1 38%,#07162600 72%); }
      #end-title strong { font:400 min(9vw,15vh)/1.12 var(--vn-display-face);letter-spacing:-.04em; margin-bottom:.24em; }
      #end-title em { font:400 1.04em/1 var(--vn-lettering);letter-spacing:0;color:var(--vn-mark); }
      #end-title span { font:400 min(2.3vw,4.6vh)/1.4 'Aspekta VN';letter-spacing:-.02em;color:#ffe0ae; }
      #end-title div { position:relative;display:grid;gap:1.9vh; }
      @media (orientation:portrait) {
        #end-title { padding-bottom:17vh; }
        #end-title img { object-position:78% center; }
        #end-title strong { font-size:12.8vw; }
        #end-title span { font-size:6vw; }
      }
    </style>
    <img src="portfolio/shore-dusk.avif" alt=""><i></i>
    <div><strong><em>Tejass</em> Kaushik</strong><span>tejasskaushik.com ↗</span></div>`;
    document.body.append(title);
    await title.querySelector('img').decode();
    await document.fonts.ready;
  });
  await take(30, 1, async t => page.evaluate(([t, enter, second]) => {
    const title = document.querySelector('#end-title');
    title.querySelector('img').style.transform = 'scale(' + (1.08 - .08 * t) + ')';
    title.querySelector('div').style.transform = 'translateY(' + (1 - enter) * 30 + 'px)';
    title.querySelector('div').style.opacity = enter;
    title.querySelector('span').style.clipPath = 'inset(0 ' + (100 - 100 * second) + '% 0 0)';
  }, [t, ease(t * 5), ease((t - .12) * 3.6)]));
}

try {
  await mkdir(dest, { recursive: true });
  await picture();
  frames.input.end();
  await frames.check();
  if (fail.length) throw new Error(fail.join('\n'));
  const score = await browser.newPage();
  const music = 'client/src/vn/life/score.ts';
  const { code } = await transformWithEsbuild(await readFile(music, 'utf8'), music, { format: 'iife', globalName: 'track' });
  await score.addScriptTag({ content: code });
  await writeFile(pcm, Buffer.from(await score.evaluate(renderScore), 'base64'));
  await ffmpeg('-i', raw, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm,
    '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=8,aresample=48000', '-c:a', 'aac', '-b:a', '192k',
    '-t', '30', '-movflags', '+faststart', file).check();
  // Sidecars keep tiny UI text legible without burning over the controls.
  const captions = join(dest, 'Portfolio-teaser.vtt');
  await copyFile('design/v-next/portfolio-teaser.en.vtt', captions);
  await ffmpeg('-i', captions, join(dest, 'Portfolio-teaser.srt')).check();
  console.log(file);
} finally {
  frames.input.end();
  await browser.close();
  await rm(scratch, { recursive: true, force: true });
}
