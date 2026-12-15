type SoundWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function initSound() {
  const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
  if (!toggle || toggle.dataset.soundReady !== undefined) return;
  toggle.dataset.soundReady = '';
  toggle.hidden = false;
  const Audio = window.AudioContext ?? (window as SoundWindow).webkitAudioContext;
  let context: AudioContext | null = null;
  let requested = false;
  let enabled = false;
  let generation = 0;
  let lastCue = -Infinity;
  const voices = new Set<{ oscillator: OscillatorNode; gain: GainNode }>();

  function sync() {
    toggle!.setAttribute('aria-pressed', String(enabled));
    toggle!.querySelector('span')!.textContent = enabled ? 'Sound on' : 'Sound off';
    toggle!.setAttribute('aria-label', `${toggle!.textContent}: interface sound`);
    toggle!.title = requested && !enabled ? 'Enabling interface sound' : 'Optional sounds for links and buttons';
  }

  function mute() {
    generation++;
    requested = enabled = false;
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

  toggle.addEventListener('click', () => {
    if (requested) return mute();
    if (document.visibilityState !== 'visible') return;
    requested = true;
    const attempt = ++generation;
    try {
      // The context and its resume both originate in this explicit button gesture.
      const current = context = new Audio();
      sync();
      current.onstatechange = () => {
        if (context === current && enabled && current.state !== 'running') mute();
      };
      void current.resume().then(() => {
        if (generation !== attempt || context !== current) return;
        if (current.state !== 'running' || document.visibilityState !== 'visible') return unavailable();
        enabled = true;
        sync();
      }, () => {
        if (generation === attempt) unavailable();
      });
    } catch { unavailable(); }
  });

  function cue(click: boolean) {
    const current = context;
    const now = performance.now();
    if (!enabled || !current || current.state !== 'running' || document.visibilityState !== 'visible' || voices.size >= 2 || now - lastCue < 110) return;
    lastCue = now;
    try {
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
    if (!element || element.closest('[data-sound-toggle], [data-play], [data-stop], [contenteditable="true"]') || element.matches(':disabled, [aria-disabled="true"]')) return null;
    return element;
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const element = control(event.target);
    if (element && !(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) cue(false);
  });
  document.addEventListener('focusin', event => {
    if (control(event.target)?.matches(':focus-visible')) cue(false);
  });
  document.addEventListener('click', event => {
    if (control(event.target)) cue(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') mute();
  });
  window.addEventListener('pagehide', mute);
}
