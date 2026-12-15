import { createEntryAudio } from './entry-chime';
import { signet } from './shore-art';
import { revealIntroduction } from './entry-reveal';

const seenKey = 'vn:coastal-entry-seen';

export function initEntry() {
  const home = document.querySelector('.home-page');
  if (!home || typeof HTMLDialogElement === 'undefined') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scenery = home.querySelector<HTMLElement>('.scenery');
  const shore = scenery?.parentElement;
  // Reuse the painting. The two compositions crop it differently, especially
  // on portrait screens. Glide to the new crop rather than jump at the cut.
  let reframe: Animation | undefined;
  const restoreShore = (animate = false) => {
    if (!scenery || !shore || scenery.parentElement === shore) return;
    const frame = scenery.querySelector<HTMLElement>('.coast-frame');
    const before = animate && frame?.getBoundingClientRect();
    shore.prepend(scenery);
    if (!frame || !before || scenery.dataset.motion === 'off' || !frame.animate) return;
    const after = frame.getBoundingClientRect();
    if (!after.width || !before.width) return;
    const base = getComputedStyle(frame).transform;
    const dx = before.left - after.left, dy = before.top - after.top;
    const start = `translate(${dx}px,${dy}px) ${base} scale(${before.width / after.width})`;
    reframe = frame.animate([{ transform: start, transformOrigin: '0 0' }, { transform: base, transformOrigin: '0 0' }],
      { duration: 1040, easing: 'cubic-bezier(.22,.8,.24,1)' });
  };
  const replay = document.querySelector<HTMLButtonElement>('[data-replay-entry]');
  let gate: HTMLDialogElement | undefined;
  let audio: ReturnType<typeof createEntryAudio> | undefined;
  const show = (automatic = false) => {
    if (gate?.open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    gate = document.createElement('dialog');
    gate.className = 'entry-gate';
    gate.setAttribute('aria-label', 'Portfolio introduction');
    gate.tabIndex = -1;
    gate.innerHTML = `<div class="entry-surround vn-shell">
      <span class="entry-signature" aria-hidden="true">${signet} <span>Tejass Kaushik</span></span>
      <button class="entry-skip" type="button" aria-label="Skip intro">Skip intro</button>
    </div>
    <div class="entry-stage vn-shell">
      <div class="entry-glass">
        <div class="entry-liquid" aria-hidden="true"></div>
        <div class="entry-copy">
          <div class="terminal-chrome">
            <span class="terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <h2 id="entry-title">tejass@water <span>~ zsh</span></h2>
          </div>
          <div class="terminal-session">
            <p class="terminal-comment"># best with sound on</p>
            <p class="terminal-prompt"><span aria-hidden="true">~ $ </span><span class="terminal-command">npm start @Tejass_Kaushik007</span><span class="terminal-caret" aria-hidden="true"></span></p>
            <pre class="terminal-log" aria-hidden="true"></pre>
            <span class="entry-announcement" role="status"></span>
          </div>
          <div class="entry-sea" aria-hidden="true"><pre class="entry-boat"></pre><pre class="entry-tide"></pre></div>
          <div class="entry-bottom">
            <span class="entry-run-hint">Press <kbd>Return</kbd> to Run</span>
            <span class="entry-touch-hint">Tap Run to begin</span>
            <button class="entry-enter" type="button" aria-label="Run portfolio" autofocus>Run <span aria-hidden="true">↵</span></button>
          </div>
        </div>
      </div>
      <p class="entry-footnote"><label><input type="checkbox" data-entry-sound> Play sound</label></p>
    </div>`;
    const ship = [
      '        |~-',
      '       /|\\',
      '      / | \\',
      '     /  |  \\',
      '    /___|___\\',
      '  __.__________.~',
      '   \\_________/',
    ];
    gate.querySelector('.entry-boat')!.textContent = ship.join('\n');
    const waves = ['~', '·', '˙', ' ', '∼', ' ', ' '];
    gate.querySelector('.entry-tide')!.textContent = Array.from({ length: 4 }, (_, i) =>
      Array.from({ length: 100 }, (_, x) => waves[Math.floor((Math.sin(x * .46 + i * 2) + 1) * 3)]).join('')).join('\n');
    if (scenery) gate.prepend(scenery);
    document.body.append(gate);
    const dialog = gate;
    document.body.dataset.entryState = 'ready';
    document.documentElement.classList.add('entry-open');
    document.dispatchEvent(new Event('portfolio:entry'));
    let leaving = false;
    let timer = 0;
    let bootFrame = 0;
    let commandFrame = 0;
    let stopTyping: (() => void) | undefined;
    const events = new AbortController();
    if (!reduced.matches && document.body.dataset.motionVariant !== 'static') {
      void import('./entry-liquid').then(({ mountEntryLiquid }) => {
        if (!events.signal.aborted) return mountEntryLiquid(dialog.querySelector<HTMLElement>('.entry-liquid')!, events.signal);
      }).catch(() => { /* The CSS still surface keeps every control usable. */ });
    }
    const command = dialog.querySelector<HTMLElement>('.terminal-command')!;
    const commandText = command.textContent!;
    if (!reduced.matches && document.body.dataset.motionVariant !== 'static') {
      command.textContent = '';
      let index = 0;
      let next = performance.now() + 1000;
      const typeCommand = (time: number) => {
        if (time >= next) { command.textContent = commandText.slice(0, ++index); next = time + 70 + (index * 37 % 81); }
        if (index < commandText.length) commandFrame = requestAnimationFrame(typeCommand);
      };
      commandFrame = requestAnimationFrame(typeCommand);
    }
    const done = (typing: boolean) => {
      clearTimeout(timer);
      cancelAnimationFrame(bootFrame);
      cancelAnimationFrame(commandFrame);
      events.abort();
      reframe?.cancel();
      const tools = scenery?.querySelector<HTMLElement>('.scene-tools');
      if (tools) tools.inert = false;
      restoreShore();
      dialog.close(); dialog.remove();
      document.documentElement.classList.remove('entry-open');
      document.body.dataset.entryState = 'done';
      document.dispatchEvent(new Event('portfolio:entry'));
      if (automatic || typing) document.querySelector<HTMLElement>('.identity')?.focus({ preventScroll: true });
      else previousFocus?.focus({ preventScroll: true });
      if (!typing) stopTyping?.();
      audio?.stop();
    };
    const leave = (animate: boolean) => {
      if (leaving) { audio?.stop(); done(false); return; }
      leaving = true;
      cancelAnimationFrame(commandFrame);
      command.textContent = commandText;
      try { sessionStorage.setItem(seenKey, '1'); } catch { /* A blocked session store never blocks entry. */ }
      const sound = dialog.querySelector<HTMLInputElement>('[data-entry-sound]')!;
      if (animate && sound.checked) {
        audio = createEntryAudio();
        audio.launch();
        const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
        if (toggle?.getAttribute('aria-pressed') !== 'true') toggle?.click();
      }
      if (animate && !automatic) window.scrollTo({ top: 0, behavior: 'instant' });
      if (!animate || reduced.matches || document.body.dataset.motionVariant === 'static') { done(false); return; }
      document.body.dataset.entryState = 'leaving';
      dialog.classList.add('is-booting');
      const tools = scenery?.querySelector<HTMLElement>('.scene-tools');
      if (tools) tools.inert = true;
      document.dispatchEvent(new Event('portfolio:depart'));
      dialog.querySelector('.entry-liquid')?.dispatchEvent(new Event('entry:run'));
      dialog.focus({ preventScroll: true });
      dialog.querySelector('.entry-announcement')!.textContent = 'Opening the portfolio.';
      const log = dialog.querySelector('.terminal-log')!;
      const lines = ['Tejass_Kaushik007', '', 'now     Elda / Anticipation Labs', 'built   software + hardware', 'before  CTO / Stellar Learning', 'study   Western / Ivey AEO', 'ready   Welcome aboard.'];
      let lastLine = -1;
      const started = performance.now();
      const boot = (time: number) => {
        const age = time - started;
        const line = Math.min(lines.length - 1, Math.floor(age / 320));
        if (line !== lastLine) {
          log.textContent = lines.slice(0, line + 1).join('\n');
          log.scrollTop = log.scrollHeight;
          audio?.tick();
          lastLine = line;
          if (line === lines.length - 1) audio?.resolve();
        }
        if (age < 2600) bootFrame = requestAnimationFrame(boot);
        else {
          audio?.transition();
          restoreShore(true);
          dialog.classList.add('is-leaving');
          stopTyping = revealIntroduction(reduced, 520);
          timer = window.setTimeout(() => done(true), 1150);
        }
      };
      bootFrame = requestAnimationFrame(boot);
    };
    dialog.querySelector('.entry-enter')!.addEventListener('click', () => leave(true));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Tab') dialog.classList.add('using-keys');
      if (event.key === 'Enter' && !(event.target as Element).closest('.entry-skip, .scene-tools')) { event.preventDefault(); if (!event.repeat && !leaving) leave(true); }
    });
    dialog.querySelector<HTMLInputElement>('[data-entry-sound]')!.addEventListener('change', event => {
      if (!(event.target as HTMLInputElement).checked) {
        audio?.stop();
        const toggle = document.querySelector<HTMLButtonElement>('[data-sound-toggle]');
        if (toggle?.getAttribute('aria-pressed') === 'true') toggle.click();
      }
    });
    dialog.querySelector('.entry-skip')!.addEventListener('click', () => leave(false));
    dialog.addEventListener('cancel', event => { event.preventDefault(); leave(false); });
    dialog.addEventListener('wheel', () => leave(false), { once: true, passive: true, signal: events.signal });
    let start: Touch | undefined;
    const passive = { passive: true, signal: events.signal };
    dialog.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    }, passive);
    dialog.addEventListener('touchmove', event => {
      if (!start || event.touches.length !== 1 || dialog.scrollHeight > dialog.clientHeight + 2) return;
      const { clientX, clientY } = event.touches[0];
      const dy = start.clientY - clientY;
      if (dy > 48 && dy > Math.abs(start.clientX - clientX) * 1.5) leave(false);
    }, passive);
    reduced.addEventListener('change', () => leave(false), { signal: events.signal });
    window.addEventListener('pagehide', () => { audio?.stop(); done(false); }, { once: true, signal: events.signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { audio?.stop(); leave(false); } }, { signal: events.signal });
    dialog.showModal();
  };
  if (replay) { replay.hidden = false; replay.addEventListener('click', () => show()); }
  let seen = true;
  try { seen = sessionStorage.getItem(seenKey) === '1'; } catch { /* Prefer the reading page if storage is unavailable. */ }
  const force = new URLSearchParams(location.search).get('intro') === 'replay';
  if (force) {
    // Replay is a single action. Back from a case should not replay it again.
    const url = new URL(location.href);
    url.searchParams.delete('intro');
    try { history.replaceState(history.state, '', url); } catch { /* The manual replay still works. */ }
  }
  // Someone coming back from a deep-linked project or résumé is already reading.
  const internal = document.referrer && new URL(document.referrer).origin === location.origin;
  if (force || (!internal && !seen && !reduced.matches && document.body.dataset.motionVariant !== 'static' && !location.hash && !scrollY && performance.now() < 1500)) show(true);
}
