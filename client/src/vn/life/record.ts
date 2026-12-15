import type { initSound } from '../sound';
import { groove, length, sixteenth, steps } from './score';

export function record(chapter: HTMLElement, sound: ReturnType<typeof initSound>, still: () => boolean) {
  const audio = document.querySelector<HTMLButtonElement>('[data-sound-toggle]')!;
  const control = chapter.querySelector<HTMLElement>('[data-deck]')!;
  const flip = [...control.querySelectorAll<HTMLButtonElement>('[data-choice]')];
  const parts = [...control.querySelectorAll<HTMLButtonElement>('[data-track]')];
  const button = control.querySelector<HTMLButtonElement>('[data-groove]')!;
  const silent = control.querySelector<HTMLButtonElement>('[data-silent]')!;
  const clock = control.querySelector('time')!;
  const status = control.querySelector('.deck-status')!;
  const lines = [...control.querySelectorAll('.lyric-sheet span')];
  const disc = chapter.querySelector<HTMLElement>('.vinyl')!;
  const label = disc.querySelector('.record-label span')!;
  let karaoke = false;
  let playing = false;
  let offset = 0;
  let elapsed = 0;
  let timer = 0;
  let output: ReturnType<typeof groove> | undefined;
  let scheduled = 0;
  let activeTime = -1;
  let currentLine = -1;
  let audible = audio.getAttribute('aria-pressed') === 'true';
  function sync() {
    const allOff = !karaoke && parts.every(part => part.getAttribute('aria-pressed') === 'false');
    button.textContent = playing ? 'Pause' : elapsed >= length ? 'Replay' : elapsed ? 'Resume' : karaoke ? 'Start karaoke' : 'Play record';
    silent.textContent = audible ? 'Mute' : 'Unmute';
    silent.disabled = audio.disabled;
    status.textContent = audio.disabled ? 'Audio unavailable. You can still follow the lyrics.' :
      allOff ? 'All parts are off. Pick a part to bring it back.' :
      !audible ? 'Sound is off. Follow the beat visually.' : '';
    chapter.classList.toggle('playing', playing);
  }
  function paint() {
    if (!still()) disc.style.setProperty('--angle', elapsed * 70 + 'deg');
    const second = Math.floor(elapsed);
    if (activeTime !== second) {
      activeTime = second;
      clock.textContent = '0:' + String(second).padStart(2, '0') + ' / 0:16';
    }
    const index = karaoke && elapsed < length && (playing || elapsed > 0) ? Math.floor(elapsed / (length / lines.length)) : -1;
    if (index !== currentLine) {
      currentLine = index;
      lines.forEach((line, i) => line.classList.toggle('sung', i === index));
    }
    if (index >= 0 && !still()) lines[index].setAttribute('style', '--beat:' + (elapsed % 4) * 25 + '%');
  }
  function stop(reset = false) {
    playing = false;
    clearInterval(timer);
    output?.stop();
    output = undefined;
    if (reset) elapsed = 0;
    paint();
    sync();
  }
  function tick() {
    elapsed = Math.min(length, performance.now() / 1000 - offset);
    if (elapsed >= length) return stop();
    paint();
    if (!audible || !sound) return;
    const audioClock = sound.start()?.context;
    if (audioClock?.state !== 'running') return;
    if (!output) {
      output = groove(audioClock, audioClock.destination, karaoke);
      scheduled = Math.floor(elapsed / sixteenth);
      if (!karaoke) parts.forEach((part, i) => output!.mix(i, part.getAttribute('aria-pressed') === 'true'));
    }
    // Audio scheduling is ahead of display refresh. A slow frame can't
    // bunch up missed beats or keep playing after this chapter is left.
    scheduled = Math.max(scheduled, Math.floor(elapsed / sixteenth));
    while (scheduled < steps && scheduled * sixteenth < elapsed + .16) {
      output.step(scheduled, audioClock.currentTime + Math.max(0, scheduled * sixteenth - elapsed));
      scheduled++;
    }
  }
  function play() {
    if (playing) return stop();
    if (elapsed === length) elapsed = 0;
    // An explicit Play can start music without motion. It never overrides mute.
    if (sound?.preferred) sound.start();
    playing = true;
    offset = performance.now() / 1000 - elapsed;
    sync();
    tick();
    timer = window.setInterval(tick, 1000 / 40);
  }

  for (const side of flip) side.addEventListener('click', () => {
    const isB = side.dataset.choice === 'karaoke';
    if (karaoke === isB) return;
    karaoke = isB;
    stop(true);
    flip.forEach(el => el.setAttribute('aria-pressed', String(el === side)));
    chapter.classList.toggle('karaoke', karaoke);
    control.querySelector<HTMLElement>('.deck-mix')!.hidden = karaoke;
    control.querySelector<HTMLElement>('.deck-lyrics')!.hidden = !karaoke;
    label.textContent = karaoke ? 'Side B' : 'Side A';
    if (!still() && disc.animate) disc.animate([{ transform: 'rotateY(-88deg)' }, { transform: 'rotateY(0deg)' }], { duration: 520, easing: 'ease-out' });
  });
  parts.forEach((part, i) => part.addEventListener('click', () => {
    const on = part.getAttribute('aria-pressed') !== 'true';
    part.setAttribute('aria-pressed', String(on));
    output?.mix(i, on);
    sync();
  }));
  silent.addEventListener('click', () => audio.click());
  chapter.closest('.life')!.addEventListener('life:sound', event => {
    audible = (event as CustomEvent<boolean>).detail;
    if (!audible) { output?.stop(); output = undefined; }
    sync();
  });
  button.addEventListener('click', play);
  disc.addEventListener('click', play);
  chapter.querySelector<HTMLElement>('.life-static')!.hidden = true;
  control.hidden = false;
  paint();
  sync();
  return () => { if (playing) stop(); };
}
