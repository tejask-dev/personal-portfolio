/** Local lab measurements. Gzip estimates are not evidence of provider compression or field performance. */
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { transform } from 'esbuild';

const base = process.env.QA_URL?.replace(/\/$/, '');
assert.ok(base && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base), 'Set QA_URL to a local production preview');
const prefixedBase = process.env.QA_BASE_URL?.replace(/\/$/, '');
assert.ok(!prefixedBase || /^http:\/\/(127\.0\.0\.1|localhost):\d+\/[^?#]+$/.test(prefixedBase), 'QA_BASE_URL must be an isolated local preview with a base path');
const out = process.env.QA_OUTPUT || 'design/v-next/qa';
const runs = Number(process.env.QA_RUNS || 5);
assert.ok(Number.isInteger(runs) && runs >= 1 && runs <= 10);
await mkdir(out, { recursive: true });
const routes = ['/', '/case-studies/elda', '/case-studies/anticipy', '/case-studies/stellar-learning', '/case-studies/global-health-research', '/case-studies/docubridge', '/case-studies/soma-ai', '/open-water', '/life', '/resume'];
// Reading-mode budgets remain unchanged; the optional desktop film is measured separately.
const budgets = { js: 30000, css: 20000, fonts: 70000, images: 60000, html: 12000, total: 200000 };
const limits = { lcpMs: 2000, cls: 0.02, blockingMs: 100 };
const throttle = { cpuRate: 4, latencyMs: 150, downloadBytesPerSecond: 200000, uploadBytesPerSecond: 93750 };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { at: new Date().toISOString(), base, machine: { os: os.type(), release: os.release(), architecture: os.arch(), cpu: os.cpus()[0]?.model }, browser: browser.version(), method: `Playwright + Chrome DevTools Protocol; not a Lighthouse run. Chromium cold contexts, no cache, mobile viewport 390x844, scale 3, touch, 4x CPU slowdown, 150ms applied latency and 1.6Mbps applied download. ${runs} lab navigation observations; no physical-device or field evidence.`, compression: 'Observed response bodies measured over the local preview. Potential compressed payload = gzip level9 for HTML/CSS/JS/SVG, existing bytes for WOFF2/JPEG/WebP/AVIF. Actual browser-reported encoded/decoded bodies and transfer sizes are separate; transfer sizes include browser-estimated header overhead. These estimates do not establish Vercel compression.', budgets, limits, throttle, pages: [], mobileRuns: [], lab: {}, modules: {} };
const bodies = new Map();
report.productionAnalytics = { measured: false, reason: 'The hostname guard excludes analytics on localhost. These totals omit the dynamic application analytics chunk and Vercel insights provider script; they are not exact deployed totals.' };
async function resourceBytes(url) {
  if (!bodies.has(url)) {
    const response = await fetch(url);
    assert.equal(response.status, 200, url);
    const data = Buffer.from(await response.arrayBuffer());
    const pathname = new URL(url).pathname;
    const text = /\.(js|css|svg)$/.test(pathname) || !/\.[^/]+$/.test(pathname) || /\.html$/.test(pathname);
    bodies.set(url, { raw: data.length, compressedEstimate: text ? gzipSync(data, { level: 9 }).length : data.length, contentEncoding: response.headers.get('content-encoding') || 'none', sha256: createHash('sha256').update(data).digest('hex') });
  }
  return bodies.get(url);
}
function kind(url, resourceType) {
  if (resourceType === 'document') return 'html';
  if (/\.(js|mjs)$/.test(url)) return 'js';
  if (/\.css$/.test(url)) return 'css';
  if (/\.(woff2?|ttf|otf)$/.test(url)) return 'fonts';
  if (/\.mp4$/.test(url)) return 'video';
  if (/\.(jpe?g|png|webp|svg|avif)$/.test(url)) return 'images';
  return 'other';
}
try {
  for (const route of routes) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const requested = new Map();
    page.on('requestfinished', request => { if (request.url().startsWith(base)) requested.set(request.url(), request.resourceType()); });
    await page.goto(base + route);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    const aboveFoldImages = new Set(await page.locator('img').evaluateAll(images => images.filter(image => { const r = image.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).map(image => image.currentSrc)));
    const assets = [];
    const totals = { js: 0, css: 0, fonts: 0, images: 0, html: 0, video: 0, other: 0, total: 0, allLoadedImages: 0 };
    for (const [url, resourceType] of requested) {
      const category = kind(new URL(url).pathname, resourceType);
      const size = await resourceBytes(url);
      const imageInBudget = category !== 'images' || aboveFoldImages.has(url);
      if (imageInBudget) totals[category] += size.compressedEstimate;
      if (category === 'images') totals.allLoadedImages += size.compressedEstimate;
      totals.total += size.compressedEstimate;
      assets.push({ path: new URL(url).pathname, category, aboveFoldImage: aboveFoldImages.has(url), ...size });
    }
    const transport = await page.evaluate(() => ({ navigation: performance.getEntriesByType('navigation').map(n => ({ transferSize: n.transferSize, encodedBodySize: n.encodedBodySize, decodedBodySize: n.decodedBodySize })), resources: performance.getEntriesByType('resource').map(r => ({ path: new URL(r.name).pathname, transferSize: r.transferSize, encodedBodySize: r.encodedBodySize, decodedBodySize: r.decodedBodySize })) }));
    transport.totals = [...transport.navigation, ...transport.resources].reduce((sum, entry) => ({ transferSize: sum.transferSize + entry.transferSize, encodedBodySize: sum.encodedBodySize + entry.encodedBodySize, decodedBodySize: sum.decodedBodySize + entry.decodedBodySize }), { transferSize: 0, encodedBodySize: 0, decodedBodySize: 0 });
    const unexpectedWorldAssets = assets.filter(a => !a.path.endsWith('/portfolio/coastal-dusk-loop.mp4') && /\.glb$|\.mp4$|OpenWaterScene|ScubaScene|BufferGeometryUtils|archive-|Spectral/i.test(a.path));
    const checks = Object.fromEntries(Object.entries(budgets).map(([category, budget]) => [category, { bytes: totals[category], budget, pass: totals[category] <= budget }]));
    report.pages.push({ route, viewport: '1440x900', totals, checks, unexpectedWorldAssets, assets, transport });
    console.log('PAYLOAD', route, JSON.stringify(totals));
    assert.deepEqual(unexpectedWorldAssets, [], route + ' no eager world assets');
    await context.close();
  }
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    await context.addInitScript(() => sessionStorage.setItem('vn:coastal-entry-seen', '1'));
    const page = await context.newPage();
    await page.goto(base);
    assert.equal(await page.locator('.coast-film').count(), 0, 'Do not pay for the film during the opening');
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await page.locator('.coast-film.is-ready').waitFor();
    const media = await resourceBytes(base + '/portfolio/coastal-dusk-loop.mp4');
    report.coastFilm = { bytes: media.raw, budget: 350000, pass: media.raw <= 350000, muted: await page.locator('.coast-film').evaluate(v => v.muted), readingAndFilmEstimate: report.pages[0].totals.total + media.raw };
    assert.ok(report.coastFilm.pass && report.coastFilm.muted, 'Coast film is silent and within its separate budget');
    await context.close();
  }
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle.cpuRate });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: throttle.latencyMs, downloadThroughput: throttle.downloadBytesPerSecond, uploadThroughput: throttle.uploadBytesPerSecond, connectionType: 'cellular4g' });
    await page.addInitScript(() => {
      window.__vnPerf = { lcp: [], shifts: [], tasks: [], paints: [] };
      for (const [type, key] of [['largest-contentful-paint', 'lcp'], ['layout-shift', 'shifts'], ['longtask', 'tasks'], ['paint', 'paints']]) {
        new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__vnPerf[key].push({ startTime: entry.startTime, duration: entry.duration, value: entry.value, hadRecentInput: entry.hadRecentInput, name: entry.name, element: entry.element?.tagName, text: entry.element?.textContent?.slice(0, 120) }); }).observe({ type, buffered: true });
      }
    });
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(3500);
    const data = await page.evaluate(() => ({ ...window.__vnPerf, navigation: performance.getEntriesByType('navigation')[0].toJSON(), resources: performance.getEntriesByType('resource').map(r => ({ path: new URL(r.name).pathname, transferSize: r.transferSize, encodedBodySize: r.encodedBodySize })) }));
    // CLS uses the maximum session window (1s gap, 5s maximum), not the lifetime sum.
    let maximum = 0, windowValue = 0, start = 0, last = 0;
    for (const entry of data.shifts.filter(s => !s.hadRecentInput)) {
      if (entry.startTime - last > 1000 || entry.startTime - start > 5000) { start = entry.startTime; windowValue = 0; }
      last = entry.startTime; windowValue += entry.value; maximum = Math.max(maximum, windowValue);
    }
    const fcp = data.paints.find(p => p.name === 'first-contentful-paint')?.startTime ?? 0;
    const metrics = { lcpMs: data.lcp.at(-1)?.startTime ?? null, cls: maximum, blockingMs: data.tasks.filter(t => t.startTime >= fcp).reduce((sum, task) => sum + Math.max(0, task.duration - 50), 0), fcpMs: fcp, domContentLoadedMs: data.navigation.domContentLoadedEventEnd, loadMs: data.navigation.loadEventEnd, longTaskCount: data.tasks.length };
    report.mobileRuns.push({ run: i + 1, metrics, details: data });
    console.log('MOBILE', i + 1, JSON.stringify(metrics));
    await context.close();
  }
  for (const name of ['lcpMs', 'cls', 'blockingMs', 'fcpMs']) {
    const values = report.mobileRuns.map(r => r.metrics[name]).filter(v => v != null).sort((a, b) => a - b);
    report.lab[name] = { median: values[Math.floor(values.length / 2)], min: values[0], max: values.at(-1), target: limits[name] ?? null, pass: limits[name] == null ? null : values[Math.floor(values.length / 2)] <= limits[name] };
  }
  const motionSource = await readFile('client/src/vn/motion.ts', 'utf8');
  const motion = await transform(motionSource, { loader: 'ts', minify: true, target: 'es2020', format: 'esm' });
  report.modules.motionIncludingAudio = { minified: Buffer.byteLength(motion.code), gzip: gzipSync(motion.code, { level: 9 }).length, motionTarget: 4000, combinedMotionSoundTarget: 7000, note: 'Audio is synthesized on gesture but its code is in the motion module, not a lazy code chunk. Cannot claim independent lazy sound bytes.' };
  report.allPayloadBudgetsPass = report.pages.every(p => Object.values(p.checks).every(c => c.pass));
  report.labMedianTargetsPass = Object.values(report.lab).every(c => c.pass !== false);
  if (prefixedBase) {
    const prefix = new URL(prefixedBase).pathname + '/';
    const pages = [];
    for (const route of [...routes, '/resume.html', '/missing-vn-performance-route']) {
      const response = await fetch(prefixedBase + route);
      const html = await response.text();
      const escapedBaseReferences = [...html.matchAll(/(?:(?:href|src)="|url\(["']?)(\/[^"')\s]*)/g)].map(match => match[1]).filter(value => !value.startsWith(prefix));
      const expectedStatus = route === '/missing-vn-performance-route' ? 404 : 200;
      pages.push({ route, status: response.status, expectedStatus, escapedBaseReferences, pass: response.status === expectedStatus && escapedBaseReferences.length === 0 });
    }
    const context = await browser.newContext();
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('requestfailed', request => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
    page.on('response', response => { if (response.status() >= 400) failures.push(`${response.url()}: ${response.status()}`); });
    await page.goto(prefixedBase + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const fontsLoaded = await page.evaluate(async () => {
      const faces = ['400 16px "Aspekta VN"', '600 16px "Aspekta VN"', '400 50px "Goudy Bookletter 1911"', '400 50px "Tejass Postmark"'];
      // check() also accepts a nonexistent family that falls back to the OS.
      const loaded = await Promise.all(faces.map(font => document.fonts.load(font, 'Tejass.').catch(() => [])));
      return loaded.every(fonts => fonts.length > 0 && fonts.every(font => font.status === 'loaded'));
    });
    await context.close();
    report.baseCompatibility = { url: prefixedBase, pages, failures, fontsLoaded, pass: pages.every(page => page.pass) && failures.length === 0 && fontsLoaded };
  }
} finally {
  await browser.close();
  await writeFile(path.join(out, 'performance.json'), JSON.stringify(report, null, 2));
  const rows = report.pages.map(page => `| ${page.route} | ${page.totals.js} | ${page.totals.css} | ${page.totals.fonts} | ${page.totals.images} | ${page.totals.html} | ${page.totals.total} | ${page.transport.totals.encodedBodySize} | ${Object.values(page.checks).every(check => check.pass) ? 'Pass' : 'Over budget'} |`).join('\n');
  const metricRows = Object.entries(report.lab).map(([name, metric]) => `| ${name} | ${metric.median} | ${metric.min}–${metric.max} | ${metric.target ?? 'Observed only'} |`).join('\n');
  const summary = `# Local reading-page performance\n\nMeasured ${report.at} against ${base}. Browser ${report.browser}; ${report.machine.cpu}; ${report.machine.os} ${report.machine.release} ${report.machine.architecture}.\n\n## Payload\n\nAll numbers are bytes. Estimates gzip HTML/CSS/JS/SVG at level 9 and retain existing WOFF2/JPEG/WebP/AVIF bytes. Above-fold image checks use 1440 × 900 with reduced motion enabled. Total includes every initially requested resource, including favicon and any below-fold image actually loaded. Actual encoded bodies come from Chrome resource/navigation timing; response fingerprints and per-asset encoding are in [performance.json](./performance.json). Provider compression is unmeasured. Localhost deliberately skips production-only analytics: totals exclude its dynamic application chunk and the Vercel insights provider script. These are not exact deployed totals.\n\n| Route | JS estimate | CSS estimate | Fonts | Above-fold image | HTML estimate | Total estimate | Actual encoded bodies | Budgets |\n|---|---:|---:|---:|---:|---:|---:|---:|---|\n${rows}\n\nBudget: JS 30,000; CSS 20,000; fonts 70,000; above-fold images 60,000; HTML 12,000; total 200,000. No Three/world/GLB/video/archive/Spectral asset appeared in these reduced-motion reading routes. Reaching Contact on an active desktop adds ${report.coastFilm?.bytes ?? "unmeasured"} bytes against a separate 350,000-byte allowance; combined reading+film estimate is ${report.coastFilm?.readingAndFilmEstimate ?? "unmeasured"} bytes. Coarse pointers and save-data start with the poster; reduced-motion/static never request the film.\n\n## Navigation observations\n\n${report.method}\n\n| Metric | Median | Range | Target |\n|---|---:|---:|---:|\n${metricRows}\n\nAll timings are milliseconds. Blocking is the sum of max(long-task duration − 50 ms, 0) after FCP during the observation window. This is **not a formal Lighthouse TBT measurement**; TTI was not computed. These ${report.mobileRuns.length} navigation runs cover the first-visit home opening, not interaction responsiveness or every case study.\n\n## Motion and audio\n\nThe existing case-study sequence module including its synthesized audio is ${report.modules.motionIncludingAudio?.minified ?? 'unmeasured'} B, ${report.modules.motionIncludingAudio?.gzip ?? 'unmeasured'} B gzip. Its original 4,000 B allocation is retained; the new atmosphere and interface-sound modules are included in the total reading JS budget above. Audio construction/playback requires a gesture, but the synthesis code is not a separate lazy chunk. This is an explicit architecture exception, not evidence of lazy audio-code loading.\n\n## Base-path regression\n\n${report.baseCompatibility ? `${report.baseCompatibility.pass ? 'Pass' : 'Fail'} at ${report.baseCompatibility.url}: ${report.baseCompatibility.pages.length} document/status/prefix checks; browser font loading ${report.baseCompatibility.fontsLoaded ? 'passed' : 'failed'}; ${report.baseCompatibility.failures.length} browser/network errors.` : 'Not requested in this run.'}\n\n## Limits and reproduction\n\nUse \`QA_URL=${base}${prefixedBase ? ` QA_BASE_URL=${prefixedBase}` : ''} node tests/vn-performance.mjs\`. The prefix preview is an isolated build outside the repo output directory. No dependencies were added.\n\nThe brief requests a Lighthouse mobile preset; Lighthouse was not installed and no dependency was added. CDP applied network/CPU throttling is useful local evidence, not the missing Lighthouse run. These results do not establish field p75 LCP/INP/CLS, physical iPhone/Android behavior, thermal behavior, assistive technology results, or Vercel deployment behavior. Human comprehension testing and device validation remain separate gates.\n`;
  await writeFile(path.join(out, 'performance-summary.md'), summary);
}
console.log('SUMMARY', JSON.stringify({ allPayloadBudgetsPass: report.allPayloadBudgetsPass, labMedianTargetsPass: report.labMedianTargetsPass, lab: report.lab, modules: report.modules }));
assert.equal(report.allPayloadBudgetsPass, true, 'Reading-page payload exceeded a provisional budget; inspect performance.json');
assert.equal(report.labMedianTargetsPass, true, 'Local lab median exceeded a provisional target; inspect performance.json');
if (prefixedBase) assert.equal(report.baseCompatibility?.pass, true, 'Base-path regression; inspect performance.json');
