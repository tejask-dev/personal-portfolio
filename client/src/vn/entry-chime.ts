type EntryAudio = { tick(): void; launch(): void; resolve(): void; transition(): void; stop(): void };
const silent: EntryAudio = { tick() {}, launch() {}, resolve() {}, transition() {}, stop() {} };
let active: EntryAudio | null = null;

// Run and the reading page share one gesture and device output. Standalone
// callers retain ownership of their own short-lived context.
export function createEntryAudio(shared?: { context: AudioContext; ready: Promise<void> }): EntryAudio {
  if (active) return active;
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio || document.visibilityState !== 'visible') return silent;
  let context: AudioContext;
  try { context = shared?.context ?? new Audio(); } catch { return silent; }
  const listeners = new AbortController();
  const voices = new Map<AudioScheduledSourceNode, AudioNode[]>();
  let master: GainNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;
  let stopped = false, ready = false, queuedLaunch = false;
  let launched = false, resolved = false, transitioned = false;
  let lastTick = -Infinity, tickIndex = 0;
  let resumeTimer: ReturnType<typeof setTimeout>, lifetime: ReturnType<typeof setTimeout>;
  const playable = () => ready && !stopped && context.state === 'running' && document.visibilityState === 'visible';

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(resumeTimer);
    clearTimeout(lifetime);
    listeners.abort();
    if (!shared) context.onstatechange = null;
    for (const [source, nodes] of voices) {
      source.onended = null;
      try { source.stop(); } catch { /* An ended source is already silent. */ }
      source.disconnect();
      for (const node of nodes) node.disconnect();
    }
    voices.clear();
    master?.disconnect();
    if (shared) {
      if (active === api) active = null;
      return;
    }
    const release = () => { if (context.state === 'closed' && active === api) active = null; };
    try { void context.close().then(release, release); } catch { release(); }
  }

  function startVoice(source: AudioScheduledSourceNode, duration: number, peak: number, attack: number, start: number, filter?: BiquadFilterNode) {
    const envelope = context.createGain();
    const nodes: AudioNode[] = filter ? [filter, envelope] : [envelope];
    voices.set(source, nodes);
    if (!master) {
      master = context.createGain();
      master.gain.value = 0.55;
      master.connect(context.destination);
    }
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration - 0.005);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    if (filter) { source.connect(filter); filter.connect(envelope); }
    else source.connect(envelope);
    envelope.connect(master);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
    source.start(start);
    source.stop(start + duration);
  }

  function tone(frequency: number, endFrequency: number, duration: number, peak: number, delay = 0) {
    if (!playable() || voices.size >= 6) return;
    try {
      const source = context.createOscillator();
      const start = context.currentTime + delay;
      source.type = 'sine';
      source.frequency.setValueAtTime(frequency, start);
      source.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      startVoice(source, duration, peak, 0.008, start);
    } catch { stop(); }
  }

  function noise(duration: number, peak: number, attack: number, frequency: number, endFrequency: number, q: number) {
    if (!playable() || voices.size >= 6) return;
    try {
      if (!noiseBuffer) {
        noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        let seed = 17;
        for (let i = 0; i < samples.length; i++) {
          seed = (seed * 16807) % 2147483647;
          samples[i] = seed / 2147483647 * 2 - 1;
        }
      }
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = context.createBiquadFilter();
      const start = context.currentTime;
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.setValueAtTime(frequency, start);
      filter.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      startVoice(source, duration, peak, attack, start, filter);
    } catch { stop(); }
  }

  function runLaunch() {
    tone(190, 70, 0.16, 0.08);
    noise(0.14, 0.04, 0.008, 1500, 600, 0.8);
  }

  const api: EntryAudio = {
    tick() {
      const now = performance.now();
      if (!playable() || voices.size >= 6 || now - lastTick < 45) return;
      lastTick = now;
      const frequency = [2800, 3600, 4400, 3200][tickIndex++ % 4];
      noise(0.03, 0.12, 0.002, frequency, frequency, 1.4);
    },
    launch() {
      if (stopped || launched) return;
      launched = true;
      if (!ready) queuedLaunch = true;
      else runLaunch();
    },
    resolve() {
      if (!playable() || resolved) return;
      resolved = true;
      [660, 990, 1320].forEach((frequency, index) => tone(frequency, frequency, 0.9, 0.035, index * 0.07));
    },
    transition() {
      if (!playable() || transitioned) return;
      transitioned = true;
      noise(0.7, 0.09, 0.14, 300, 3200, 0.8);
    },
    stop,
  };
  active = api;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
  }, { signal: listeners.signal });
  window.addEventListener('pagehide', stop, { signal: listeners.signal });
  resumeTimer = setTimeout(stop, 600);
  // The caller normally stops at the end of typing; this bounds a lost completion callback.
  lifetime = setTimeout(stop, 12_000);
  try {
    void (shared?.ready ?? context.resume()).then(() => {
      if (stopped) return;
      if (context.state !== 'running' || document.visibilityState !== 'visible') return stop();
      ready = true;
      clearTimeout(resumeTimer);
      if (!shared) context.onstatechange = () => { if (context.state !== 'running') stop(); };
      if (queuedLaunch) { queuedLaunch = false; runLaunch(); }
    }, stop);
  } catch { stop(); }
  return api;
}
