/** Original coastal illustration. Pointer motion settles; the still artwork is useful without JS. */
export function initAtmosphere() {
  if (!document.querySelector('.home-page') || document.querySelector('.coast-scene')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const scene = document.createElement('div');
  scene.className = 'coast-scene';
  scene.setAttribute('aria-hidden', 'true');
  const art = document.createElement('img');
  art.className = 'coast-art';
  art.alt = '';
  art.src = `${import.meta.env.BASE_URL}portfolio/coastal-dusk-poster.jpg`;
  art.addEventListener('error', () => { art.src = `${import.meta.env.BASE_URL}portfolio/coast-scene.svg`; }, { once: true });
  scene.append(art);
  for (const name of ['coast-glow', 'coast-grain']) {
    const layer = document.createElement('div');
    layer.className = name;
    scene.append(layer);
  }
  document.body.prepend(scene);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scene-toggle';
  document.body.append(button);
  const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  let paused = !pointer.matches || saveData;
  let film: HTMLVideoElement | undefined;
  let filmFailed = false;
  let frame = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  const still = () => reduced.matches || document.body.dataset.motionVariant === 'static';
  const resting = () => paused || still() || document.hidden || ['ready', 'leaving'].includes(document.body.dataset.entryState || '');
  let entrance: Animation | undefined;
  const stop = () => {
    cancelAnimationFrame(frame); frame = 0;
    x = y = targetX = targetY = 0;
    scene.style.setProperty('--coast-x', '0px');
    scene.style.setProperty('--coast-y', '0px');
  };
  const sync = () => {
    document.body.dataset.coastState = still() ? 'reduced' : resting() ? 'paused' : 'running';
    button.textContent = still() ? 'Still scenery' : paused ? 'Play scenery' : 'Pause scenery';
    button.hidden = still();
    button.disabled = still();
    if (resting()) { stop(); entrance?.cancel(); film?.pause(); }
    else if (!filmFailed) {
      if (!film) {
        film = document.createElement('video');
        film.className = 'coast-film';
        film.muted = true; film.loop = true; film.playsInline = true;
        film.setAttribute('aria-hidden', 'true');
        film.src = `${import.meta.env.BASE_URL}portfolio/coastal-dusk-loop.mp4`;
        const failed = () => { filmFailed = true; film?.remove(); };
        film.addEventListener('error', failed, { once: true });
        film.addEventListener('playing', () => { if (resting()) film?.pause(); else film?.classList.add('is-ready'); });
        scene.append(film);
      }
      if (film.paused) film.play().then(() => { if (resting()) film?.pause(); }).catch(() => { filmFailed = true; film?.remove(); });
    }
  };
  const tick = () => {
    if (resting()) { sync(); return; }
    x += (targetX - x) * .065; y += (targetY - y) * .065;
    scene.style.setProperty('--coast-x', `${x.toFixed(2)}px`);
    scene.style.setProperty('--coast-y', `${y.toFixed(2)}px`);
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .02) frame = requestAnimationFrame(tick);
    else frame = 0;
  };
  const move = (event: PointerEvent) => {
    if (resting() || !pointer.matches || event.pointerType !== 'mouse') return;
    targetX = (event.clientX / innerWidth - .5) * -12;
    targetY = (event.clientY / innerHeight - .5) * -8;
    if (!frame) frame = requestAnimationFrame(tick);
  };
  button.addEventListener('click', () => { paused = !paused; sync(); });
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    targetX = targetY = 0;
    if (!frame && !resting()) frame = requestAnimationFrame(tick);
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:entry', sync);
  reduced.addEventListener('change', sync);
  window.addEventListener('pagehide', () => { stop(); entrance?.cancel(); film?.pause(); });
  window.addEventListener('pageshow', sync);
  sync();
  // The resting page is visible even if animation support is unavailable.
  if (!still() && !document.hidden && typeof Element.prototype.animate === 'function') {
    entrance = document.querySelector('.opening')?.animate([{ opacity: .15, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}
