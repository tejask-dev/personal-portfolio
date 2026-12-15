/** Decorative glyphs resolve from pixels; the original, accessible HTML stays intact. */
export function revealIntroduction(reduced: MediaQueryList, delay = 0) {
  if (reduced.matches || document.body.dataset.motionVariant === 'static') return;
  const sources = [...document.querySelectorAll<HTMLElement>('.opening > .identity, .opening > .intro-copy')];
  const clones: HTMLElement[] = [];
  const glyphs: { element: HTMLSpanElement; at: number; phase: number }[] = [];
  const links: HTMLAnchorElement[] = [];
  const patterns = Array.from({ length: 8 }, (_, seed) => {
    let dots = '';
    for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) {
      if ((seed * 7 + x * 3 + y * 5) % 5 !== 0) dots += `<rect x="${x * 3}" y="${y * 3}" width="2" height="2" opacity="${.25 + ((seed + x + y) % 3) * .25}"/>`;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="6" height="9" fill="#dce8da">${dots}</svg>`)}")`;
  });
  let blockIndex = 0;
  for (const source of sources) {
    const clone = source.cloneNode(true) as HTMLElement;
    clone.classList.add('entry-text-clone', source.matches('.identity') ? 'identity-typing' : 'intro-typing');
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('tabindex');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    clone.querySelectorAll('a').forEach(el => { el.tabIndex = -1; links.push(el); });
    const blocks = source.matches('.identity') ? [clone] : [...clone.querySelectorAll('p')];
    for (const block of blocks) {
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) if (!walker.currentNode.parentElement?.closest('svg')) nodes.push(walker.currentNode as Text);
      const length = nodes.reduce((n, node) => n + node.length, 0);
      const step = Math.min(16, 2800 / Math.max(1, length));
      let index = 0;
      block.dataset.revealBlock = String(blockIndex);
      for (const node of nodes) {
        const fragment = document.createDocumentFragment();
        for (const word of node.data.match(/\s+|\S+/gu) || []) {
          if (/^\s+$/u.test(word)) { fragment.append(word); index += word.length; continue; }
          const wrapper = document.createElement('span');
          wrapper.className = 'typed-word';
          for (const character of word) {
            const element = document.createElement('span');
            element.className = 'typed-char';
            element.textContent = element.dataset.char = character;
            wrapper.append(element);
            // WebKit loses the normal break after an en dash across individual glyph spans.
            if (character === '–') wrapper.append(document.createElement('wbr'));
            glyphs.push({ element, at: blockIndex * 480 + index * step + (index * 17 % 41), phase: -1 });
            index++;
          }
          fragment.append(wrapper);
        }
        node.replaceWith(fragment);
      }
      blockIndex++;
    }
    source.classList.add('is-typing');
    source.after(clone);
    clones.push(clone);
  }
  let frame = 0;
  const events = new AbortController();
  // A font arriving during the reveal can change the heading height, moving
  // the paragraph below it. Measure both sources together, only on reflow.
  function align() {
    const parent = sources[0]?.offsetParent?.getBoundingClientRect();
    const boxes = sources.map(source => source.getBoundingClientRect());
    clones.forEach((clone, i) => {
      const box = boxes[i];
      clone.style.top = `${box.top - (parent?.top ?? 0)}px`;
      clone.style.left = `${box.left - (parent?.left ?? 0)}px`;
      // The separate name glyphs need their intrinsic width. A fraction of
      // a pixel of rounding could otherwise push them to a second line.
      if (clone.matches('.intro-typing')) clone.style.width = `${box.width}px`;
    });
  }
  align();
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null;
  sources.forEach(source => sizes?.observe(source));
  const finish = () => {
    cancelAnimationFrame(frame); events.abort();
    sizes?.disconnect();
    clones.forEach(el => el.remove());
    sources.forEach(el => el.classList.remove('is-typing'));
  };
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pagehide', 'resize']) window.addEventListener(event, finish, { once: true, passive: true, signal: events.signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, { signal: events.signal });
  reduced.addEventListener('change', finish, { signal: events.signal });
  const started = performance.now() + delay;
  const tick = (time: number) => {
    let complete = true;
    for (const glyph of glyphs) {
      const age = time - started - glyph.at;
      if (age < 390) complete = false;
      const phase = age < 0 ? -1 : age < 170 ? Math.floor(age / 55) : 4;
      if (phase === glyph.phase) continue;
      glyph.phase = phase;
      glyph.element.classList.toggle('is-revealing', phase >= 0 && phase < 4);
      glyph.element.classList.toggle('is-visible', phase === 4);
      glyph.element.style.backgroundImage = phase >= 0 && phase < 4 ? patterns[(phase + Math.floor(glyph.at)) % patterns.length] : '';
    }
    for (const link of links) if (!link.querySelector('.typed-char:not(.is-visible)')) link.classList.add('is-visible-link');
    if (complete) finish();
    else frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return finish;
}
