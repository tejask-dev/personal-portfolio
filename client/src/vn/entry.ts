import { playEntryChime } from './entry-chime';

const seenKey = 'vn:coastal-entry-seen';

/** Keep the real, focusable paragraphs intact; only the decorative copy types. */
function typeIntroduction(reduced: MediaQueryList) {
  const source = document.querySelector<HTMLElement>('.intro-copy');
  if (!source || reduced.matches || document.body.dataset.motionVariant === 'static') return;
  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add('intro-typing');
  clone.setAttribute('aria-hidden', 'true');
  clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  clone.querySelectorAll('a').forEach(el => el.tabIndex = -1);
  const icons = [...clone.querySelectorAll('a')].map(link => ({ link, text: link.textContent, svg: link.querySelector('svg') }));
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; text: string }[] = [];
  while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.textContent || '' });
  const length = nodes.reduce((sum, item) => sum + item.text.length, 0);
  for (const { node } of nodes) node.textContent = '';
  source.closest<HTMLElement>('.opening')?.style.setProperty('--typing-top', `${source.offsetTop}px`);
  source.classList.add('is-typing');
  source.after(clone);
  let frame = 0;
  const events = new AbortController();
  const finish = () => { cancelAnimationFrame(frame); clone.remove(); source.classList.remove('is-typing'); events.abort(); };
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pagehide']) window.addEventListener(event, finish, { once: true, passive: true, signal: events.signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, { signal: events.signal });
  reduced.addEventListener('change', finish, { signal: events.signal });
  const start = performance.now();
  const tick = (time: number) => {
    let remaining = Math.floor((time - start) * .16);
    if (remaining >= length) { finish(); return; }
    clone.querySelector('.typing-cursor')?.classList.remove('typing-cursor');
    for (const { node, text } of nodes) {
      node.textContent = text.slice(0, Math.max(0, remaining));
      if (remaining > 0 && remaining <= text.length) node.parentElement?.closest('p')?.classList.add('typing-cursor');
      remaining -= text.length;
    }
    for (const item of icons) {
      item.link.style.display = item.link.textContent?.trim() ? '' : 'none';
      if (item.svg) { item.svg.style.visibility = 'visible'; item.svg.style.display = item.link.textContent === item.text ? '' : 'none'; }
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return finish;
}

export function initEntry() {
  const home = document.querySelector('.home-page');
  if (!home || typeof HTMLDialogElement === 'undefined') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = document.querySelector<HTMLButtonElement>('[data-replay-entry]');
  let gate: HTMLDialogElement | undefined;
  let stopChime: (() => void) | undefined;
  const show = (automatic = false) => {
    if (gate?.open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    gate = document.createElement('dialog');
    gate.className = 'entry-gate';
    gate.setAttribute('aria-label', 'Portfolio introduction');
    gate.tabIndex = -1;
    const tide = Array.from({ length: 26 }, (_, y) => Array.from({ length: 64 }, (_, x) => {
      const wave = Math.sin(x * .13 + y * .32) + Math.cos(x * .075 - y * .24);
      return ' .:~+=*'[Math.min(6, Math.floor((wave + 2) * 1.7))];
    }).join('')).join('\n');
    gate.innerHTML = `<div class="entry-surround"><span class="entry-signature" aria-hidden="true">tk.</span><button class="entry-skip" type="button">Skip intro</button></div><div class="entry-stage"><div class="entry-glass"><div class="entry-light" aria-hidden="true"></div><pre class="entry-tide" aria-hidden="true"></pre><div class="entry-copy"><div class="terminal-chrome"><span class="terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span><h2 id="entry-title">tejass@water <span>~ zsh</span></h2></div><div class="terminal-session"><p class="terminal-comment"># best with sound on</p><p class="terminal-prompt"><span aria-hidden="true">~ $ </span><span class="terminal-command">npm start @Tejass_Kaushik007</span><span class="terminal-caret" aria-hidden="true"></span></p><pre class="terminal-log" aria-hidden="true"></pre><span class="entry-announcement" role="status"></span></div><div class="entry-bottom"><span class="entry-run-hint">Press <kbd>Return</kbd> to Run</span><button class="entry-enter" type="button" aria-label="Run portfolio" autofocus>Run <span aria-hidden="true">↵</span></button></div></div></div><p class="entry-footnote"><label><input type="checkbox" data-entry-sound> Play sound</label></p></div>`;
    gate.querySelector('.entry-tide')!.textContent = tide;
    document.body.append(gate);
    const dialog = gate;
    document.body.dataset.entryState = 'ready';
    document.documentElement.classList.add('entry-open');
    document.dispatchEvent(new Event('portfolio:entry'));
    let leaving = false;
    let timer = 0;
    let bootFrame = 0;
    let stopTyping: (() => void) | undefined;
    const events = new AbortController();
    const done = (typing: boolean) => {
      clearTimeout(timer);
      cancelAnimationFrame(bootFrame);
      events.abort();
      dialog.close(); dialog.remove();
      document.documentElement.classList.remove('entry-open');
      document.body.dataset.entryState = 'done';
      document.dispatchEvent(new Event('portfolio:entry'));
      if (automatic) document.querySelector<HTMLElement>('.identity')?.focus({ preventScroll: true });
      else previousFocus?.focus({ preventScroll: true });
      if (!typing) stopTyping?.();
    };
    const leave = (animate: boolean) => {
      if (leaving) { stopChime?.(); done(false); return; }
      leaving = true;
      try { sessionStorage.setItem(seenKey, '1'); } catch { /* A blocked session store never blocks entry. */ }
      const sound = dialog.querySelector<HTMLInputElement>('[data-entry-sound]')!;
      if (animate && sound.checked) {
        stopChime = playEntryChime();
        const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
        if (toggle?.getAttribute('aria-pressed') !== 'true') toggle?.click();
      }
      if (!animate || reduced.matches || document.body.dataset.motionVariant === 'static') { done(false); return; }
      document.body.dataset.entryState = 'leaving';
      dialog.classList.add('is-booting');
      dialog.focus({ preventScroll: true });
      dialog.querySelector('.entry-announcement')!.textContent = 'Opening the portfolio.';
      const log = dialog.querySelector('.terminal-log')!;
      const message = '→ Elda / Anticipation Labs\n→ Code, research & experiments\n\nWelcome aboard.';
      const started = performance.now();
      const boot = (time: number) => {
        log.textContent = message.slice(0, Math.floor((time - started) * .075));
        if (log.textContent.length < message.length) bootFrame = requestAnimationFrame(boot);
        else {
          const box = dialog.querySelector('.entry-glass')!.getBoundingClientRect();
          dialog.style.setProperty('--entry-scale', String(Math.max(innerWidth / box.width, innerHeight / box.height) * 1.15));
          stopTyping = typeIntroduction(reduced);
          dialog.classList.add('is-leaving');
          timer = window.setTimeout(() => done(true), 850);
        }
      };
      bootFrame = requestAnimationFrame(boot);
    };
    dialog.querySelector('.entry-enter')!.addEventListener('click', () => leave(true));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target !== dialog.querySelector('.entry-skip')) { event.preventDefault(); leave(true); }
    });
    dialog.querySelector<HTMLInputElement>('[data-entry-sound]')!.addEventListener('change', event => {
      if (!(event.target as HTMLInputElement).checked) {
        stopChime?.();
        const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
        if (toggle?.getAttribute('aria-pressed') === 'true') toggle.click();
      }
    });
    dialog.querySelector('.entry-skip')!.addEventListener('click', () => leave(false));
    dialog.addEventListener('cancel', event => { event.preventDefault(); leave(false); });
    dialog.addEventListener('wheel', () => leave(false), { once: true, passive: true, signal: events.signal });
    reduced.addEventListener('change', () => leave(false), { signal: events.signal });
    window.addEventListener('pagehide', () => { stopChime?.(); done(false); }, { once: true, signal: events.signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { stopChime?.(); leave(false); } }, { signal: events.signal });
    if (!reduced.matches && document.body.dataset.motionVariant !== 'static' && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const glass = dialog.querySelector<HTMLElement>('.entry-glass')!;
      dialog.addEventListener('pointermove', event => {
        glass.style.setProperty('--tilt-x', `${(event.clientY / innerHeight - .5) * -4}deg`);
        glass.style.setProperty('--tilt-y', `${(event.clientX / innerWidth - .5) * 5}deg`);
      }, { passive: true });
    }
    dialog.showModal();
  };
  if (replay) { replay.hidden = false; replay.addEventListener('click', () => show()); }
  let seen = true;
  try { seen = sessionStorage.getItem(seenKey) === '1'; } catch { /* Prefer the reading page if storage is unavailable. */ }
  const force = new URLSearchParams(location.search).get('intro') === 'replay';
  if (force || (!seen && !reduced.matches && document.body.dataset.motionVariant !== 'static' && !location.hash && !scrollY && performance.now() < 1500)) show(true);
}
