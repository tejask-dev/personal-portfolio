import { initLetterArt } from './letter-art';
import { setupLight } from './shore-clock';

export function initAtmosphere() {
  const panel = document.querySelector<HTMLElement>('.scenery');
  const scene = document.querySelector<HTMLElement>('.coast-scene');
  const button = document.querySelector<HTMLButtonElement>('.scene-toggle');
  const filmButton = document.querySelector<HTMLButtonElement>('[data-film-toggle]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const still = () => reduced.matches || document.body.dataset.motionVariant === 'static';
  let explicitlyPaused = false;
  let letters: ReturnType<typeof initLetterArt>;
  if (panel) setupLight(panel, still, () => letters?.refresh());
  letters = initLetterArt(still, () => explicitlyPaused);
  if (!panel || !scene || !button) return;
  panel.querySelector<HTMLElement>('.scene-tools')!.hidden = false;
  let onscreen = true;
  let atContact = false;
  const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  let paused = !pointer.matches || saveData;
  let film: HTMLVideoElement | undefined;
  let filmFailed = false;
  const filmError = () => {
    filmFailed = true;
    film?.remove();
    if (filmButton) filmButton.hidden = true;
  };
  let frame = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  const resting = () => paused || still() || document.hidden || !onscreen;
  const entry = () => ['ready', 'leaving'].includes(document.body.dataset.entryState || '');
  let entrance: Animation | undefined;
  const stop = () => {
    cancelAnimationFrame(frame); frame = 0;
    x = y = targetX = targetY = 0;
    scene.style.setProperty('--coast-x', '0px');
    scene.style.setProperty('--coast-y', '0px');
  };
  const sync = () => {
    document.body.dataset.coastState = still() ? 'reduced' : paused || document.hidden ? 'paused' : 'running';
    panel.dataset.motion = resting() ? 'off' : 'on';
    letters?.sync();
    button.textContent = still() ? 'Still scenery' : paused ? 'Play scenery' : 'Pause scenery';
    button.title = button.textContent;
    button.setAttribute('aria-label', button.textContent);
    button.hidden = still();
    button.disabled = still();
    if (resting()) { stop(); entrance?.cancel(); }
    if (filmButton) {
      filmButton.hidden = still() || filmFailed;
      filmButton.textContent = paused ? 'Play film' : 'Pause film';
    }
    if (paused || still() || document.hidden || entry() || !atContact) film?.pause();
    else if (!filmFailed) {
      if (!film) {
        film = document.createElement('video');
        film.className = 'coast-film';
        film.muted = true; film.loop = true; film.playsInline = true;
        film.setAttribute('aria-hidden', 'true');
        film.src = `${import.meta.env.BASE_URL}portfolio/coastal-dusk-loop.mp4`;
        film.addEventListener('error', filmError, { once: true });
        film.addEventListener('playing', () => {
          if (entry() || paused || still() || document.hidden || !atContact) film?.pause();
          else film?.classList.add('is-ready');
        });
        // The original Higgsfield film is the closing shot behind the contact details.
        document.body.prepend(film);
      }
      if (film.paused) void film.play().catch(error => {
        if (error.name !== 'AbortError') filmError();
      });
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
  const playPause = () => { paused = !paused; explicitlyPaused = paused; sync(); };
  button.addEventListener('click', playPause);
  filmButton?.addEventListener('click', playPause);
  let observer: IntersectionObserver | undefined;
  try {
    const contact = document.querySelector('.home-page #contact');
    observer = new IntersectionObserver(entries => {
      for (const info of entries) {
        if (info.target === panel) onscreen = info.isIntersecting;
        if (info.target === contact) atContact = info.isIntersecting;
      }
      sync();
    });
    observer.observe(panel);
    if (contact) observer.observe(contact);
  } catch {
    // Keep the poster when visibility tracking is unsupported or broken.
    observer?.disconnect();
    filmFailed = true;
  }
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
  if (!entry() && !still() && !document.hidden && typeof Element.prototype.animate === 'function') {
    entrance = document.querySelector('.opening')?.animate([{ opacity: .15, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}
