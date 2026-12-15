import type { initSound } from '../sound';
import { travel } from './travel';

export function openJournal(root: HTMLElement, sound: ReturnType<typeof initSound>) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.body.dataset.motionVariant === 'static';
  const chapters = [...root.querySelectorAll<HTMLElement>('.life-chapter')];
  const heads = chapters.map(chapter => chapter.querySelector<HTMLElement>('header')!);
  const links = [...root.querySelectorAll<HTMLAnchorElement>('.life-nav a[href^="#"]')];
  travel(chapters[0], still);
  type Stop = () => void;
  let stopRep: Stop | undefined, pauseMusic: Stop | undefined;
  // Don't ask someone who only spins the globe to download the gym or
  // synthesizer. Start on approach, on a deep link, or from the keyboard.
  const pendingStops = new Set<number>();
  function prepare(i: number) {
    if (!i || pendingStops.has(i)) return;
    pendingStops.add(i);
    const ready = i === 1 ?
      import('./iron').then(module => { stopRep = module.training(chapters[1], still); }) :
      import('./record').then(module => { pauseMusic = module.record(chapters[2], sound, still); });
    void ready.catch(() => {
      const note = document.createElement('p');
      note.className = 'life-hint';
      note.textContent = 'The interactive part couldn’t load. Refresh to try again.';
      chapters[i].querySelector('.life-action')!.append(note);
      chapters[i].classList.add('art-offline');
    });
  }
  root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    const i = heads.findIndex(head => link.hash === '#' + head.id);
    if (i <= 0) return;
    for (const event of ['pointerenter', 'focus', 'click']) link.addEventListener(event, () => prepare(i));
  });
  let previous = -1;
  let pending = 0;
  function follow() {
    pending = 0;
    // Follow the reading position, including native hash changes, browser
    // history and keyboard navigation. Never take over scrolling.
    let index = 0;
    for (let i = 1; i < heads.length; i++) {
      const top = heads[i].getBoundingClientRect().top;
      if (top < innerHeight * .58) index = i;
      if (top < innerHeight + 48) prepare(i);
    }
    if (previous === index) return;
    if (previous === 1) stopRep?.();
    if (previous === 2) pauseMusic?.();
    chapters.forEach((chapter, i) => {
      chapter.classList.toggle('in-view', i === index);
      if (i === index) links[i].setAttribute('aria-current', 'location');
      else links[i].removeAttribute('aria-current');
    });
    root.dataset.scene = chapters[index].dataset.chapter;
    previous = index;
  }
  const schedule = () => { if (!pending) pending = requestAnimationFrame(follow); };
  follow();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('hashchange', schedule);
  if (typeof ResizeObserver === 'function') new ResizeObserver(schedule).observe(root);
  const pause = () => { pauseMusic?.(); stopRep?.(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
}
