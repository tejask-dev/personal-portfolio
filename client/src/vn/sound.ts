import { shoreSound } from './shore-sound';

type SoundWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function initSound() {
  const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
  if (!toggle || toggle.dataset.soundReady !== undefined) return;
  toggle.dataset.soundReady = '';
  toggle.hidden = false;
  const Audio = window.AudioContext ?? (window as SoundWindow).webkitAudioContext;
  let context: AudioContext | null = null;
  const home = document.querySelector('.home-page');
  const muteKey = 'vn:shore-muted';
  let muted = false;
  try { muted = sessionStorage.getItem(muteKey) === '1'; } catch { /* Use document state. */ }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => reduced.matches || document.body.dataset.motionVariant === 'static';
  const journal = document.querySelector('.life');
  let armed = !!((home || journal) && Audio && !muted && !quiet());
  let output: { context: AudioContext; ready: Promise<void> } | undefined;
  let shore: ReturnType<typeof shoreSound> | undefined;
  let resumeTimeout = 0;
  let requested = false;
  let enabled = false;
  let generation = 0;
  let lastCue = -Infinity;
  const voices = new Set<{ oscillator: OscillatorNode; gain: GainNode }>();

  function sync() {
    // Keep the armed state visible during AudioContext.resume(). In the journal,
    // a false mute here also announces a spurious interruption to screen readers.
    const on = enabled || armed || (!!journal && requested);
    toggle!.setAttribute('aria-pressed', String(on));
    toggle!.querySelector('span')!.textContent = on ? 'Sound on' : 'Sound off';
    toggle!.setAttribute('aria-label', `${toggle!.textContent}: interface sound`);
    if (journal) journal.dispatchEvent(new CustomEvent('life:sound', { detail: on }));
    toggle!.title = armed ? 'Sound starts with your next interaction' :
      requested && !enabled ? 'Enabling interface sound' : 'Toggle sound for the coast, links and buttons';
  }

  function mute() {
    generation++;
    armed = requested = enabled = false;
    clearTimeout(resumeTimeout);
    output = undefined;
    shore?.stop();
    shore = undefined;
    const oldContext = context;
    context = null;
    for (const { oscillator, gain } of voices) {
      oscillator.onended = null;
      try { oscillator.stop(); } catch { /* An ended voice is already silent. */ }
      oscillator.disconnect();
      gain.disconnect();
    }
    voices.clear();
    if (oldContext) {
      oldContext.onstatechange = null;
      try { void oldContext.close().catch(() => {}); } catch { /* Already closed. */ }
    }
    sync();
  }

  function unavailable() {
    mute();
    toggle!.title = 'Interface sound is unavailable. You can try enabling it again.';
  }

  sync();
  if (!Audio) {
    toggle.disabled = true;
    toggle.title = 'Interface sound is not supported by this browser';
    return;
  }

  function prefer(on: boolean) {
    muted = !on;
    try {
      if (on) sessionStorage.removeItem(muteKey);
      else sessionStorage.setItem(muteKey, '1');
    } catch { /* The switch still works with storage disabled. */ }
    if (muted) mute();
  }

  function start() {
    if (requested) return output;
    if (muted || document.visibilityState !== 'visible') return;
    armed = false;
    requested = true;
    const attempt = ++generation;
    try {
      // No output device is opened before a real interaction.
      const current = context = new Audio();
      sync();
      current.onstatechange = () => {
        if (context === current && enabled && current.state !== 'running') mute();
      };
      output = { context: current, ready: current.resume() };
      resumeTimeout = window.setTimeout(() => {
        if (generation === attempt && !enabled) unavailable();
      }, 1500);
      void output.ready.then(() => {
        if (generation !== attempt || context !== current) return;
        clearTimeout(resumeTimeout);
        if (current.state !== 'running' || document.visibilityState !== 'visible') return unavailable();
        enabled = true;
        if (home) shore = shoreSound(current);
        sync();
      }, () => {
        if (generation === attempt) unavailable();
      });
      return output;
    } catch { unavailable(); }
  }

  // Arrival is a single wave tied to the greeting. An interrupted resume
  // cannot bring sound back after a mute, replay or page change.
  function arrive() {
    const active = output;
    if (!active || !home || quiet()) return;
    void active.ready.then(() => {
      if (active !== output || !enabled || document.hidden || document.querySelector('.entry-gate') || scrollY > 80) return;
      try { shore?.arrive(); } catch { unavailable(); }
    }, () => {});
  }

  toggle.addEventListener('click', () => {
    if (requested || armed) return prefer(false);
    prefer(true);
    start();
    arrive();
  });

  // A direct link or returning visitor may never see the opening dialog.
  // Wait for a click, tap or Return. Merely scrolling a page stays silent.
  function unlock(event: Event) {
    if (!armed || !event.isTrusted || document.querySelector('.entry-gate') ||
        (event.target as Element)?.closest?.('[data-sound-toggle], [data-replay-entry], [data-deck], [data-play], [data-stop], input, textarea, [contenteditable]')) return;
    start();
    arrive();
  }
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) unlock(event);
  }, true);

  function cue(click: boolean, element: HTMLElement) {
    const current = context;
    const now = performance.now();
    if (!enabled || !current || current.state !== 'running' || document.visibilityState !== 'visible' || voices.size >= 2 || now - lastCue < 110) return;
    lastCue = now;
    try {
      if (shore && !quiet()) {
        if (element.dataset.sky) {
          if (click) shore.light(element.dataset.sky);
          else lastCue = -Infinity;
          return;
        }
        const row = element.closest<HTMLElement>('.project-row');
        if (row && !click) {
          const index = [...document.querySelectorAll('.project-row')].indexOf(row);
          if (index >= 0) return shore.project(index);
        }
      }
      const oscillator = current.createOscillator();
      const gain = current.createGain();
      const voice = { oscillator, gain };
      voices.add(voice);
      const start = current.currentTime;
      const duration = click ? 0.14 : 0.095;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(click ? 440 : 620, start);
      oscillator.frequency.exponentialRampToValueAtTime(click ? 330 : 570, start + duration);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(click ? 0.022 : 0.014, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration - 0.01);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      oscillator.connect(gain);
      gain.connect(current.destination);
      oscillator.onended = () => {
        voices.delete(voice);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + duration);
    } catch { unavailable(); }
  }

  function control(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    const element = target.closest<HTMLElement>('a[href], button');
    if (!element || element.closest('.entry-gate, [data-sound-toggle], [data-deck], [data-play], [data-stop], [contenteditable="true"]') || element.matches(':disabled, [aria-disabled="true"]')) return null;
    return element;
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const element = control(event.target);
    if (element && !(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) cue(false, element);
  });
  document.addEventListener('focusin', event => {
    const element = control(event.target);
    if (element?.matches(':focus-visible')) cue(false, element);
  });
  document.addEventListener('click', event => {
    const element = control(event.target);
    if (element) cue(true, element);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') mute();
  });
  window.addEventListener('pagehide', mute);
  document.addEventListener('portfolio:ripple', event => {
    if (!enabled || !shore || quiet() || document.hidden || document.querySelector('.entry-gate')) return;
    const { x, tap } = (event as CustomEvent<{ x: number; tap: boolean }>).detail;
    try { shore.ripple(x, tap); } catch { unavailable(); }
  });
  return { get preferred() { return !muted; }, prefer, start, arrive };
}
