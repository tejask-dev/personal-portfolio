// An original 8-bar loop, 120 BPM, in sixteenth notes. The teaser can run
// the same score against OfflineAudioContext. All voices have finite tails.
export const sixteenth = .125;
export const steps = 128;
export const length = steps * sixteenth;
const changes = [
  [41, 57, 60, 64, 67], [45, 60, 64, 67, 71],
  [38, 57, 60, 64, 65], [43, 59, 62, 65, 69],
];
const melody = [
  [69, 72, 76, 74, 72], [71, 69, 67, 64, 67],
  [69, 72, 74, 76, 77], [76, 74, 72, 71, 69, 67],
];
const toHz = (key: number) => 440 * 2 ** ((key - 69) / 12);

export function groove(ctx: BaseAudioContext, destination: AudioNode, karaoke: boolean) {
  const bus = ctx.createGain();
  bus.gain.value = .55;
  bus.connect(destination);
  const layers = Array.from({ length: 3 }, () => {
    const channel = ctx.createGain();
    channel.connect(bus);
    return channel;
  });
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .13), ctx.sampleRate);
  const sample = noise.getChannelData(0);
  let seed = 13;
  for (let i = 0; i < sample.length; i++) {
    seed = (48271 * seed) % 2147483647;
    sample[i] = seed / 1073741824 - 1;
  }
  function tone(channel: number, time: number, hz: number, volume: number,
      sustain: number, type: OscillatorType = 'sine', slide?: number) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, time);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, time + .095);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + .007);
    env.gain.exponentialRampToValueAtTime(.0001, time + sustain);
    osc.connect(env).connect(layers[channel]);
    osc.start(time);
    osc.stop(time + sustain + .005);
  }
  function brush(time: number, open: boolean, snare: boolean) {
    const src = ctx.createBufferSource(), env = ctx.createGain(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    filter.type = 'highpass';
    filter.frequency.value = snare ? 2100 : 7600;
    const end = time + (snare ? .125 : open ? .094 : .036);
    env.gain.setValueAtTime(snare ? .13 : open ? .098 : .04, time);
    env.gain.exponentialRampToValueAtTime(.0001, end);
    src.connect(filter).connect(env).connect(layers[0]);
    src.start(time);
    src.stop(end);
  }
  function step(n: number, time: number) {
    const bar = Math.floor(n / 16), tick = n % 16, part = Math.floor(bar / 2) % 4;
    const [root, ...chord] = changes[part];
    const swing = time + (tick % 2 ? .017 : 0);
    if (!(tick % (karaoke ? 8 : 4))) tone(0, time, 135, .56, .4, 'sine', 46);
    if (tick === 4 || tick === 12) {
      brush(time, true, true);
      tone(0, time, 195, .096, .14, 'triangle', 140);
    }
    if (!(tick % 2) || (!karaoke && tick === 15)) brush(swing, tick % 4 === 2, false);
    if ([0, 3, 6, 10, 12, 14].includes(tick)) {
      const f = toHz(root + (tick === 6 ? 12 : tick === 14 ? 7 : 0));
      tone(1, swing, f, .27, .47);
      tone(1, swing, f * 2, .055, .31, 'triangle');
    }
    if ([0, 6, 11].includes(tick)) {
      for (const [i, note] of chord.entries()) {
        const f = toHz(note);
        tone(2, swing + i * .012, f, .085, tick ? .7 : 1.46);
        tone(2, swing + i * .012, f * 1.996, .016, .36);
      }
    }
    const note = melody[part][[0, 4, 8, 13, 18, 22].indexOf(n % 32)];
    if (note && (karaoke || bar >= 4)) {
      tone(2, swing, toHz(note), .108, .88);
      tone(2, swing, toHz(note) * 2.003, .032, .34);
    }
  }
  return {
    step,
    mix(i: number, on: boolean) {
      layers[i].gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .009);
    },
    stop() { bus.disconnect(); },
  };
}
