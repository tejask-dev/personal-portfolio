// A brief wash of water, then silence until the visitor touches the scene.
// Each sky uses a related pentatonic scale. The timeline has no audio loop.
const scales = {
  dawn: [294, 370, 440, 494, 587, 740],
  dusk: [220, 277, 330, 370, 440, 554],
  night: [165, 196, 247, 294, 330, 392],
};

export function shoreSound(context: AudioContext) {
  const voices = new Map<AudioScheduledSourceNode, AudioNode[]>();
  let water: AudioBuffer | undefined;
  let lastNote = -Infinity;
  let lastBand = -1;
  function scale() {
    const sky = document.body.dataset.light;
    return sky === 'dawn' || sky === 'night' ? scales[sky] : scales.dusk;
  }
  const clear = (source: AudioScheduledSourceNode) => {
    source.onended = null;
    source.disconnect();
    for (const node of voices.get(source) || []) node.disconnect();
    voices.delete(source);
  };
  function play(
    source: AudioScheduledSourceNode, start: number, duration: number, attack: number,
    volume: number, pan: number, filter?: BiquadFilterNode
  ) {
    const envelope = context.createGain();
    const balance = context.createStereoPanner?.();
    const path: AudioNode[] = [];
    if (filter) path.push(filter);
    path.push(envelope);
    if (balance) {
      balance.pan.value = pan;
      path.push(balance);
    }
    voices.set(source, path);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    if (filter) {
      // Foamy edge of the wave, followed by its slower withdrawal.
      envelope.gain.linearRampToValueAtTime(volume * 0.38, start + duration * 0.66);
    }
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration - 0.02);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    path.reduce<AudioNode>((from, to) => from.connect(to), source).connect(context.destination);
    source.onended = () => clear(source);
    source.start(start);
    source.stop(start + duration);
  }
  function bell(hz: number, pan: number, volume: number, delay = 0) {
    if (voices.size >= 5) return;
    const tone = context.createOscillator();
    const start = context.currentTime + delay;
    tone.type = 'sine';
    tone.frequency.setValueAtTime(hz * 1.035, start);
    tone.frequency.exponentialRampToValueAtTime(hz, start + 0.08);
    play(tone, start, 0.93, 0.018, volume, pan);
  }
  function wave(pan: number, delay: number, hz: number, volume: number) {
    if (!water) {
      water = context.createBuffer(1, Math.ceil(context.sampleRate * 3.6), context.sampleRate);
      const samples = water.getChannelData(0);
      let seed = 31;
      for (let i = 0; i < samples.length; i++) {
        seed = (seed * 16807) % 2147483647;
        samples[i] = seed / 1073741824 - 1;
      }
    }
    const source = context.createBufferSource();
    source.buffer = water;
    const start = context.currentTime + delay;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.62;
    filter.frequency.setValueAtTime(hz * 0.45, start);
    filter.frequency.exponentialRampToValueAtTime(hz, start + 1.05);
    filter.frequency.exponentialRampToValueAtTime(hz * 0.32, start + 3.5);
    play(source, start, 3.5, 0.83, volume, pan, filter);
  }
  return {
    arrive() {
      if (voices.size) return;
      const notes = scale();
      wave(-0.48, 0, 1050, 0.041);
      wave(0.46, 0.67, 690, 0.037);
      bell(notes[0], -0.21, 0.018, 0.13);
      bell(notes[2], 0.24, 0.013, 0.46);
    },
    light(sky: string) {
      const notes = sky === 'dawn' || sky === 'night' ? scales[sky] : scales.dusk;
      bell(notes[1], -0.18, 0.019);
      bell(notes[4], 0.25, 0.012, 0.115);
    },
    project(index: number) {
      bell(scale()[index % 6], (index - 2.5) / 6, 0.017);
    },
    ripple(x: number, tap: boolean) {
      const band = Math.max(0, Math.min(5, Math.floor(x * 6)));
      const now = performance.now();
      if (now - lastNote < (tap ? 245 : band === lastBand ? 1600 : 540)) return;
      lastBand = band;
      lastNote = now;
      bell(scale()[band] * 2, (x - 0.5) * 1.3, tap ? 0.018 : 0.011);
    },
    stop() {
      for (const source of voices.keys()) {
        try { source.stop(); } catch { /* Ended already. */ }
        clear(source);
      }
      water = undefined;
    },
  };
}
