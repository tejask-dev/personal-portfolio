import snapshots from '../data/github.json';

type Calendar = { year: number; counts: number[] };
const day = 86400000;
const dateLabel = new Intl.DateTimeFormat('en-CA', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const countText = (n: number) => n.toLocaleString('en-CA') + (n === 1 ? ' contribution' : ' contributions');

function validCalendar(entry: Calendar): boolean {
  if (!entry || !Number.isInteger(entry.year) || entry.year < 2025 || entry.year > 9999) return false;
  const maxDays = (Date.UTC(entry.year + 1, 0) - Date.UTC(entry.year, 0)) / day;
  return (
    Array.isArray(entry.counts) &&
    entry.counts.length > 0 &&
    entry.counts.length <= maxDays &&
    entry.counts.every((n) => Number.isSafeInteger(n) && n >= 0 && n < 1000000)
  );
}

export function initContributions() {
  const section = document.getElementById('github');
  if (!section) return;
  const modes = section.querySelector<HTMLElement>('.git-modes')!;
  const signature = section.querySelector<SVGSVGElement>('.pixel-name')!;
  const lamp = signature.querySelector('#signature-lamp')!;
  const activity = section.querySelector<HTMLElement>('.activity')!;
  const grid = section.querySelector<HTMLElement>('.calendar')!;
  const footer = section.querySelector<HTMLElement>('.git-footer')!;
  const summary = footer.querySelector<HTMLElement>('.git-total')!;
  const detail = footer.querySelector<HTMLElement>('.git-day')!;
  const prev = section.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = section.querySelector<HTMLButtonElement>('[data-next]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const data = new Map<string, Calendar>();
  let selected = 'signature';
  let index = 0;
  let current = data.get(selected);
  const add = (entry: Calendar) => {
    const year = String(entry.year);
    if (!data.has(year)) {
      const option = document.createElement('button');
      option.type = 'button';
      option.dataset.view = year;
      option.textContent = year;
      option.setAttribute('aria-label', 'GitHub contributions in ' + year);
      option.setAttribute('aria-pressed', 'false');
      modes.children[0].after(option);
    }
    data.set(year, entry);
  };
  snapshots.forEach(add);
  modes.hidden = false;
  const clear = () => {
    if (document.activeElement === grid || (document.activeElement && footer.contains(document.activeElement)))
      return;
    grid.querySelector('.is-day')?.classList.remove('is-day');
    detail.textContent = 'Select a day';
  };
  const inspect = (target: number) => {
    if (!current) return;
    const { year, counts } = current;
    index = Math.min(counts.length - 1, Math.max(0, target));
    const date = dateLabel.format(Date.UTC(year, 0, 1) + index * day);
    const label = date + ' · ' + countText(counts[index]);
    grid.querySelector('.is-day')?.classList.remove('is-day');
    grid.children[index].classList.add('is-day');
    prev.disabled = !index;
    next.disabled = index === counts.length - 1;
    detail.textContent = label;
    grid.setAttribute('aria-valuenow', String(index));
    grid.setAttribute('aria-valuetext', year + ' · ' + label);
  };
  const show = (view: string) => {
    if (view !== 'signature' && !data.has(view)) return;
    selected = view;
    current = data.get(view);
    for (const option of modes.querySelectorAll('button')) {
      option.setAttribute('aria-pressed', String(option.dataset.view === view));
    }
    signature.toggleAttribute('hidden', !!current);
    activity.hidden = footer.hidden = !current;
    if (!current) return;
    const { year, counts } = current;
    const start = Date.UTC(year, 0, 1);
    const first = new Date(start).getUTCDay();
    const columns = Math.ceil((first + (Date.UTC(year + 1, 0, 1) - start) / day) / 7);
    const dates = document.createDocumentFragment();
    counts.forEach((count, i) => {
      const cell = document.createElement('i');
      const week = Math.floor((first + i) / 7);
      cell.dataset.day = String(i);
      cell.dataset.level = String(count === 0 ? 0 : count === 1 ? 1 : count < 4 ? 2 : count < 8 ? 3 : 4);
      cell.style.setProperty('--week', String(week + 1));
      cell.style.setProperty('--day', String(((first + i) % 7) + 1));
      if (week >= 27) cell.className = 'second-half';
      dates.append(cell);
    });
    for (let month = 0; month < 12; month++) {
      const stamp = Date.UTC(year, month, 1);
      const week = Math.max(month === 6 ? 27 : 0, Math.ceil(((stamp - start) / day + first) / 7));
      const label = document.createElement('span');
      label.style.setProperty('--week', String(week + 1));
      label.textContent = dateLabel.formatToParts(stamp).find((part) => part.type === 'month')?.value ?? '';
      label.className = 'month' + (week >= 27 ? ' second-half' : '');
      label.setAttribute('aria-hidden', 'true');
      dates.append(label);
    }
    grid.style.setProperty('--weeks', String(columns));
    grid.setAttribute('aria-valuemax', String(counts.length - 1));
    const total = counts.reduce((sum, n) => sum + n, 0);
    const through = dateLabel.format(start + (counts.length - 1) * day);
    const completed = start + counts.length * day === Date.UTC(year + 1, 0, 1);
    summary.textContent = countText(total) + (completed ? ' in ' + year : ' as of ' + through + ', ' + year);
    grid.replaceChildren(dates);
    inspect(counts.length - 1);
    if (!matchMedia('(pointer: coarse)').matches) clear();
  };
  prev.addEventListener('click', () => inspect(index - 1));
  next.addEventListener('click', () => inspect(index + 1));
  modes.addEventListener('click', (event) => {
    const value = (event.target as Element).closest('button')?.dataset.view;
    if (value && value !== selected) show(value);
  });
  // One keyboard stop for the entire year. Keep individual dates inspectable
  // on a touch screen without capturing vertical scrolling.
  const hover = (event: PointerEvent) => {
    const target =
      event.type === 'pointermove'
        ? (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)
        : (event.target as HTMLElement);
    const value = target?.dataset.day;
    if (value !== undefined && target?.parentElement === grid) inspect(Number(value));
  };
  grid.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') hover(event);
    },
    { passive: true }
  );
  grid.addEventListener('pointerover', hover);
  grid.addEventListener('pointerdown', hover);
  grid.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') clear();
  });
  grid.addEventListener('blur', () => {
    if (!matchMedia('(pointer: coarse)').matches) clear();
  });
  grid.addEventListener('focus', () => inspect(index));
  grid.addEventListener('keydown', (event) => {
    if (!current) return;
    const keys: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index - 1,
      ArrowUp: index + 1,
      PageUp: index + 7,
      PageDown: index - 7,
      Home: 0,
      End: current.counts.length - 1,
    };
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      inspect(keys[event.key]);
    }
  });
  signature.addEventListener(
    'pointermove',
    (event) => {
      if (
        reduced.matches ||
        document.body.dataset.motionVariant === 'static' ||
        document.body.dataset.coastState === 'paused'
      )
        return;
      const rect = signature.getBoundingClientRect();
      lamp.setAttribute('cx', String(((event.clientX - rect.x) * 53) / rect.width));
      lamp.setAttribute('cy', String(((event.clientY - rect.y) * 7) / rect.height));
    },
    { passive: true }
  );

  // Data is present before the visitor clicks. Ask our own origin for a newer
  // public snapshot only when this part of the portfolio is in view.
  if (location.hostname !== 'tejasskaushik.com' || !('IntersectionObserver' in window)) return;
  const update = async () => {
    try {
      const response = await fetch('/api/github-activity', {
        credentials: 'omit',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return;
      const latest: Calendar = await response.json();
      if (!validCalendar(latest)) return;
      const key = String(latest.year);
      if ((data.get(key)?.counts.length || 0) > latest.counts.length) return;
      add(latest);
      if (selected === key) {
        const previous = index;
        const inspecting = grid.querySelector('.is-day');
        show(key);
        if (inspecting) inspect(previous);
      }
    } catch {
      /* Offline and static hosts keep the dated public snapshot. */
    }
  };
  try {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void update();
      },
      { rootMargin: '360px 0px' }
    );
    observer.observe(section);
  } catch {
    /* Reading and the calendar work independently of observation. */
  }
}
