// Executed inside a blank page, separate from the browser playing the demo.
// No tab audio, inputs, remote samples or microphone access. Use the same
// instruments as the record on /life, with transitions scored to the edit.
export async function renderScore() {
  const sr = 48000;
  const ctx = new OfflineAudioContext(2, 30 * sr, sr);
  const master = ctx.createGain();
  master.gain.setValueAtTime(.85, 0);
  master.gain.setValueAtTime(.85, 28.25);
  master.gain.linearRampToValueAtTime(0, 29.99);
  master.connect(ctx.destination);
  const pan = position => {
    const node = ctx.createStereoPanner();
    node.pan.value = position;
    node.connect(master);
    return node;
  };
  const left = pan(-.44), right = pan(.44);
  const bed = ctx.createGain();
  bed.gain.value = .86;
  bed.connect(master);
  const repeat = ctx.createDelay();
  const echo = ctx.createGain();
  repeat.delayTime.value = .375;
  echo.gain.value = .21;
  bed.connect(repeat).connect(echo).connect(right);

  function chime(time, freq, amount, length, bus, end = freq) {
    const voice = ctx.createOscillator(), env = ctx.createGain();
    voice.frequency.setValueAtTime(freq, time);
    voice.frequency.exponentialRampToValueAtTime(end, time + length * .42);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(amount, time + Math.min(.014, length / 8));
    env.gain.exponentialRampToValueAtTime(.00002, time + length);
    voice.connect(env).connect(bus);
    voice.start(time);
    voice.stop(time + length + .01);
  }
  const noise = ctx.createBuffer(2, sr * 4, sr);
  let seed = 704;
  for (let i = 0; i < 2; i++) {
    const data = noise.getChannelData(i);
    for (let j = 0; j < data.length; j++) {
      seed = 48271 * seed % 2147483647;
      data[j] = seed / 1073741824 - 1;
    }
  }
  function swell(time, duration, volume, high, bus) {
    const source = ctx.createBufferSource(), env = ctx.createGain(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = .48;
    const peak = time + duration * .44;
    filter.frequency.setValueAtTime(high * .2, time);
    filter.frequency.exponentialRampToValueAtTime(high, peak);
    filter.frequency.exponentialRampToValueAtTime(high * .36, time + duration);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, peak);
    env.gain.exponentialRampToValueAtTime(.0001, time + duration);
    source.connect(filter).connect(env).connect(bus);
    source.start(time);
    source.stop(time + duration);
  }
  // Type, then resolve the opening chord into the shore.
  swell(0, 3.8, .09, 1100, master);
  for (let i = 0; i < 28; i++) {
    const t = .08 + i * .078 + (i % 3) * .011;
    swell(t, .047, .055, 2900, i % 2 ? left : right);
    chime(t, 490 + i % 3 * 80, .028, .046, bed, 172);
  }
  [174.61, 220, 261.63, 329.63, 392].forEach((f, i) => {
    chime(.03 + i * .18, f, .083, 3.6, i % 2 ? left : right);
    chime(2.5 + i * .08, 2 * f, .095, 1.8, bed);
  });
  [3.55, 7.58, 9.7, 12.15, 17.82, 22.68, 26.48].forEach(t => swell(t, 1.18, .064, 1450, master));
  // Follow the two passes. The far side of the planet is briefly quiet.
  swell(13.88, 1.12, .10, 1680, right);
  swell(14.94, 1.2, .11, 1080, left);
  swell(15.49, .87, .07, 1420, right);
  // The eight bars behind the globe and gym come from the actual record.
  const first = track.groove(ctx, bed, false), second = track.groove(ctx, bed, true);
  for (let n = 0; n < track.steps; n++) first.step(n, 4 + n * track.sixteenth);
  for (let n = 0; n < 56; n++) second.step(n, 20 + n * track.sixteenth);
  [10.95, 13.9, 16.14, 16.96, 23.55, 24.8, 26.05].forEach((t, i) => {
    const bus = i % 2 ? left : right;
    chime(t, [880, 660, 880, 784, 880, 660, 784][i], .081, .55, bus);
    swell(t, .09, .085, 3100, bus);
  });
  for (const t of [19, 20.4, 21.75]) {
    chime(t, 170, .22, .28, bed, 59);
    chime(t + .74, 880, .064, .29, right);
    swell(t + .74, .15, .095, 1750, left);
  }
  swell(26.6, 3.4, .075, 700, master);
  [130.81, 196, 246.94, 329.63, 392, 587.33, 659.25].forEach((f, i) =>
    chime(27 + i * .078, f, .115, 3.1, i % 2 ? right : left));
  const stereo = await ctx.startRendering();
  const out = new Int16Array(stereo.length * 2);
  for (let j = 0; j < 2; j++) {
    const samples = stereo.getChannelData(j);
    for (let i = 0; i < samples.length; i++) out[2 * i + j] = 32767 * Math.tanh(samples[i] * 1.3);
  }
  const bytes = new Uint8Array(out.buffer);
  let result = '';
  for (let i = 0; i < bytes.length; i += 24576) result += String.fromCharCode(...bytes.subarray(i, i + 24576));
  return btoa(result);
}
