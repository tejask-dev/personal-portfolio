// Controller regressions (brief §10, 1–10) and §14 sampled geometry for client/src/vn/motion.ts.
// Runs against a hand-rolled DOM/clock/AudioContext: it proves the controller's logic, not
// real-browser rendering, audibility or latency. One Playwright smoke runs only with QA_URL.
//   node --experimental-strip-types --test tests/vn-motion.mjs
import assert from 'node:assert/strict';
import { test, beforeEach, afterEach, mock } from 'node:test';
import { initMotion, destroyMotion } from '../client/src/vn/motion.ts';

const VIEW = 800;
const TRACK = 400;
const DOT = 8;

class Target {
  listeners = [];
  addEventListener(type, fn, opts) {
    const entry = { type, fn };
    this.listeners.push(entry);
    opts?.signal?.addEventListener('abort', () => { this.listeners = this.listeners.filter(l => l !== entry); });
  }
  emit(type, event = {}) { for (const l of [...this.listeners]) if (l.type === type) l.fn({ type, ...event }); }
}

const camel = name => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
function matches(el, compound) {
  const [, tag, rest] = /^([a-z0-9]*)(.*)$/.exec(compound);
  if (tag && el.tag !== tag) return false;
  for (const [, cls, attr, value] of rest.matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    if (cls && !el.className.split(' ').includes(cls)) return false;
    if (attr) {
      const got = attr.startsWith('data-') ? el.dataset[camel(attr.slice(5))] : el.attrs[attr];
      if (got === undefined || (value !== undefined && got !== value)) return false;
    }
  }
  return true;
}

class El extends Target {
  children = []; parent = null; attrs = {}; dataset = {}; style = {}; animations = []; statusWrites = [];
  hidden = false; disabled = false; focusCalls = 0; rect = { top: 100, bottom: 120, height: 20, width: 100 };
  #text = '';
  constructor(tag, className = '', dataset = {}, ...children) {
    super();
    Object.assign(this, { tag, className });
    Object.assign(this.dataset, dataset);
    for (const child of children) this.append(child);
  }
  get textContent() { return this.#text; }
  set textContent(value) { this.#text = value; this.statusWrites.push(value); }
  append(child) { child.parent = this; this.children.push(child); }
  remove() { this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null; }
  setAttribute(name, value) { this.attrs[name] = value; }
  removeAttribute(name) { delete this.attrs[name]; }
  focus() { this.focusCalls++; }
  getBoundingClientRect() { return this.rect; }
  animate(frames, options) {
    const animation = { el: this, frames, options, cancelled: false, cancel() { this.cancelled = true; } };
    this.animations.push(animation);
    env.animations.push(animation);
    return animation;
  }
  descendants() { return this.children.flatMap(c => [c, ...c.descendants()]); }
  querySelectorAll(selector) {
    const parts = selector.split(' ');
    return this.descendants().filter(el => {
      if (!matches(el, parts.at(-1))) return false;
      let node = el.parent;
      for (let i = parts.length - 2; i >= 0; i--) {
        while (node && node !== this && !matches(node, parts[i])) node = node.parent;
        if (!node || node === this) return false;
        node = node.parent;
      }
      return true;
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  click() { this.emit('click'); }
}

class FakeAudio {
  static made = [];
  state = 'suspended'; currentTime = 0; destination = {}; oscillators = []; gains = []; closed = false;
  constructor() {
    if (env.audioThrows) throw new Error('no audio');
    FakeAudio.made.push(this);
    this.pending = new Promise((resolve, reject) => { this.allow = () => { if (!this.closed) this.state = 'running'; resolve(); }; this.deny = reject; });
  }
  resume() { return this.pending; }
  close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
  createGain() {
    const calls = [];
    const node = { calls, connect() {}, gain: { value: 1, cancelScheduledValues: t => calls.push(['cancel', t]), setValueAtTime: (v, t) => calls.push(['set', v, t]), linearRampToValueAtTime: (v, t) => calls.push(['linear', v, t]), exponentialRampToValueAtTime: (v, t) => calls.push(['exp', v, t]) } };
    this.gains.push(node);
    return node;
  }
  createOscillator() {
    const node = { type: '', frequency: { value: 0 }, startedAt: null, stoppedAt: [], connect() {}, start(t) { this.startedAt = t; }, stop(t) { this.stoppedAt.push(t); } };
    this.oscillators.push(node);
    return node;
  }
}

let env;
const saved = {};
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
const tick = ms => mock.timers.tick(ms);

function controls(label) {
  return new El('div', 'motion-slot', {},
    new El('div', 'motion-controls', { motionControls: '' },
      new El('button', '', { play: 'silent' }), new El('button', '', { play: 'sound' }), new El('button', '', { stop: '' })),
    new El('p', 'motion-status'));
}
function lane(name) {
  const track = new El('span', 'track', {}, new El('span', 'path-dot'));
  track.rect = { top: 200, bottom: 208, height: 8, width: TRACK };
  track.children[0].rect = { top: 200, bottom: 208, height: DOT, width: DOT };
  return new El('div', 'lane', { lane: name }, track);
}

function setup({ variant, reduced = false, eligible = false, cancelled = false, now = 100, opening = true, decisions = true, overlayCss = true, hidden = false } = {}) {
  const body = new El('body');
  if (variant) body.dataset.motionVariant = variant;
  const html = new El('html', '', eligible ? { opening: 'eligible' } : {}, body);
  if (opening) {
    const name = new El('h1', 'identity');
    name.textContent = 'Tejass Kaushik.';
    body.append(new El('section', 'opening', { motion: 'opening' }, name,
      new El('div', 'role', {}, new El('span', 'role-mark'), new El('span', 'role-tick')), controls()));
  }
  if (decisions) {
    const group = controls();
    group.querySelector('[data-motion-controls]').hidden = true;
    body.append(new El('div', 'signature', { motion: 'decisions' }, group,
      new El('div', 'journeys', {}, lane('server'), lane('before'), lane('after')),
      new El('ol', 'decision-list', {}, ...[0, 1, 2].map(() => new El('li', '', { decision: '' }, new El('span', 'decision-mark'))))));
  }
  for (const el of body.querySelectorAll('[data-motion-controls]')) { el.hidden = true; el.querySelector('[data-stop]').disabled = true; }
  for (const el of body.descendants()) el.statusWrites.length = 0;

  const win = new Target();
  Object.assign(win, { innerHeight: VIEW, AudioContext: FakeAudio, __vnOpeningCancelled: cancelled });
  const doc = new Target();
  Object.assign(doc, { body, documentElement: html, visibilityState: hidden ? "hidden" : "visible", querySelectorAll: s => html.querySelectorAll(s), querySelector: s => html.querySelector(s), createElement: tag => new El(tag) });
  const media = new Target();
  media.matches = reduced;
  FakeAudio.made = [];
  env = { body, html, win, doc, media, animations: [], observers: [], audioThrows: false };
  Object.assign(globalThis, {
    window: win, document: doc, matchMedia: () => media,
    getComputedStyle: () => ({ position: overlayCss ? 'absolute' : 'static' }),
    IntersectionObserver: class { constructor(fn) { this.fn = fn; env.observers.push(this); } observe(el) { this.el = el; } disconnect() { this.off = true; } },
  });
  Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => now } });
  initMotion();
  const group = name => {
    const root = body.querySelector(`[data-motion="${name}"]`);
    return root && { root, silent: root.querySelector('[data-play="silent"]'), sound: root.querySelector('[data-play="sound"]'), stop: root.querySelector('[data-stop]'), status: root.querySelector('.motion-status'), box: root.querySelector('[data-motion-controls]') };
  };
  return { ...env, opening: group('opening'), decisions: group('decisions') };
}

// Value of an animation at page time t (ms from sequence start). Linear between keyframes:
// the monotone, non-overshooting ease cannot leave the interval its two keyframes bound.
function sample(animation, t) {
  const { delay = 0, duration, fill = 'none' } = animation.options;
  let p = (t - delay) / duration;
  if (p < 0) { if (fill !== 'backwards') return null; p = 0; }
  if (p >= 1) return null; // finished, no forwards fill: resting CSS
  const frames = animation.frames.map((f, i, a) => ({ ...f, offset: f.offset ?? i / (a.length - 1) }));
  const hi = frames.findIndex(f => f.offset > p), a = frames[hi - 1], b = frames[hi];
  const k = (p - a.offset) / (b.offset - a.offset);
  const num = f => parseFloat(/\(([-\d.]+)/.exec(f.transform)[1]);
  return { value: num(a) + (num(b) - num(a)) * k, opacity: a.opacity === undefined ? 1 : a.opacity + (b.opacity - a.opacity) * k };
}
const live = () => env.animations.filter(a => !a.cancelled);
const noFocusOrStyle = () => {
  for (const el of env.html.descendants()) {
    assert.equal(el.focusCalls, 0, 'focus is never moved programmatically');
    assert.deepEqual(el.style, {}, 'no inline style is written');
  }
};

beforeEach(() => {
  for (const key of ['window', 'document', 'matchMedia', 'getComputedStyle', 'IntersectionObserver']) saved[key] = globalThis[key];
  saved.performance = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  mock.timers.enable({ apis: ['setTimeout'] });
});
afterEach(() => {
  destroyMotion();
  mock.timers.reset();
  for (const key of ['window', 'document', 'matchMedia', 'getComputedStyle', 'IntersectionObserver']) globalThis[key] = saved[key];
  Object.defineProperty(globalThis, 'performance', saved.performance);
});

test('init reveals controls, is idempotent, and tolerates absent groups', () => {
  const page = setup();
  assert.equal(page.opening.box.hidden, false);
  assert.equal(page.decisions.box.hidden, false);
  assert.equal(page.opening.stop.disabled, true);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  const before = page.opening.silent.listeners.length;
  initMotion();
  assert.equal(page.opening.silent.listeners.length, before, 'second init adds nothing');
  assert.equal(env.animations.length, 0, 'no auto-opening without eligibility');
  destroyMotion();
  assert.doesNotThrow(() => setup({ opening: false, decisions: false }));
  destroyMotion();
  const caseOnly = setup({ opening: false, eligible: true });
  assert.equal(caseOnly.animations.length, 0);
  assert.equal(caseOnly.decisions.box.hidden, false);
});

test('static variant leaves controls hidden and runs nothing', () => {
  const page = setup({ variant: 'static', eligible: true });
  assert.equal(page.opening.box.hidden, true);
  assert.equal(page.decisions.box.hidden, true);
  assert.equal(page.opening.silent.listeners.length, 0);
  assert.equal(env.animations.length, 0);
});

test('1: eligible first visit plays the opening once, silently, with no announcement', () => {
  const page = setup({ eligible: true });
  assert.equal(FakeAudio.made.length, 0);
  assert.equal(env.animations.length, 2);
  const [mark, tickMark] = env.animations;
  assert.deepEqual([mark.options.delay, mark.options.duration, mark.options.fill], [0, 560, 'backwards']);
  assert.deepEqual([tickMark.options.delay, tickMark.options.duration, tickMark.options.fill], [560, 240, 'backwards']);
  assert.match(mark.frames[0].transform, /scaleY\(0\)/);
  assert.match(tickMark.frames[0].transform, /scaleX\(0\)/);
  assert.equal(mark.frames[0].easing, 'cubic-bezier(.22,1,.36,1)');
  assert.equal(page.opening.root.dataset.motionState, 'playing');
  tick(800);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  assert.equal(live().length, 0);
  assert.deepEqual(page.opening.status.statusWrites, [], 'automatic opening is never announced');
  tick(5000);
  assert.equal(env.animations.length, 2, 'never replays');
});

test('1: no eligibility flag, late init, hidden tab or reduced motion means no autoplay', () => {
  for (const options of [{}, { eligible: true, now: 1201 }, { eligible: true, hidden: true }, { eligible: true, reduced: true }]) {
    setup(options);
    assert.equal(env.animations.length, 0, JSON.stringify(options));
    destroyMotion();
  }
});

test('2: input before the module loaded cancels the opening for good', () => {
  const page = setup({ eligible: true, cancelled: true });
  tick(5000);
  assert.equal(env.animations.length, 0);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
});

test('2: input during the automatic run settles it instantly; a click still starts a manual run', () => {
  const page = setup({ eligible: true });
  tick(200);
  page.win.emit('pointerdown');
  assert.equal(live().length, 0);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  assert.deepEqual(page.opening.status.statusWrites, []);
  page.opening.silent.click();
  assert.equal(live().length, 2, 'manual run started');
  page.win.emit('pointerdown');
  page.win.emit('scroll');
  assert.equal(live().length, 2, 'input does not cancel a manual run');
});

test('3: silent play after an audible run creates no context and no sources', async () => {
  const page = setup();
  page.opening.sound.click();
  const context = FakeAudio.made[0];
  context.allow();
  await flush();
  assert.equal(context.oscillators.length, 2);
  assert.deepEqual(context.oscillators.map(o => o.frequency.value), [440, 880]);
  assert.deepEqual(context.oscillators.map(o => o.startedAt), [0, 0.56]);
  tick(800);
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Finished']);
  page.opening.silent.click();
  page.decisions.silent.click();
  tick(3000);
  assert.equal(FakeAudio.made.length, 1, 'plain buttons never construct audio');
  assert.equal(context.oscillators.length, 2);
  assert.equal(context.closed, true);
});

test('3: decision cue is three equal D4 ticks at the stroke starts, conservative gain', async () => {
  const page = setup({ variant: 'expressive' });
  page.decisions.sound.click();
  FakeAudio.made[0].allow();
  await flush();
  const context = FakeAudio.made[0];
  assert.deepEqual(context.oscillators.map(o => o.frequency.value), [293.66, 293.66, 293.66]);
  assert.deepEqual(context.oscillators.map(o => +o.startedAt.toFixed(3)), [0.48, 0.84, 1.8]);
  const envelopes = context.gains.slice(1).map(g => g.calls);
  for (const calls of envelopes) {
    assert.deepEqual(calls.map(c => c[0]), ['set', 'linear', 'linear'], 'linear attack and linear decay');
    assert.equal(calls[2][1], 0, 'decays to silence');
    assert.ok(calls[1][1] > 0 && calls[1][1] <= 0.5, 'peak gain stays at or under the -6 dBTP linear ceiling');
    assert.equal(+(calls[1][2] - calls[0][2]).toFixed(4), 0.005, '5 ms attack');
    assert.equal(+(calls[2][2] - calls[0][2]).toFixed(4), 0.1, 'decay ends at 100 ms');
  }
  assert.equal(new Set(envelopes.map(c => c[1][1])).size, 1, 'equal level');
  destroyMotion();
  const quiet = setup({ variant: 'quiet' });
  quiet.decisions.sound.click();
  FakeAudio.made[0].allow();
  await flush();
  assert.deepEqual(FakeAudio.made[0].oscillators.map(o => +o.startedAt.toFixed(3)), [0, 0.36, 0.72]);
});

test('4: a new sequence invalidates the previous one', () => {
  const page = setup();
  page.opening.silent.click();
  const first = [...env.animations];
  tick(300);
  page.decisions.silent.click();
  assert.ok(first.every(a => a.cancelled));
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  assert.equal(page.opening.stop.disabled, true);
  assert.equal(page.decisions.root.dataset.motionState, 'playing');
  assert.equal(page.decisions.stop.disabled, false);
  tick(600); // the first run's 800 ms end timer would have fired here
  assert.equal(page.decisions.root.dataset.motionState, 'playing');
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), [], 'cancelled run never reports Finished');
  tick(1800);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Finished']);
});

test('5: Stop during pending audio blocks a late resume from playing or drawing', async () => {
  const page = setup();
  page.opening.sound.click();
  assert.equal(page.opening.root.dataset.motionState, 'pending-audio');
  assert.equal(page.opening.stop.disabled, false);
  assert.equal(env.animations.length, 0);
  page.opening.stop.click();
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  const context = FakeAudio.made[0];
  assert.equal(context.closed, true);
  context.allow();
  await flush();
  tick(2000);
  assert.equal(context.oscillators.length, 0);
  assert.equal(env.animations.length, 0);
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Stopped']);
});

test('6: 300 ms timeout runs the visual once silently; late resolve cannot duplicate it', async () => {
  const page = setup();
  page.opening.sound.click();
  tick(299);
  assert.equal(env.animations.length, 0);
  tick(1);
  assert.equal(env.animations.length, 2);
  assert.equal(page.opening.root.dataset.motionState, 'playing');
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Sound unavailable. Playing silently.']);
  const context = FakeAudio.made[0];
  assert.equal(context.closed, true);
  context.allow();
  await flush();
  assert.equal(env.animations.length, 2);
  assert.equal(context.oscillators.length, 0);
  tick(800);
  assert.equal(env.animations.length, 2);
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Sound unavailable. Playing silently.', 'Finished']);
});

test('6: rejected resume and a missing AudioContext both fall back to one silent run', async () => {
  const page = setup();
  page.opening.sound.click();
  FakeAudio.made[0].deny(new Error('blocked'));
  await flush();
  assert.equal(env.animations.length, 2);
  tick(300);
  assert.equal(env.animations.length, 2, 'the timeout does not start a second run');
  destroyMotion();
  const bare = setup({ variant: 'expressive' });
  delete bare.win.AudioContext;
  assert.doesNotThrow(() => bare.decisions.sound.click());
  assert.equal(env.animations.length, 5);
  assert.deepEqual(bare.decisions.status.statusWrites.filter(Boolean), ['Sound unavailable. Playing silently.']);
});

test('7: Stop stays available through the audible tail; Escape silences and settles', async () => {
  const page = setup({ reduced: true });
  page.decisions.sound.click();
  FakeAudio.made[0].allow();
  await flush();
  const context = FakeAudio.made[0];
  assert.equal(env.animations.length, 0, 'reduced motion draws nothing');
  assert.equal(context.oscillators.length, 3);
  tick(700); // no visual is running: only the cue
  assert.equal(page.decisions.stop.disabled, false);
  assert.equal(page.decisions.root.dataset.motionState, 'playing');
  page.doc.emit('keydown', { key: 'Escape' });
  assert.equal(page.decisions.stop.disabled, true);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  const fade = context.gains[0].calls;
  assert.deepEqual(fade.map(c => c[0]), ['cancel', 'set', 'linear']);
  assert.equal(fade[2][1], 0);
  assert.equal(+fade[2][2].toFixed(3), 0.02, '20 ms fade');
  assert.ok(context.oscillators.every(o => o.stoppedAt.includes(0.02)));
  assert.equal(context.closed, false, 'context survives the fade');
  tick(40);
  assert.equal(context.closed, true);
  assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Stopped']);
  page.doc.emit('keydown', { key: 'Escape' });
  assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Stopped'], 'idle Escape announces nothing');
  noFocusOrStyle();
});

test('7: Stop button cancels a running visual immediately', () => {
  const page = setup();
  page.decisions.silent.click();
  tick(900);
  page.decisions.stop.click();
  assert.equal(live().length, 0);
  assert.equal(page.decisions.stop.disabled, true);
  tick(5000);
  assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Stopped']);
});

test('8: hidden tab and pagehide cancel and close audio; bfcache return stays silent', async () => {
  for (const leave of [page => { page.doc.visibilityState = 'hidden'; page.doc.emit('visibilitychange'); }, page => page.win.emit('pagehide')]) {
    const page = setup();
    page.opening.sound.click();
    FakeAudio.made[0].allow();
    await flush();
    leave(page);
    assert.equal(live().length, 0);
    assert.equal(FakeAudio.made[0].closed, true, 'closed without waiting for a fade');
    assert.equal(page.opening.root.dataset.motionState, 'idle');
    assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), []);
    page.doc.visibilityState = 'visible';
    page.doc.emit('visibilitychange');
    page.win.emit('pageshow', { persisted: true });
    tick(5000);
    assert.equal(FakeAudio.made.length, 1);
    assert.equal(env.animations.length, 2, 'nothing restarts');
    destroyMotion();
  }
});

test('8: a decision figure scrolling offscreen cancels the run', () => {
  const page = setup({ variant: 'expressive' });
  page.decisions.silent.click();
  const observer = env.observers.at(-1);
  assert.equal(observer.el.className, 'journeys');
  observer.fn([{ isIntersecting: true }]);
  assert.equal(live().length, 5);
  observer.fn([{ isIntersecting: false }]);
  assert.equal(live().length, 0);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  assert.equal(observer.off, true);
});

test('9: reduced motion at startup guards silent play but keeps explicit sound', async () => {
  const page = setup({ reduced: true });
  for (const group of [page.opening, page.decisions]) {
    assert.equal(group.root.dataset.reduced, '');
    assert.equal(group.silent.attrs['aria-disabled'], 'true');
    assert.equal(group.silent.disabled, false, 'stays focusable');
    assert.equal(group.sound.attrs['aria-disabled'], undefined);
  }
  page.opening.silent.click();
  assert.equal(env.animations.length, 0);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  assert.deepEqual(page.opening.status.statusWrites, ['Motion reduced. The illustration is already shown.']);
  page.opening.sound.click();
  FakeAudio.made[0].allow();
  await flush();
  assert.equal(FakeAudio.made[0].oscillators.length, 2);
  assert.equal(env.animations.length, 0, 'marks stay instant, no dots');
  assert.equal(page.opening.stop.disabled, false);
  tick(680);
  assert.equal(page.opening.stop.disabled, true);
  assert.equal(page.opening.status.textContent, 'Finished');
});

test('9: a preference change mid-run settles the drawing, keeps the cue, and flips back cleanly', async () => {
  const page = setup({ variant: 'expressive' });
  page.decisions.sound.click();
  FakeAudio.made[0].allow();
  await flush();
  assert.equal(live().length, 5);
  page.media.matches = true;
  page.media.emit('change');
  assert.equal(live().length, 0);
  assert.equal(FakeAudio.made[0].closed, false, 'explicit sound continues');
  assert.equal(page.decisions.stop.disabled, false);
  assert.equal(page.decisions.silent.attrs['aria-disabled'], 'true');
  assert.equal(page.decisions.root.dataset.reduced, '');
  tick(2400);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  page.media.matches = false;
  page.media.emit('change');
  assert.equal(page.decisions.silent.attrs['aria-disabled'], undefined);
  assert.equal('reduced' in page.decisions.root.dataset, false);
  page.opening.silent.click();
  page.media.matches = true;
  page.media.emit('change');
  assert.equal(live().length, 0, 'a silent run settles outright');
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  noFocusOrStyle();
});

test('10: controls stay mounted, status is written once per event, focus never moves', () => {
  const page = setup();
  const mounted = page.decisions.root.descendants().length;
  page.decisions.silent.click();
  tick(2400);
  assert.equal(page.decisions.root.descendants().length, mounted);
  assert.equal(page.decisions.silent.parent, page.decisions.box);
  assert.deepEqual(page.decisions.status.statusWrites, ['Finished'], 'one write for one run');
  page.decisions.silent.click();
  tick(2400);
  assert.deepEqual(page.decisions.status.statusWrites, ['Finished', '', 'Finished'], 'a replay re-announces once');
  page.win.emit('keydown', { key: 'Tab' });
  page.doc.emit('keydown', { key: 'Tab' });
  assert.equal(page.decisions.root.dataset.motionState, 'idle', 'no key is intercepted');
  noFocusOrStyle();
});

test('§14 geometry: Before dot never passes 25%, After ends at the track end, end equals rest', () => {
  const page = setup({ variant: 'expressive' });
  page.decisions.silent.click();
  const byEl = sel => env.animations.find(a => a.el === page.decisions.root.querySelector(sel));
  const before = byEl('[data-lane="before"] .path-dot'), after = byEl('[data-lane="after"] .path-dot');
  assert.ok(before && after);
  assert.equal(page.decisions.root.querySelector('[data-lane="server"] .path-dot').animations.length, 0, 'server dot is never animated');
  const marks = page.decisions.root.querySelectorAll('.decision-mark').map(m => m.animations[0]);
  assert.deepEqual(marks.map(m => [m.options.delay, m.options.duration, m.options.fill]), [[480, 360, 'backwards'], [840, 360, 'backwards'], [1800, 360, 'backwards']]);

  for (let t = 0; t <= 2400; t += 10) {
    const b = sample(before, t), a = sample(after, t);
    if (b) assert.ok(b.value + DOT <= TRACK * 0.25 + 1e-9, `Before dot within 25% at ${t} ms`);
    if (a) assert.ok(a.value + DOT <= TRACK + 1e-9, `After dot within the track at ${t} ms`);
    if (b && a && (t < 1200 || t >= 1280)) assert.fail(`both dots visible outside the 80 ms hand-over at ${t} ms`);
  }
  // Brief sample points.
  assert.equal(sample(before, 0).value, 0);
  assert.ok(sample(before, 300).value > 0);
  assert.equal(+(sample(before, 480).value + DOT).toFixed(6), TRACK * 0.25, 'stops exactly at the 25% point');
  assert.equal(+(sample(before, 1000).value + DOT).toFixed(6), TRACK * 0.25, 'holds at the stop point at 1000 ms');
  assert.equal(sample(before, 1000).opacity, 1, 'still fully visible while it waits');
  assert.equal(sample(before, 1190).opacity, 1);
  assert.equal(+sample(before, 1240).opacity.toFixed(2), 0.5, 'fades over 1200–1280 ms');
  assert.equal(sample(before, 1280), null);
  assert.equal(sample(before, 1500), null, 'gone at 1500 ms');
  assert.equal(sample(after, 1000), null, 'After dot rests invisible until its slot');
  assert.equal(sample(marks[0], 300).value, 0, 'mark 1 undrawn before its slot');
  assert.equal(sample(marks[0], 1000), null);
  assert.ok(sample(marks[1], 1000).value > 0 && sample(marks[1], 1000).value < 1);
  assert.equal(sample(marks[2], 1500).value, 0, 'mark 3 undrawn while the After dot travels');
  assert.ok(sample(after, 1500).value > 0);
  assert.equal(+(sample(after, 1800).value + DOT).toFixed(6), TRACK, 'reaches the track end at 1800 ms');
  assert.equal(sample(after, 2100).value + DOT, TRACK);
  assert.equal(sample(after, 2100).opacity, 1);
  assert.equal(+sample(after, 2360).opacity.toFixed(2), 0.5, 'final 80 ms fade');
  assert.equal(sample(after, 2400), null);

  assert.equal(page.decisions.root.dataset.motionState, 'playing');
  tick(2399);
  assert.equal(page.decisions.stop.disabled, false);
  tick(1);
  assert.equal(live().length, 0, 'every animation is cancelled: resting CSS');
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  noFocusOrStyle();
});

test('visibility gate: expressive, then quiet, then settle with a status; no sound is scheduled offscreen', () => {
  const page = setup({ variant: 'expressive' });
  const off = { top: VIEW + 50, bottom: VIEW + 250, height: 200, width: 400 };
  page.decisions.root.querySelector('.journeys').rect = off;
  page.decisions.silent.click();
  assert.equal(env.animations.length, 3, 'quiet marks only when the figure is out of view');
  assert.deepEqual(env.animations.map(a => a.options.delay), [0, 360, 720]);
  assert.ok(env.animations.every(a => a.el.className === 'decision-mark'));
  tick(1239);
  assert.equal(page.decisions.root.dataset.motionState, 'playing');
  tick(1);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');

  page.decisions.root.querySelectorAll('.decision-mark')[2].rect = off;
  page.decisions.sound.click();
  assert.equal(env.animations.length, 3, 'nothing starts offscreen');
  assert.equal(FakeAudio.made.length, 0, 'no audio context is created');
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  assert.equal(page.decisions.status.textContent, 'Illustration shown; scroll to view the full sequence.');
});

test('variants: default opening is quiet; expressive adds one decorative echo and removes it without overlay CSS', () => {
  const page = setup();
  page.opening.silent.click();
  assert.equal(env.animations.length, 2);
  page.decisions.silent.click();
  assert.deepEqual(env.animations.slice(2).map(a => [a.el.className, a.options.delay]), [['decision-mark', 0], ['decision-mark', 360], ['decision-mark', 720]], 'decisions are quiet by default: no dots');
  assert.equal(page.opening.root.querySelector('.identity-echo'), null);
  destroyMotion();

  const expressive = setup({ variant: 'expressive' });
  expressive.opening.silent.click();
  expressive.opening.silent.click();
  const name = expressive.opening.root.querySelector('.identity');
  const echoes = name.querySelectorAll('.identity-echo');
  assert.equal(echoes.length, 1, 'created once, reused on replay');
  assert.equal(echoes[0].attrs['aria-hidden'], 'true');
  assert.equal(echoes[0].textContent, 'Tejass Kaushik.');
  assert.equal(name.textContent, 'Tejass Kaushik.', 'the real name is untouched');
  const run = echoes[0].animations.at(-1);
  assert.deepEqual([run.options.duration, run.options.fill], [560, 'none']);
  assert.deepEqual([run.frames[0].opacity, run.frames[0].transform, run.frames[1].opacity], [0.12, 'translateY(6px)', 0]);
  destroyMotion();

  const unstyled = setup({ variant: 'expressive', overlayCss: false });
  unstyled.opening.silent.click();
  assert.equal(unstyled.opening.root.querySelector('.identity-echo'), null, 'never leaves a visible duplicate name');
  assert.equal(env.animations.length, 2);
  destroyMotion();

  const quiet = setup({ variant: 'quiet' });
  quiet.decisions.silent.click();
  assert.equal(env.animations.length, 3, 'quiet override drops the dots');
});

test('a focused Stop keeps focus at run end: aria-disabled instead of disabled, cleared on the next run', () => {
  const page = setup();
  const { stop, silent, root } = page.decisions;
  silent.click();
  assert.equal(stop.disabled, false);
  page.doc.activeElement = stop;
  stop.click();
  assert.equal(root.dataset.motionState, 'idle');
  assert.equal(stop.disabled, false, 'a focused button is never disabled');
  assert.equal(stop.attrs['aria-disabled'], 'true');
  stop.click();
  assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Stopped'], 'guarded while idle');
  silent.click();
  assert.equal(stop.disabled, false);
  assert.equal(stop.attrs['aria-disabled'], undefined, 'cleared when a run starts');
  tick(1240); // natural end while Stop is still focused
  assert.equal(stop.disabled, false);
  assert.equal(stop.attrs['aria-disabled'], 'true');
  page.doc.activeElement = silent;
  silent.click();
  tick(1240);
  assert.equal(stop.disabled, true, 'unfocused Stop uses disabled');
  assert.equal(stop.attrs['aria-disabled'], undefined);
  noFocusOrStyle();
});

test('reduced motion with failed audio keeps the failure message instead of "Finished"', () => {
  const page = setup({ reduced: true });
  page.opening.sound.click();
  tick(300);
  assert.equal(env.animations.length, 0);
  assert.equal(FakeAudio.made[0].closed, true);
  tick(1000);
  assert.equal(page.opening.root.dataset.motionState, 'idle');
  assert.equal(page.opening.stop.disabled, true);
  assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Sound unavailable. Playing silently.']);
  destroyMotion();
  const bare = setup({ reduced: true });
  delete bare.win.AudioContext;
  bare.decisions.sound.click();
  tick(1000);
  assert.equal(bare.decisions.status.textContent, 'Sound unavailable. Playing silently.');
});

test('manual opening is gated on its control and role block, at activation and after the audio wait', async () => {
  const off = { top: -400, bottom: -380, height: 20, width: 100 };
  const expectSettled = (page, context) => {
    if (context) { assert.equal(context.oscillators.length, 0); assert.equal(context.gains.length, 0); assert.equal(context.closed, true); }
    assert.equal(env.animations.length, 0);
    assert.equal(page.opening.root.dataset.motionState, 'idle');
    assert.deepEqual(page.opening.status.statusWrites.filter(Boolean), ['Illustration shown; scroll to view the full sequence.']);
  };
  for (const resolve of ['allow', 'timeout']) {
    const page = setup();
    page.opening.sound.click();
    assert.equal(page.opening.root.dataset.motionState, 'pending-audio');
    page.opening.root.querySelector('.role').rect = off; // scrolled away within the 300 ms wait
    const context = FakeAudio.made[0];
    if (resolve === 'allow') { context.allow(); await flush(); } else tick(300);
    expectSettled(page, context);
    tick(5000);
    assert.equal(env.animations.length, 0);
    destroyMotion();
  }
  const page = setup();
  page.opening.sound.rect = off;
  page.opening.sound.click();
  assert.equal(FakeAudio.made.length, 0, 'no context is created for an offscreen control');
  expectSettled(page, null);
  destroyMotion();
  const auto = setup({ eligible: true });
  auto.opening.root.querySelector('.role').rect = off;
  assert.equal(env.animations.length, 2, 'the automatic opening keeps its own eligibility rules');
});

test('scrolling during pending audio: nothing starts offscreen, or expressive downgrades to quiet', async () => {
  const off = { top: VIEW + 50, bottom: VIEW + 250, height: 200, width: 400 };
  for (const resolve of ['allow', 'timeout']) {
    const page = setup({ variant: 'expressive' });
    page.decisions.sound.click();
    assert.equal(page.decisions.root.dataset.motionState, 'pending-audio');
    page.decisions.sound.rect = off; // the pressed control scrolled away
    const context = FakeAudio.made[0];
    if (resolve === 'allow') { context.allow(); await flush(); } else tick(300);
    assert.equal(context.oscillators.length, 0, resolve);
    assert.equal(context.gains.length, 0);
    assert.equal(context.closed, true);
    assert.equal(env.animations.length, 0);
    assert.equal(page.decisions.root.dataset.motionState, 'idle');
    assert.equal(page.decisions.stop.disabled, true);
    assert.deepEqual(page.decisions.status.statusWrites.filter(Boolean), ['Illustration shown; scroll to view the full sequence.']);
    tick(5000);
    assert.equal(env.animations.length, 0);
    destroyMotion();
  }
  const page = setup({ variant: 'expressive' });
  page.decisions.sound.click();
  page.decisions.root.querySelector('.journeys').rect = off; // only the figure left the viewport
  FakeAudio.made[0].allow();
  await flush();
  assert.deepEqual(env.animations.map(a => [a.el.className, a.options.delay]), [['decision-mark', 0], ['decision-mark', 360], ['decision-mark', 720]]);
  assert.deepEqual(FakeAudio.made[0].oscillators.map(o => +o.startedAt.toFixed(3)), [0, 0.36, 0.72], 'cue follows the quiet timing');
});

test('missing element.animate degrades to the settled page without throwing', () => {
  const page = setup();
  for (const el of page.html.descendants()) el.animate = undefined;
  assert.doesNotThrow(() => page.decisions.silent.click());
  tick(0);
  assert.equal(page.decisions.root.dataset.motionState, 'idle');
  assert.equal(page.decisions.stop.disabled, true);
});

const needsPreview = { skip: !process.env.QA_URL && 'set QA_URL to a running preview' };

// Opens the expressive page at the given viewport height, centres the control-to-last-note span,
// focuses Play and presses Enter. `fits` is measured in the page, after focus.
async function pressPlay(t, height, check) {
  mock.timers.reset();
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`${process.env.QA_URL.replace(/\/$/, '')}/case-studies/anticipy?motion=expressive`, { waitUntil: 'networkidle' });
    const root = page.locator('[data-motion="decisions"]');
    const play = root.locator('[data-play="silent"]');
    // The gate needs the pressed control through the last note inside the viewport: centre that span.
    const span = el => {
      const a = el.querySelector('[data-motion-controls]').getBoundingClientRect(), b = el.querySelector('.decision-list').getBoundingClientRect();
      return { top: a.top, bottom: b.bottom, view: innerHeight };
    };
    await root.evaluate(el => {
      const a = el.querySelector('[data-motion-controls]').getBoundingClientRect(), b = el.querySelector('.decision-list').getBoundingClientRect();
      scrollBy({ top: (a.top + b.bottom) / 2 - innerHeight / 2, behavior: 'instant' });
    });
    const fits = await root.evaluate(span).then(s => s.bottom - s.top <= s.view);
    await play.focus();
    const placed = await root.evaluate(span); // focus must not have moved the page
    assert.equal(placed.top >= 0 && placed.bottom <= placed.view, fits, `sequence span ${JSON.stringify(placed)}`);
    t.diagnostic(`sequence span ${Math.round(placed.top)}–${Math.round(placed.bottom)} px (${Math.round(placed.bottom - placed.top)} tall) in a ${placed.view} px viewport`);
    await page.keyboard.press('Enter');
    await check({ page, root, play, fits, placed });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test('real browser smoke at 1280x900: the sequence must fit and play (needs QA_URL)', needsPreview, t => pressPlay(t, 900, async ({ page, root, play, fits, placed }) => {
    assert.equal(fits, true, `control-to-last-decision span must fit the target viewport: ${JSON.stringify(placed)}`);
    await page.waitForFunction(() => document.querySelector('[data-motion="decisions"]').dataset.motionState === 'playing');
    assert.equal(await root.locator('[data-stop]').isDisabled(), false);
    assert.ok(await root.evaluate(el => el.getAnimations({ subtree: true }).length >= 3));
    await page.keyboard.press('Escape');
    assert.equal(await root.getAttribute('data-motion-state'), 'idle');
    assert.equal(await root.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    assert.equal(await root.locator('.motion-status').textContent(), 'Stopped');
    assert.equal(await play.evaluate(el => el === document.activeElement), true, 'focus stays on Play');
    assert.equal(await root.locator('.path-dot').evaluateAll(dots => dots.every(d => getComputedStyle(d).opacity === '0')), true);
}));

test('real browser smoke in a deliberately short viewport: the gate settles with the scroll status (needs QA_URL)', needsPreview, t => pressPlay(t, 300, async ({ root, play, fits, placed }) => {
    assert.equal(fits, false, `a 300 px viewport must be too short for the sequence: ${JSON.stringify(placed)}`);
    assert.equal(await root.locator('.motion-status').textContent(), 'Illustration shown; scroll to view the full sequence.');
    assert.equal(await root.getAttribute('data-motion-state'), 'idle');
    assert.equal(await root.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    assert.equal(await root.locator('[data-stop]').isDisabled(), true);
    assert.equal(await play.evaluate(el => el === document.activeElement), true, 'focus stays on Play');
}));
