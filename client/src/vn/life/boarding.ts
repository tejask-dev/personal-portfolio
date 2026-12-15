// This is an ordinary cross-document link. Its only handoff is one short-lived
// position in this tab. Navigation never waits on animation, JS or a map fetch.
const key = 'vn:ticket';
const load = () => import('./flight');
const motion = '(prefers-reduced-motion: reduce), (forced-colors: active)';

function departure(ticket: HTMLAnchorElement, quiet: MediaQueryList) {
  const plane = ticket.querySelector<SVGSVGElement>('.ticket-stub svg')!;
  const warm = () => { if (!quiet.matches) void load().catch(() => {}); };
  for (const event of ['pointerenter', 'focus', 'pointerdown']) {
    ticket.addEventListener(event, warm, { once: true });
  }
  ticket.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || ticket.target || quiet.matches) return;
    const rect = plane.getBoundingClientRect();
    try {
      sessionStorage.setItem(key, JSON.stringify([Date.now(), (rect.x + rect.width / 2) / innerWidth,
        (rect.y + rect.height / 2) / innerHeight]));
    } catch { return; }
    // Keep the departing snapshot from showing a second plane. A restored
    // document must always have its ink back, including on a BFCache return.
    plane.style.visibility = 'hidden';
    const restore = () => { plane.style.removeProperty('visibility'); };
    window.addEventListener('pageshow', restore, { once: true });
    setTimeout(restore, 750);
  });
}

export function boardFlight(journal: HTMLElement | null) {
  const ticket = document.querySelector<HTMLAnchorElement>('.life-ticket');
  const quiet = matchMedia(motion);
  if (ticket && document.body.dataset.motionVariant !== 'static') departure(ticket, quiet);
  if (!journal) return;
  try {
    const saved = sessionStorage.getItem(key);
    if (!saved) return;
    sessionStorage.removeItem(key);
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    // On a cold load the server-rendered journal may already be in use.
    // Allow one paint notification at startup, never cover settled content.
    const painted = performance.getEntriesByType('paint').find(entry => entry.name === 'first-contentful-paint');
    const [time, x, y] = JSON.parse(saved);
    // Some clocks continue across documents and expose no navigation start.
    // In that case the pass click is the only trustworthy time reference.
    const sinceNavigation = nav ? performance.now() - nav.startTime : Date.now() - time;
    if (painted ? performance.now() - painted.startTime > 80 : sinceNavigation > 700) return;
    if (quiet.matches || document.body.dataset.motionVariant === 'static' || document.hidden ||
        (nav && nav.type !== 'navigate') || location.hash || !document.referrer ||
        new URL(document.referrer).origin !== location.origin ||
        ![time, x, y].every(Number.isFinite) || Math.abs(Date.now() - time) > 5000) return;

    const layer = document.createElement('div');
    layer.dataset.takeoff = String(performance.now());
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    document.body.append(layer);
    const controller = new AbortController();
    const { signal } = controller;
    const finish = () => { controller.abort(); layer.remove(); };
    // The new page owns all input, even mid-flight. A wheel, Tab or a tap
    // dismisses the illustration without swallowing that same interaction.
    for (const event of ['wheel', 'pointerdown', 'keydown', 'click', 'touchstart', 'pagehide', 'hashchange']) {
      window.addEventListener(event, finish, { capture: true, passive: true, signal });
    }
    // Mobile browsers can emit a redundant resize/pageshow at first paint.
    const width = innerWidth, height = innerHeight;
    window.addEventListener('resize', () => {
      if (innerWidth !== width || innerHeight !== height) finish();
    }, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, { signal });
    quiet.addEventListener('change', finish, { signal });
    // A slow optional import must never leave an invisible reading page.
    let timeout = window.setTimeout(finish, 450);
    signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    void load().then(({ fly }) => {
      if (signal.aborted) return;
      clearTimeout(timeout);
      timeout = window.setTimeout(finish, 2900 - (performance.now() - Number(layer.dataset.takeoff)));
      fly(layer, x, y, finish);
    }).catch(finish);
  } catch { /* A disabled store or an invalid marker leaves the journal usable. */ }
}
