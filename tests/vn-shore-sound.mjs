import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const origin = process.env.QA_URL?.replace(/\/$/, '');
assert.match(origin || '', /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
try {
  const p = await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(8500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => {
    const log = window.audit = { devices: 0, notes: 0, waves: 0, closed: 0, pans: 0 };
    window.AudioContext = class extends AudioContext {
      constructor() { super(); log.devices++; }
      createOscillator() { log.notes++; return super.createOscillator(); }
      createStereoPanner() { log.pans++; return super.createStereoPanner(); }
      createBufferSource() {
        const node = super.createBufferSource(), start = node.start.bind(node);
        node.start = (...args) => {
          if (node.buffer?.duration > 3) log.waves++;
          return start(...args);
        };
        return node;
      }
      close() { log.closed++; return super.close(); }
    };
  });
  const audit = () => p.evaluate(() => window.audit);
  const gate = p.locator('.entry-gate');
  const replay = () => p.goto(origin + '/?intro=replay');
  await replay();
  await gate.waitFor();
  await p.mouse.wheel(0, 800);
  await p.waitForTimeout(180);
  assert.equal((await audit()).devices, 0);
  assert.ok(await p.locator('[data-entry-sound]').isChecked());
  assert.equal(await p.evaluate(() => scrollY), 0);
  await p.keyboard.press('Enter');
  await gate.waitFor({state:'detached'});
  await p.waitForFunction(() => window.audit.waves === 2);
  assert.equal((await audit()).devices, 1);
  assert.equal(await p.locator('.letter-toggle').getAttribute('aria-pressed'),'false');
  const before = await audit();
  assert.ok(before.notes >= 6 && before.pans >= 4);
  await p.mouse.move(1100,399);
  await p.waitForFunction(n => window.audit.pans > n, before.pans);
  await p.waitForTimeout(1200);
  const now = await audit();
  await p.locator('[data-sky=dawn]').click();
  await p.waitForFunction(n => window.audit.pans >= n + 2, now.pans);
  await p.locator('[data-sound-toggle]').click();
  const muted = await audit();
  assert.equal(muted.closed,1);
  await p.mouse.move(1140,343);
  await p.locator('[data-sky=night]').click();
  assert.deepEqual(await audit(),muted);
  await replay();
  await gate.waitFor();
  assert.equal(await p.locator('[data-entry-sound]').isChecked(),false);
  await p.locator('.entry-skip').click();
  assert.equal((await audit()).devices,0);
  await p.locator('[data-sound-toggle]').click();
  await p.waitForFunction(() => window.audit.waves === 2);
  await replay();
  await p.locator('.entry-skip').click();
  await p.waitForFunction(() => window.audit.waves === 2);
  assert.equal((await audit()).devices,1);
  assert.deepEqual(errors,[]);
  console.log('PASS Return, Skip, single output, stereo arrival, water without ASCII, light, tab mute', muted);
} finally {
  await browser.close();
}
