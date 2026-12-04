let activeStop: (() => void) | null = null;

export function playEntryChime(): () => void {
  if (activeStop) return activeStop;
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio || document.visibilityState !== 'visible') return () => {};
  let context: AudioContext;
  try { context = new Audio(); } catch { return () => {}; }
  const listeners = new AbortController();
  const voices: AudioScheduledSourceNode[] = [];
  let gain: GainNode | null = null;
  let tickGain: GainNode | null = null;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    listeners.abort();
    context.onstatechange = null;
    for (const voice of voices) {
      voice.onended = null;
      try { voice.stop(); } catch { /* An ended voice is already silent. */ }
      voice.disconnect();
    }
    gain?.disconnect();
    tickGain?.disconnect();
    const release = () => { if (activeStop === stop) activeStop = null; };
    try { void context.close().then(release, release); } catch { release(); }
  }

  activeStop = stop;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
  }, { signal: listeners.signal });
  window.addEventListener('pagehide', stop, { signal: listeners.signal });
  // A stalled browser audio device must not leave a pending context indefinitely.
  timer = setTimeout(stop, 1800);
  try {
    void context.resume().then(() => {
      if (stopped) return;
      if (context.state !== 'running' || document.visibilityState !== 'visible') return stop();
      try {
        gain = context.createGain();
        const start = context.currentTime;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.025, start + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
        gain.gain.linearRampToValueAtTime(0, start + 1.05);
        gain.connect(context.destination);
        const noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.012), context.sampleRate);
        const samples = noise.getChannelData(0);
        let seed = 7;
        for (let i = 0; i < samples.length; i++) {
          seed = (seed * 16807) % 2147483647;
          const phase = i / (samples.length - 1);
          samples[i] = (seed / 2147483647 * 2 - 1) * Math.sin(Math.PI * phase) * Math.exp(-5 * phase);
        }
        tickGain = context.createGain();
        tickGain.gain.value = 0.05;
        tickGain.connect(context.destination);
        for (const offset of [0.04, 0.12, 0.2, 0.31, 0.39, 0.49, 0.59, 0.72, 0.83, 0.94]) {
          const tick = context.createBufferSource();
          voices.push(tick);
          tick.buffer = noise;
          tick.connect(tickGain);
          tick.start(start + offset);
          tick.stop(start + offset + noise.duration);
        }
        let remaining = 3;
        for (const frequency of [196, 246.94, 293.66]) {
          const voice = context.createOscillator();
          voices.push(voice);
          voice.type = 'sine';
          voice.frequency.value = frequency;
          voice.connect(gain);
          voice.onended = () => { if (--remaining === 0) stop(); };
          voice.start(start);
          voice.stop(start + 1.06);
        }
        context.onstatechange = () => { if (context.state !== 'running') stop(); };
      } catch { stop(); }
    }, stop);
  } catch { stop(); }
  return stop;
}
