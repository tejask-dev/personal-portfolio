/** Reading stays complete without this enhancement; scrolling or Work navigation starts reveals. */
export function initWorkReveal() {
  const items = [...document.querySelectorAll<HTMLElement>('.home-page .work-section > .section-heading, .home-page .work-section > .project-row')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!items.length || reduced.matches || document.body.dataset.motionVariant === 'static' || (location.hash && !['#top', '#work'].includes(location.hash)) || typeof IntersectionObserver === 'undefined' || typeof Element.prototype.animate !== 'function') return;
  const pending = new Set(items);
  const animations = new Map<HTMLElement, Animation>();
  const events = new AbortController();
  let observer: IntersectionObserver | undefined;
  let started = false;
  const finish = () => {
    observer?.disconnect();
    events.abort();
    items.forEach(item => item.classList.remove('work-reveal-pending'));
    animations.forEach(animation => animation.cancel());
    animations.clear();
    pending.clear();
  };
  const reveal = (item: HTMLElement, animate: boolean, delay = 0) => {
    const wasPending = pending.delete(item);
    observer?.unobserve(item);
    animations.get(item)?.cancel();
    animations.delete(item);
    if (!wasPending || !animate) {
      item.classList.remove('work-reveal-pending');
      return;
    }
    // Keep pointer targets disabled until the delayed entrance has finished.
    const animation = item.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 950, delay, fill: 'both', easing: 'cubic-bezier(.2,.65,.3,1)' });
    animations.set(item, animation);
    animation.onfinish = () => {
      item.classList.remove('work-reveal-pending');
      animation.cancel();
      animations.delete(item);
    };
  };
  try {
    observer = new IntersectionObserver(entries => {
      try {
        const entering = entries.filter(entry => entry.isIntersecting && pending.has(entry.target as HTMLElement))
          .sort((a, b) => items.indexOf(a.target as HTMLElement) - items.indexOf(b.target as HTMLElement));
        entering.forEach((entry, index) => reveal(entry.target as HTMLElement, true, Math.min(index * 120, 360)));
      } catch { finish(); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
    items.forEach(item => item.classList.add('work-reveal-pending'));
    const start = () => {
      if (started || document.documentElement.classList.contains('entry-open')) return;
      started = true;
      try { pending.forEach(item => observer!.observe(item)); } catch { finish(); }
    };
    const checkViewport = () => {
      const root = document.documentElement;
      if (root.classList.contains('entry-open')) return;
      if (root.scrollHeight <= root.clientHeight + 1) { finish(); return; }
      // On tall screens a whole project can be visible at rest. In that
      // case reveal just the visible rows, still observing the rest.
      if (!started && items[1]?.getBoundingClientRect().bottom <= root.clientHeight) start();
    };
    window.addEventListener('scroll', start, { passive: true, signal: events.signal });
    window.addEventListener('resize', checkViewport, { signal: events.signal });
    document.addEventListener('portfolio:entry', checkViewport, { signal: events.signal });
    document.addEventListener('focusin', event => {
      const item = (event.target as HTMLElement).closest<HTMLElement>('.project-row');
      if (item && items.includes(item)) reveal(item, false);
    }, { signal: events.signal });
    window.addEventListener('hashchange', () => location.hash === '#work' ? start() : finish(), { signal: events.signal });
    window.addEventListener('pagehide', finish, { once: true, signal: events.signal });
    reduced.addEventListener('change', finish, { signal: events.signal });
    checkViewport();
    if (scrollY > 0 || location.hash === '#work') start();
  } catch { finish(); }
}
