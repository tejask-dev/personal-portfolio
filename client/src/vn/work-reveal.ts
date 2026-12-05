/** Reading stays complete without this enhancement; only scrolling opts into reveals. */
export function initWorkReveal() {
  const items = [...document.querySelectorAll<HTMLElement>('.home-page .work-section > .section-heading, .home-page .work-section > .project-row')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!items.length || reduced.matches || document.body.dataset.motionVariant === 'static' || (location.hash && location.hash !== '#top') || typeof IntersectionObserver === 'undefined' || typeof Element.prototype.animate !== 'function') return;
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
  const reveal = (item: HTMLElement, animate: boolean) => {
    const wasPending = pending.delete(item);
    observer?.unobserve(item);
    item.classList.remove('work-reveal-pending');
    animations.get(item)?.cancel();
    animations.delete(item);
    if (!wasPending || !animate) return;
    const animation = item.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 800, easing: 'cubic-bezier(.22,1,.36,1)' });
    animations.set(item, animation);
    animation.onfinish = () => animations.delete(item);
  };
  try {
    observer = new IntersectionObserver(entries => {
      try {
        for (const entry of entries) if (entry.isIntersecting) reveal(entry.target as HTMLElement, true);
      } catch { finish(); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
    items.forEach(item => item.classList.add('work-reveal-pending'));
    const start = () => {
      if (started || document.documentElement.classList.contains('entry-open')) return;
      started = true;
      try { pending.forEach(item => observer!.observe(item)); } catch { finish(); }
    };
    const settleIfUnscrollable = () => {
      const root = document.documentElement;
      if (!root.classList.contains('entry-open') && root.scrollHeight <= root.clientHeight + 1) finish();
    };
    window.addEventListener('scroll', start, { passive: true, signal: events.signal });
    window.addEventListener('resize', settleIfUnscrollable, { signal: events.signal });
    document.addEventListener('portfolio:entry', settleIfUnscrollable, { signal: events.signal });
    document.addEventListener('focusin', event => {
      const item = (event.target as HTMLElement).closest<HTMLElement>('.project-row');
      if (item && items.includes(item)) reveal(item, false);
    }, { signal: events.signal });
    window.addEventListener('hashchange', finish, { signal: events.signal });
    window.addEventListener('pagehide', finish, { once: true, signal: events.signal });
    reduced.addEventListener('change', finish, { signal: events.signal });
    settleIfUnscrollable();
    if (scrollY > 0) start();
  } catch { finish(); }
}
