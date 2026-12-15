/** Browser-level checks of the painted shore and its progressively enhanced
 * interactions. QA_URL must be a local build, not a developer or public site. */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit, firefox } from 'playwright';

const base = process.env.QA_URL?.replace(/\/$/, '');
assert.ok(
  base && /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(base),
  'Set QA_URL to a local production preview'
);
const out = process.env.QA_OUTPUT || (await mkdtemp(join(tmpdir(), 'vn-shore-')));
await mkdir(out, { recursive: true });
const results = [];
const sizes = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const chrome = await chromium.launch({ channel: 'chrome', headless: true });
const capture = (p, name) => p.screenshot({ path: join(out, name + '.jpg'), quality: 91 });
const finished = async (p) => {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((img) => {
          const rect = img.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < innerHeight;
        })
        .map((img) => img.decode().catch(() => {}))
    );
  });
};
async function check(name, work, options = {}, browser = chrome) {
  const context = await browser.newContext({
    viewport: sizes.desktop,
    reducedMotion: 'no-preference',
    timezoneId: 'UTC',
    ...options,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(8000);
  // Keep intentional network failures and image cache assertions repeatable.
  await page.clock.setFixedTime(new Date('2026-12-15T17:00:00Z'));
  try {
    await work(page, context);
    assert.deepEqual(errors, [], name + ' page errors');
    results.push({ name, passed: true, browser: browser.version() });
    console.log('PASS ' + name);
  } catch (error) {
    results.push({ name, passed: false, error: String(error), errors });
    await capture(page, 'failure').catch(() => {});
    throw error;
  } finally {
    await context.close();
  }
}

// Sample real pixels instead of equating the existence of a canvas with motion.
function sample(plane) {
  const ctx = plane.getContext('2d');
  const data = ctx.getImageData(0, 0, plane.width, plane.height).data;
  let ink = 0,
    signature = 0,
    n = 0,
    weight = 0;
  for (let i = 0; i < data.length; i += 68) {
    signature = Math.imul(signature ^ ((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]), 16777619);
    if (data[i + 3]) {
      ink++;
      weight += data[i + 3];
    }
    n++;
  }
  return { ink, signature, density: ink / n, meanAlpha: ink ? weight / (ink * 255) : 0 };
}
async function settleField(p, selector) {
  await p.waitForFunction(
    (s) => {
      const c = document.querySelector(s);
      if (!c) return false;
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 68) if (data[i]) return false;
      return true;
    },
    selector,
    { polling: 200, timeout: 4000 }
  );
}
async function choose(p, sky) {
  const choice = p.locator('[data-sky="' + sky + '"]');
  await choice.click();
  await p.locator('[data-sky="' + sky + '"][aria-pressed="true"]').waitFor();
  await p.waitForFunction(() => document.querySelectorAll('.coast-art').length === 1);
  assert.equal(await p.locator('[data-sky][aria-pressed=true]').count(), 1);
  assert.ok(
    await p
      .locator('.coast-art')
      .evaluate((img, id) => img.naturalWidth > 1200 && img.currentSrc.endsWith('shore-' + id + '.avif'), sky)
  );
}

try {
  for (const blocked of [false, true]) {
    await check('Selectable greeting and upright headings with ' + (blocked ? 'fallback fonts' : 'local lettering'), async (p) => {
      if (blocked) await p.route('**/fonts/*.woff2', (route) => route.abort());
      await p.goto(base + '/#top');
      await finished(p);
      assert.equal(await p.getByRole('heading', { level: 1, name: 'Hey, I’m Tejass.', exact: true }).count(), 1);
      for (const width of [320, 390, 768, 801, 1440]) {
        await p.setViewportSize({ width, height: 844 });
        const result = await p.evaluate(async () => {
          await document.fonts.ready;
          const greeting = document.querySelector('.opening > .identity');
          const name = greeting.querySelector('em');
          const work = document.querySelector('#work-heading');
          const bounds = name.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(greeting);
          return {
            text: range.toString(),
            heading: getComputedStyle(greeting).fontFamily,
            name: getComputedStyle(name).fontFamily,
            styles: [greeting, name, work].map((el) => getComputedStyle(el).fontStyle),
            loaded: [
              document.fonts.check('400 50px "Tejass Postmark"', 'Tejass.'),
              document.fonts.check('400 50px "Goudy Bookletter 1911"', 'Hey'),
            ],
            fits: bounds.right <= innerWidth - 5 && bounds.bottom < document.querySelector('.intro-copy').getBoundingClientRect().top + 1
              && document.documentElement.scrollWidth <= innerWidth + 1,
          };
        });
        assert.equal(result.text, 'Hey, I’m Tejass.');
        assert.match(result.heading, /Goudy Bookletter 1911/);
        assert.match(result.name, /Tejass Postmark/);
        assert.deepEqual(result.styles, ['normal', 'normal', 'normal']);
        assert.deepEqual(result.loaded, [!blocked, !blocked]);
        assert.ok(result.fits, 'Greeting overflows at ' + width + 'px');
      }
    }, { reducedMotion: 'reduce' });
  }

  await check('ASCII ink, displacement, restoration, sky persistence and a single entrance', async (p) => {
    await p.goto(base + '/?intro=replay');
    await finished(p);
    const field = p.locator('.letters');
    const ascii = p.getByRole('button', { name: 'ASCII art', exact: true });
    assert.equal((await field.evaluate(sample)).ink, 0);
    await p.mouse.move(1050, 390);
    await p.waitForTimeout(130);
    const a = await field.evaluate(sample);
    assert.ok(a.ink > 500 && a.density < 0.2, 'Hover leaves a bounded wake in an otherwise clear image');
    assert.ok(a.density > 0.018 && a.density < 0.04 && a.meanAlpha > 0.085 && a.meanAlpha < 0.24,
      'A visible, feathered wake leaves the surrounding artwork clear: ' + JSON.stringify(a));
    await capture(p, 'cursor');
    await p.waitForTimeout(220);
    const b = await field.evaluate(sample);
    assert.ok(b.ink > 200 && b.signature !== a.signature, 'Letters keep moving after the cursor stops');
    await settleField(p, '.letters');
    await ascii.focus();
    await p.keyboard.press('Space');
    await p.waitForTimeout(650);
    assert.equal(await ascii.getAttribute('aria-pressed'), 'true');
    const proof = await field.evaluate(sample);
    assert.ok(proof.density > 0.98);
    await capture(p, 'ascii');
    await p.mouse.move(1140, 360);
    await p.waitForTimeout(130);
    assert.notEqual((await field.evaluate(sample)).signature, proof.signature);
    await p.waitForTimeout(1400);
    assert.equal(
      (await field.evaluate(sample)).signature,
      proof.signature,
      'The exact underlying proof is restored'
    );
    await ascii.click();
    await p.locator('.scene-toggle').click();
    await p.mouse.move(930, 316);
    await p.waitForTimeout(130);
    assert.equal((await field.evaluate(sample)).ink, 0, 'Explicit pause disables trails');
    await p.locator('.scene-toggle').click();
    await choose(p, 'dawn');
    await capture(p, 'dawn');
    await choose(p, 'night');
    await capture(p, 'night');
    await p.getByRole('button', { name: 'Run portfolio' }).click();
    await p.waitForFunction(() =>
      document
        .querySelector('.letters')
        .getAnimations()
        .some((a) => a.effect.getKeyframes().some((k) => k.clipPath?.includes('circle')))
    );
    const peak = await p.locator('.letters').evaluate((c) =>
      Math.max(...c.getAnimations()[0].effect.getKeyframes().map((k) => Number(k.opacity)))
    );
    assert.ok(peak >= 0.30 && peak <= 0.40, 'The wave is distinct while the underlying artwork stays in view');
    await p.locator('.identity-typing').waitFor();
    await p.locator('.entry-gate').waitFor({ state: 'detached' });
    const layout = await p.evaluate(() =>
      ['.identity', '.intro-copy', '.intro-copy p:first-child'].map((sel) => {
        const [a, b] = [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect());
        return Math.max(...['x', 'y', 'width', 'height'].map((key) => Math.abs(a[key] - b[key])));
      })
    );
    assert.ok(
      layout.every((n) => n < 1),
      'The heading and the first paragraph must not move or wrap while typing'
    );
    await capture(p, 'resolving');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.entry-text-clone').count(), 0);
    assert.equal(await p.locator('.shoreline .scenery').count(), 1);
    assert.equal(await p.locator('[data-sky=night]').getAttribute('aria-pressed'), 'true');
    assert.equal(new URL(p.url()).searchParams.has('intro'), false, 'A replay link is consumed once');
    await p.reload();
    await p.locator('[data-sky=night][aria-pressed=true]').waitFor();
    assert.equal(await p.locator('.entry-gate').count(), 0);
  });

  await check('Rapid choices and an out-of-order image', async (p) => {
    let releaseDawn;
    const holdDawn = new Promise((resolve) => {
      releaseDawn = resolve;
    });
    await p.route('**/shore-dawn.avif', async (route) => {
      await holdDawn;
      await route.continue();
    });
    await p.goto(base + '/#top');
    const dawn = p.waitForRequest('**/shore-dawn.avif');
    await p.locator('[data-sky=dawn]').click();
    await dawn;
    await choose(p, 'night');
    const late = p.waitForResponse('**/shore-dawn.avif');
    releaseDawn();
    await (await late).finished();
    await p.waitForTimeout(300);
    assert.match(await p.locator('.coast-art').getAttribute('src'), /night/);
  });

  await check('A failed sky holds the last good painting and can be retried', async (p) => {
    await p.goto(base + '/#top');
    await choose(p, 'night');
    await p.route('**/shore-dawn.avif', (route) => route.abort(), { times: 1 });
    await p.locator('[data-sky=dawn]').click();
    await p.locator('.sky-status:not(:empty)').waitFor();
    assert.equal(await p.locator('.scenery[aria-busy=true]').count(), 0);
    assert.equal(await p.locator('[data-sky=night]').getAttribute('aria-pressed'), 'true');
    await choose(p, 'dawn');
    assert.equal(await p.locator('.sky-status').innerText(), '');
    for (const id of ['night', 'dawn', 'dusk', 'night', 'dawn']) await p.locator('[data-sky=' + id + ']').click();
    await p.locator('[data-sky=dawn][aria-pressed=true]').waitFor();
    await p.waitForFunction(() => document.querySelectorAll('.coast-art').length === 1);
    assert.match(await p.locator('.coast-art').getAttribute('src'), /dawn/);
  });

  await check(
    'Touch tap, explicit pause and runtime reduced motion',
    async (p) => {
      await p.goto(base + '/?intro=replay');
      await finished(p);
      await capture(p, 'mobile-entry');
      const field = p.locator('.letters');
      assert.equal(await p.locator('body').getAttribute('data-coast-state'), 'paused');
      assert.equal(await p.locator('.entry-run-hint').isVisible(), false);
      assert.equal(await p.locator('.entry-touch-hint').isVisible(), true);
      await p.touchscreen.tap(246, 168);
      await p.waitForTimeout(135);
      assert.ok((await field.evaluate(sample)).ink > 20);
      await capture(p, 'mobile-tap');
      await settleField(p, '.letters');
      await p.locator('.scene-toggle').tap();
      await p.locator('.scene-toggle').tap();
      await p.touchscreen.tap(244, 154);
      await p.waitForTimeout(140);
      assert.equal((await field.evaluate(sample)).ink, 0);
      await p.locator('.entry-skip').tap();
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await choose(p, 'night');
      await p.locator('.letter-toggle').tap();
      assert.ok((await field.evaluate(sample)).density > 0.98);
      await p.waitForTimeout(150);
      assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
      await capture(p, 'mobile-still');
      await p.locator('.site-nav a[href="#work"]').tap();
      assert.ok(await p.locator('#current-work').evaluate((el) => el.getBoundingClientRect().top < innerHeight));
      assert.equal(await p.locator('.coast-film').count(), 0);
    },
    { viewport: sizes.mobile, hasTouch: true, isMobile: true }
  );

  await check('Missing art and 2D canvas leave native navigation usable', async (p) => {
    await p.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await p.route('**/shore-dusk.avif', (route) => route.abort());
    await p.goto(base + '/?intro=replay');
    await p.locator('.scenery.art-failed').waitFor();
    assert.equal(await p.locator('.letter-toggle').isVisible(), false);
    assert.match(await p.locator('.coast-art').getAttribute('src'), /coast-scene\.svg/);
    await choose(p, 'dawn');
    assert.equal(await p.locator('.scenery.art-failed').count(), 0);
    await p.locator('.entry-skip').click();
    await p.locator('.site-nav [href="#contact"]').click();
    assert.equal(await p.locator('.contact-email').getAttribute('href'), 'mailto:tejas.kaushik@outlook.com');
  });

  await check('Portrait, stamp interaction, keyboard and undisturbed reading', async (p) => {
    await p.goto(base + '/#work');
    const elda = p.locator('#current-work');
    await p.waitForFunction(
      () => !document.querySelector('#current-work').classList.contains('work-reveal-pending')
    );
    const field = elda.locator('canvas');
    await elda.hover();
    await field.waitFor();
    await p.waitForTimeout(100);
    assert.ok((await field.evaluate(sample)).ink > 40);
    await capture(p, 'stamp-wake');
    await settleField(p, '#current-work canvas');
    await elda.locator('a').focus();
    await p.waitForTimeout(175);
    assert.ok((await field.evaluate(sample)).ink > 40);
    await p.locator('.portrait-image').scrollIntoViewIfNeeded();
    await finished(p);
    await p.locator('.portrait-image').hover();
    await p.waitForTimeout(140);
    assert.ok((await p.locator('.portrait-image canvas').evaluate(sample)).ink > 90);
    await capture(p, 'portrait-wake');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await settleField(p, '.portrait-image canvas');
    await p.locator('.portrait-image').hover({ position: { x: 20, y: 15 } });
    assert.equal((await p.locator('.portrait-image canvas').evaluate(sample)).ink, 0);
    await p.locator('#creator-stats summary').click();
    assert.match(await p.locator('#creator-stats').innerText(), /Instagram includes ads/);
  });

  await check('Returning from a direct résumé link skips the opening', async (p) => {
    await p.goto(base + '/resume');
    await p.locator('.toolbar a.home').click();
    await p.waitForURL(base + '/');
    await p.locator('[data-replay-entry]').waitFor({ state: 'visible' });
    assert.equal(await p.locator('.entry-gate').count(), 0);
  });

  await check('Both clipboard outcomes, with a simulated clipboard', async (p) => {
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value) => {
            if (window.denyWrite) throw new DOMException('denied', 'NotAllowedError');
            window.clip = value;
          },
        },
      });
    });
    await p.goto(base + '/#contact');
    const copy = p.getByRole('button', { name: 'Copy email address' });
    await copy.click();
    await p.locator('.copy-status').filter({ hasText: 'Copied' }).waitFor();
    assert.equal(await p.evaluate(() => window.clip), 'tejas.kaushik@outlook.com');
    await p.evaluate(() => {
      window.denyWrite = true;
    });
    await copy.click();
    await p.locator('.copy-status').filter({ hasText: 'Select the address to copy it.' }).waitFor();
    assert.equal(await p.locator('.contact-email').getAttribute('href'), 'mailto:tejas.kaushik@outlook.com');
  });

  for (const [name, viewport] of Object.entries(sizes)) {
    await check(
      name + ' six linked plates and native case transitions',
      async (p) => {
        await p.addInitScript(() => {
          window.addEventListener('pagereveal', (event) => {
            if (event.viewTransition)
              event.viewTransition.ready.then(() => {
                window.sawTransition = true;
              });
          });
        });
        await p.goto(base + '/#work');
        const cases = ['elda', 'anticipy', 'stellar-learning', 'global-health-research', 'docubridge', 'soma-ai'];
        for (const [i, slug] of cases.entries()) {
          const row = p.locator('.project-row').nth(i);
          await row.scrollIntoViewIfNeeded();
          await p.waitForFunction(
            (id) => !document.querySelectorAll('.project-row')[id].classList.contains('work-reveal-pending'),
            i
          );
          const link = row.locator('.project-open');
          await row.locator('img').evaluate((img) => img.decode());
          const src = await row.locator('img').getAttribute('src');
          assert.ok(src.endsWith('-mini.avif'));
          assert.equal(await link.getAttribute('href'), '/case-studies/' + slug);
          await link.click();
          await p.waitForURL(base + '/case-studies/' + slug);
          await finished(p);
          assert.equal(await p.locator('.case-cover img').getAttribute('src'), src.replace('-mini.', '-plate.'));
          assert.equal(await p.locator('.case-cover .postmark').count(), 1);
          if (await p.evaluate(() => 'onpagereveal' in window && 'startViewTransition' in document)) {
            await p.waitForFunction(() => window.sawTransition);
          }
          assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          await p.waitForTimeout(630);
          if (!i) await capture(p, name + '-case');
          await p.locator('.case-header > a').click();
          await p.waitForURL(base + '/#work');
          assert.equal(await p.locator('.entry-gate').count(), 0);
        }
      },
      { viewport, isMobile: name === 'mobile', hasTouch: name === 'mobile' }
    );
  }
  for (const [name, engine] of [
    ['WebKit', webkit],
    ['Firefox', firefox],
  ]) {
    const browser = await engine.launch({ headless: true });
    try {
      await check(
        name + ' narrow intro keeps paragraph breaks during typing',
        async (p) => {
          await p.goto(base + '/?intro=replay');
          await finished(p);
          await p.locator('dialog.entry-gate[open]').waitFor();
          await p.keyboard.press('Enter');
          await p.locator('.intro-typing').waitFor({ state: 'attached' });
          const blocks = await p.locator('.intro-copy').evaluateAll((copies) =>
            copies.map((copy) => [...copy.querySelectorAll('p')].map((paragraph) => ({
              text: paragraph.textContent,
              height: Math.round(paragraph.getBoundingClientRect().height),
            })))
          );
          assert.equal(blocks.length, 2);
          assert.ok(blocks[0].length > 0);
          assert.deepEqual(blocks[0], blocks[1]);
        },
        { viewport: { width: 320, height: 844 } },
        browser
      );
      await check(
        name + ' sky selection, static proof, navigation and résumé',
        async (p) => {
          await p.goto(base + '/#top');
          await choose(p, 'night');
          await p.locator('.letter-toggle').click();
          assert.ok((await p.locator('.letters').evaluate(sample)).density > 0.98);
          await p.locator('.site-nav [href="/resume"]').click();
          await p.waitForURL(base + '/resume');
          await finished(p);
          await capture(p, name.toLowerCase() + '-resume');
          assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          assert.equal(await p.locator('[href="/Tejass-Kaushik-Resume.pdf"]').count(), 1);
          await p.locator('.toolbar a.home').click();
          await p.waitForURL(base + '/');
          await p.locator('[data-sky=night][aria-pressed=true]').waitFor();
        },
        { viewport: sizes.mobile, reducedMotion: 'reduce' },
        browser
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  await chrome.close();
  await writeFile(join(out, 'results.json'), JSON.stringify({ base, results }, null, 2) + '\n');
}
