// Read the visitor's wall clock. No coordinates, time-zone lookup or IP request.
export function localLight(hour: number) {
  if (hour < 5 || hour >= 20) return 'night';
  return hour < 15 ? 'dawn' : 'dusk';
}

type Light = ReturnType<typeof localLight>;
const skies = ['dawn', 'dusk', 'night'] as const;
const isLight = (value: unknown): value is Light => skies.some((sky) => value === sky);
const key = 'vn:sky';

export function setupLight(panel: HTMLElement, still: () => boolean, refresh: () => void) {
  const sky = [...panel.querySelectorAll<HTMLButtonElement>('[data-sky]')];
  const auto = panel.querySelector<HTMLButtonElement>('.sky-auto')!;
  const status = panel.querySelector<HTMLElement>('.sky-status')!;
  const frame = panel.querySelector<HTMLElement>('.coast-frame')!;
  const readChoice = (): Light | undefined => {
    try {
      const value = sessionStorage.getItem(key);
      if (isLight(value)) return value;
    } catch {
      /* Local time works without storage. */
    }
  };
  const painting = (light: Light) => {
    const image = new Image(1672, 941);
    image.className = 'coast-art';
    image.alt = '';
    image.decoding = 'async';
    image.fetchPriority = 'high';
    image.src = `${import.meta.env.BASE_URL}portfolio/shore-${light}.avif`;
    return image;
  };
  let manual: Light | undefined = readChoice();
  let active: Light = manual ?? localLight(new Date().getHours());
  let loading: Light | undefined;
  let failedAuto: Light | undefined;
  let requested = 0;
  let fade: Animation | undefined;
  let timer = 0;

  // Choose before fetching. The no-script sunset is never downloaded alongside
  // a morning or night painting by a visitor with JavaScript enabled.
  let art = painting(active);
  const fallback = (event?: Event) => {
    if (event && event.currentTarget !== art) return;
    panel.classList.add('art-failed');
    art.src = `${import.meta.env.BASE_URL}portfolio/coast-scene.svg`;
    status.textContent = 'Showing the fallback coast. Pick a sky to retry.';
  };
  if (art.complete && !art.naturalWidth) fallback();
  else art.addEventListener('error', fallback, { once: true });
  frame.prepend(art);
  const mark = () => {
    document.body.dataset.light = active;
    auto.setAttribute('aria-pressed', String(!manual));
    for (const button of sky) button.setAttribute('aria-pressed', String(button.dataset.sky === active));
  };
  mark();

  const change = async (light: Light, pin: boolean) => {
    const id = ++requested;
    failedAuto = undefined;
    status.textContent = '';
    loading = undefined;
    panel.removeAttribute('aria-busy');
    if (light !== active || panel.classList.contains('art-failed')) {
      const next = painting(light);
      loading = light;
      panel.setAttribute('aria-busy', 'true');
      try {
        await next.decode();
      } catch {
        if (id === requested) {
          loading = undefined;
          if (!pin) failedAuto = light;
          panel.removeAttribute('aria-busy');
          status.textContent = 'That sky didn’t load. Try again.';
        }
        return;
      }
      if (id !== requested) return;
      loading = undefined;
      fade?.finish();
      panel.removeAttribute('aria-busy');
      panel.classList.remove('art-failed');
      const old = art;
      old.after(next);
      art = next;
      active = light;
      if (!still() && panel.dataset.motion === 'on' && next.animate) {
        fade = next.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: pin ? 760 : 1450,
          easing: 'ease-in-out',
        });
        fade.onfinish = () => old.remove();
      } else old.remove();
      refresh();
    }
    manual = pin ? light : undefined;
    try {
      if (manual) sessionStorage.setItem(key, manual);
      else sessionStorage.removeItem(key);
    } catch {
      /* Keep the choice in this document. */
    }
    mark();
  };

  // Re-read the clock on resume and minute boundaries. A sleeping phone,
  // clock change or travel across time zones must not leave the coast behind.
  const tick = () => {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const local = localLight(now.getHours());
    const time = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const minute = now.getMinutes();
    auto
      .querySelector('.clock-hour')
      ?.setAttribute('transform', `rotate(${(now.getHours() % 12) * 30 + minute / 2} 12 12)`);
    auto.querySelector('.clock-minute')?.setAttribute('transform', `rotate(${minute * 6} 12 12)`);
    auto.title = `Follow local time · ${time} · ${local} palette`;
    auto.setAttribute('aria-label', 'Auto, ' + auto.title);
    if (failedAuto !== local) failedAuto = undefined;
    if (!manual && !loading && active !== local && failedAuto !== local) void change(local, false);
    timer = window.setTimeout(tick, 60010 - (now.getTime() % 60000));
  };
  for (const button of sky)
    button.addEventListener('click', () => {
      if (isLight(button.dataset.sky)) void change(button.dataset.sky, true);
    });
  auto.addEventListener('click', () => void change(localLight(new Date().getHours()), false));
  document.addEventListener('visibilitychange', tick);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    if (still()) fade?.finish();
  });
  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
    fade?.finish();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      const choice = readChoice();
      void change(choice ?? localLight(new Date().getHours()), !!choice);
    }
    tick();
  });
  tick();
}
