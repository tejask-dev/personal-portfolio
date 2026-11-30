// Optional motion and synthesized cues for the reading site.
// Resting CSS is the finished page: this file only adds cancellable Web Animations,
// so a crash, a missing API or a cancel always leaves the drawn illustration.
const EASE = 'cubic-bezier(.22,1,.36,1)';
const REDUCED = 'Motion reduced. The illustration is already shown.';
const NO_SOUND = 'Sound unavailable. Playing silently.';
const SCROLL = 'Illustration shown; scroll to view the full sequence.';
// First trial from root's loudness measurement of this graph (targets: -24 +/- 2 LUFS, true peak <= -6 dBTP,
// i.e. linear <= 0.5). Not verified here: root's exact-runtime test re-meters and decides the final value.
const PEAK = 0.24;

type Step = [el: HTMLElement | null, frames: Keyframe[], delay: number, duration: number, fill?: FillMode];
type AudioWindow = Window & { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext; __vnOpeningCancelled?: boolean };

let destroy: (() => void) | null = null;

export function destroyMotion(): void {
  destroy?.();
  destroy = null;
}

const q = (root: ParentNode, selector: string) => root.querySelector<HTMLElement>(selector);
const all = (root: ParentNode, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
const draw = (el: HTMLElement | null, axis: 'X' | 'Y', delay: number, duration: number): Step =>
  [el, [{ transform: `scale${axis}(0)`, easing: EASE }, { transform: `scale${axis}(1)` }], delay, duration, 'backwards'];
const seen = (el: Element | null) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
};

function echo(root: HTMLElement): HTMLElement | null {
  const name = q(root, '.identity');
  if (!name) return null;
  let el = q(name, '.identity-echo');
  if (!el) {
    el = document.createElement('span');
    el.className = 'identity-echo';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = name.textContent;
    name.append(el);
    // Without the overlay CSS the copy would read as a second name: drop it.
    if (getComputedStyle(el).position !== 'absolute') { el.remove(); return null; }
  }
  return el;
}

function openingSteps(root: HTMLElement, expressive: boolean): Step[] {
  const steps = [draw(q(root, '.role-mark'), 'Y', 0, 560), draw(q(root, '.role-tick'), 'X', 560, 240)];
  if (expressive) steps.push([echo(root), [{ opacity: 0.12, transform: 'translateY(6px)', easing: EASE }, { opacity: 0, transform: 'translateY(0)' }], 0, 560]);
  return steps;
}

function dot(root: HTMLElement, lane: string, share: number, travel: number, total: number, delay: number, hold = travel): Step | null {
  const track = q(root, `[data-lane="${lane}"] .track`);
  const el = track && q(track, '.path-dot');
  if (!track || !el) return null;
  // Right edge of the dot stops at `share` of the measured track, never past it.
  const x = Math.max(0, track.getBoundingClientRect().width * share - (el.getBoundingClientRect().width || 8));
  const at = `translateX(${x}px)`;
  const frames: Keyframe[] = [{ opacity: 1, transform: 'translateX(0px)', easing: EASE }, { opacity: 1, transform: at, offset: travel / total }];
  if (hold > travel) frames.push({ opacity: 1, transform: at, offset: hold / total });
  frames.push({ opacity: 0, transform: at });
  return [el, frames, delay, total]; // no fill: the dot rests invisible outside its slot
}

function decisionSteps(root: HTMLElement, expressive: boolean): Step[] {
  const at = expressive ? [480, 840, 1800] : [0, 360, 720];
  const steps = all(root, '.decision-mark').slice(0, 3).map((mark, i) => draw(mark, 'Y', at[i], 360));
  if (expressive) {
    for (const step of [dot(root, 'before', 0.25, 480, 1280, 0, 1200), dot(root, 'after', 1, 600, 1200, 1200, 1120)]) if (step) steps.push(step);
  }
  return steps;
}

export function initMotion(): void {
  if (destroy || typeof document === 'undefined') return;
  const variant = document.body.dataset.motionVariant;
  const roots = all(document, '[data-motion]');
  if (variant === 'static' || !roots.length) return;
  const win = window as AudioWindow;
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = () => !!mq?.matches;

  // One owner for the whole page.
  let gen = 0;
  let active: HTMLElement | null = null;
  let auto = false;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let observer: IntersectionObserver | null = null;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const anims: Animation[] = [];
  const voices: OscillatorNode[] = [];

  const say = (root: HTMLElement, text: string) => { const el = q(root, '.motion-status'); if (el && el.textContent !== text) el.textContent = text; };
  const setState = (root: HTMLElement, state: 'idle' | 'pending-audio' | 'playing') => {
    root.dataset.motionState = state;
    const button = q(root, '[data-stop]') as HTMLButtonElement | null;
    if (!button) return;
    // Disabling a focused button drops keyboard focus to the body: mark it instead.
    const keep = state === 'idle' && document.activeElement === button;
    button.disabled = state === 'idle' && !keep;
    if (keep) button.setAttribute('aria-disabled', 'true'); else button.removeAttribute('aria-disabled');
  };
  // Null when the control or marks are out of view; otherwise whether the expressive figure also fits.
  const gate = (root: HTMLElement, button: HTMLElement | null, expressive: boolean): boolean | null => {
    // The automatic opening (no button) keeps its own eligibility rules; a manual one needs its control and role block in view.
    if (root.dataset.motion === 'opening') return !button || (seen(button) && seen(q(root, '.role'))) ? expressive : null;
    const marks = all(root, '.decision-mark');
    if (!seen(button) || !marks.length || !marks.every(seen)) return null;
    return expressive && seen(q(root, '.journeys')) && all(root, 'li[data-decision]').every(seen);
  };
  const later = (ms: number, fn: () => void) => { const g = gen; timers.push(setTimeout(() => { if (g === gen) fn(); }, ms)); };
  const settle = () => { for (const a of anims.splice(0)) { try { a.cancel(); } catch { /* already gone */ } } };

  function silence(hard: boolean) {
    const c = ctx, m = master, playing = voices.splice(0);
    ctx = master = null;
    if (!c) return;
    const close = () => { try { c.close().catch(() => {}); } catch { /* closed */ } };
    try {
      if (!hard && m && c.state === 'running') {
        const t = c.currentTime;
        m.gain.cancelScheduledValues(t);
        m.gain.setValueAtTime(m.gain.value, t);
        m.gain.linearRampToValueAtTime(0, t + 0.02);
        for (const v of playing) v.stop(t + 0.02);
        setTimeout(close, 40);
        return;
      }
    } catch { /* fall through to a plain close */ }
    close();
  }

  function stop(message = '', hard = false) {
    gen++;
    for (const t of timers.splice(0)) clearTimeout(t);
    settle();
    observer?.disconnect();
    observer = null;
    silence(hard);
    const root = active;
    active = null;
    auto = false;
    if (!root) return;
    setState(root, 'idle');
    if (message) say(root, message);
  }

  function run(root: HTMLElement, expressive: boolean, c: AudioContext | null, isAuto: boolean) {
    const g = gen;
    const opening = root.dataset.motion === 'opening';
    const still = reduced();
    expressive = expressive && !still;
    setState(root, 'playing');
    let end = 0;
    if (!still) {
      for (const [el, frames, delay, duration, fill] of opening ? openingSteps(root, expressive) : decisionSteps(root, expressive)) {
        try { if (el && typeof el.animate === 'function') anims.push(el.animate(frames, { delay, duration, fill: fill ?? 'none' })); } catch { /* settled page */ }
      }
      if (anims.length) end = opening ? 800 : expressive ? 2400 : 1240;
    }
    if (c) {
      try {
        const ticks = opening ? [0, 560] : expressive ? [480, 840, 1800] : [0, 360, 720];
        const t0 = c.currentTime; // same epoch as the animations started above
        master = c.createGain();
        master.connect(c.destination);
        ticks.forEach((ms, i) => {
          const t = t0 + ms / 1000, osc = c.createOscillator(), env = c.createGain();
          osc.type = opening ? 'sine' : 'triangle';
          osc.frequency.value = opening ? 440 * (i + 1) : 293.66;
          env.gain.setValueAtTime(0, t);
          env.gain.linearRampToValueAtTime(PEAK, t + 0.005);
          env.gain.linearRampToValueAtTime(0, t + 0.1);
          osc.connect(env);
          env.connect(master!);
          osc.start(t);
          osc.stop(t + 0.11);
          voices.push(osc);
        });
        end = Math.max(end, ticks[ticks.length - 1] + 120);
      } catch { silence(true); say(root, NO_SOUND); }
    }
    const figure = opening || !anims.length ? null : q(root, expressive ? '.journeys' : '.decision-list');
    if (figure && typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(entries => { if (g === gen && entries.some(e => !e.isIntersecting)) stop('Stopped'); });
      observer.observe(figure);
    }
    // Nothing drawn and nothing sounded is not "Finished"; any failure message stays.
    later(end, () => stop(isAuto || !end ? '' : 'Finished'));
  }

  function play(root: HTMLElement, sound: boolean, button: HTMLElement | null, isAuto = false) {
    if (reduced() && !sound) return say(root, REDUCED);
    stop();
    const g = gen;
    if (!isAuto) say(root, '');
    // Measured at activation, never assumed from viewport width. Quiet by default until expressive passes review.
    const expressive = gate(root, button, variant === 'expressive');
    if (expressive === null) return say(root, SCROLL);
    active = root;
    auto = isAuto;
    if (!sound) return run(root, expressive, null, isAuto);

    // Created and resumed synchronously inside the "with sound" gesture only.
    let c: AudioContext | null = null;
    try { c = new (win.AudioContext ?? win.webkitAudioContext)!(); } catch { /* unsupported */ }
    if (!c) { say(root, NO_SOUND); return run(root, expressive, null, false); }
    const context = ctx = c;
    setState(root, 'pending-audio');
    let decided = false;
    const decide = (ok: boolean) => {
      if (decided || g !== gen) return;
      decided = true;
      // The visitor may have scrolled during the wait: measure again before anything starts.
      const fits = gate(root, button, expressive);
      if (fits === null) return stop(SCROLL);
      if (ok) return run(root, fits, context, false);
      silence(true);
      say(root, NO_SOUND);
      run(root, fits, null, false);
    };
    try { context.resume().then(() => decide(context.state === 'running'), () => decide(false)); } catch { return decide(false); }
    if (context.state === 'running') decide(true); else later(300, () => decide(false));
  }

  const sync = () => {
    for (const root of roots) {
      const silent = q(root, '[data-play="silent"]');
      if (reduced()) { root.dataset.reduced = ''; silent?.setAttribute('aria-disabled', 'true'); }
      else { delete root.dataset.reduced; silent?.removeAttribute('aria-disabled'); }
    }
    // An explicit cue keeps sounding; only the drawing settles.
    if (reduced() && active) { if (ctx) settle(); else stop(); }
  };

  const listeners = new AbortController();
  const on = { signal: listeners.signal };
  for (const root of roots) {
    const controls = q(root, '[data-motion-controls]');
    if (!controls) continue;
    controls.hidden = false;
    root.dataset.motionState = 'idle';
    for (const button of all(controls, '[data-play]')) button.addEventListener('click', () => play(root, button.dataset.play === 'sound', button), on);
    q(controls, '[data-stop]')?.addEventListener('click', () => { if (active) stop('Stopped'); }, on);
  }
  sync();
  mq?.addEventListener?.('change', sync, on);
  // Any input settles the automatic opening; a manual run is never cancelled by its own click.
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) {
    window.addEventListener(type, () => { if (auto) stop(); }, { signal: listeners.signal, capture: true, passive: true });
  }
  document.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape' && active) stop('Stopped'); }, on);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stop('', true); }, on);
  window.addEventListener('pagehide', () => stop('', true), on);
  window.addEventListener('pageshow', e => { if ((e as PageTransitionEvent).persisted) stop('', true); }, on);
  destroy = () => { stop('', true); listeners.abort(); };

  // The early script owns eligibility and storage; a late module skips rather than start after scrolling.
  const first = roots.find(root => root.dataset.motion === 'opening');
  if (first && document.documentElement.dataset.opening === 'eligible' && !win.__vnOpeningCancelled && performance.now() <= 1200 && document.visibilityState === 'visible' && !reduced()) {
    play(first, false, null, true);
  }
}
