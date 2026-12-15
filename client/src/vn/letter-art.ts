/**
 * The print and its ASCII proof share a coordinate system. Sample a small
 * colour grid once, then animate just the cells touched by the cursor.
 * The original images, accessible text and links never depend on canvas.
 */
const glyphs = ' .:;-~=+!?ixtX#%&@';
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const intensity = (r: number, g: number, b: number) => (r * 0.25 + g * 0.62 + b * 0.13) / 255;
type Point = { x: number; y: number };
type Drop = Point & { strength: number; born: number; dx: number; dy: number };

export function makeField(canvas: HTMLCanvasElement, getImage: () => HTMLImageElement, wide = false, fine = false) {
  const alphabet = fine ? ' .:;-~=+!*iltx%&@#' : glyphs;
  let ctx: CanvasRenderingContext2D | null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return;
  }
  if (!ctx) return;
  let width = 0,
    height = 0,
    cols = 0,
    rows = 0,
    pitch = 0,
    step = 0;
  let pixels: Uint8ClampedArray | undefined;
  let proof: HTMLCanvasElement | undefined;
  let next = 0;
  // Limit clears and proof copies to the previous wake, in CSS pixels.
  let dirty: [number, number, number, number] | undefined;
  let ratio = 1;
  let idle = 0;
  let original: HTMLImageElement | undefined;
  const moving = new Map<number, Drop>();
  const setup = () => {
    const image = getImage();
    if (!image?.complete || !image.naturalWidth || !canvas.offsetWidth || !canvas.offsetHeight) return false;
    if (pixels && original === image && canvas.clientWidth === width && canvas.clientHeight === height) return true;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const unit = fine ? (width < 720 ? 4.3 : 5.25) : wide ? (width < 720 ? 4.75 : 6.2) : width > 160 ? 4.4 : 3.4;
    pitch = Math.max(unit, Math.sqrt((width * height) / 45000));
    step = pitch * 1.49;
    cols = Math.ceil(width / pitch);
    rows = Math.ceil(height / step);

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const ink = sample.getContext('2d', { willReadFrequently: true });
    if (!ink) return false;
    if (wide) {
      const box = canvas.getBoundingClientRect();
      const rect = image.getBoundingClientRect();
      ink.drawImage(
        image,
        (rect.left - box.left) / pitch,
        (rect.top - box.top) / step,
        rect.width / pitch,
        rect.height / step
      );
    } else ink.drawImage(image, 0, 0, cols, rows);
    try {
      pixels = ink.getImageData(0, 0, cols, rows).data;
    } catch {
      return false;
    }
    original = image;
    proof = undefined;
    moving.clear();
    dirty = undefined;
    ratio = Math.min(2, devicePixelRatio || 1, Math.sqrt(4000000 / (width * height)));
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = `600 ${step * 0.98}px "SFMono-Regular", Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    return true;
  };

  function print(i: number, x: number, y: number, lift: number) {
    const color = pixels!;
    const r = color[i * 4],
      g = color[i * 4 + 1],
      b = color[i * 4 + 2];
    const luminance = intensity(r, g, b);
    const glyph =
      alphabet[Math.min(alphabet.length - 1, Math.floor((luminance ** 0.73 + lift * 0.16) * alphabet.length))];
    const boost = 1.13 + lift * 0.26;
    const glint = 9 + lift * 30;
    ctx!.fillStyle = `rgb(${Math.floor(r * boost + glint)} ${Math.floor(g * boost + glint)} ${Math.floor(b * boost + glint)})`;
    ctx!.fillText(glyph, x, y);
  }
  function drawProof() {
    if (proof || !setup()) return;
    ctx!.fillStyle = '#031120';
    ctx!.fillRect(0, 0, width, height);
    // A trace of the original pigment helps night skies hold their colour.
    ctx!.globalAlpha = 0.43;
    const r = original!.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    ctx!.drawImage(original!, r.left - c.left, r.top - c.top, r.width, r.height);
    ctx!.globalAlpha = 1;
    for (let i = 0; i < cols * rows; i++)
      print(i, ((i % cols) + 0.5) * pitch, (Math.floor(i / cols) + 0.5) * step, 0);
    proof = document.createElement('canvas');
    proof.width = canvas.width;
    proof.height = canvas.height;
    const copy = proof.getContext('2d');
    if (copy) copy.drawImage(canvas, 0, 0);
    else proof = undefined;
  }
  function restore() {
    if (!dirty) return;
    const [x, y, w, h] = dirty;
    if (proof) {
      const sx = Math.floor(x * ratio),
        sy = Math.floor(y * ratio);
      const sw = Math.ceil(w * ratio) + 1,
        sh = Math.ceil(h * ratio) + 1;
      ctx!.drawImage(proof, sx, sy, sw, sh, sx / ratio, sy / ratio, sw / ratio, sh / ratio);
    } else ctx!.clearRect(x, y, w, h);
    dirty = undefined;
  }
  const render = (time: number) => {
    next = 0;
    restore();
    let left = width,
      top = height,
      right = 0,
      bottom = 0;
    ctx.fillStyle = '#041426';
    for (const [idx, dot] of moving) {
      const age = clamp((time - dot.born) / (wide ? 830 : 740));
      if (age >= 1) {
        moving.delete(idx);
        continue;
      }
      const cover = dot.strength * (1 - age ** 1.7);
      // Let the original colour show through each glyph. No opaque disk.
      ctx.globalAlpha = cover * (proof ? 0.52 : 0.36);
      ctx.fillRect(dot.x - pitch / 2, dot.y - step / 2, pitch + 0.42, step + 0.42);
    }
    for (const [idx, dot] of moving) {
      const age = clamp((time - dot.born) / (wide ? 830 : 740));
      // A small lens follows the pointer. Let its edges dissolve in place.
      const travel = Math.sin(Math.sqrt(age) * Math.PI) * (1 - age);
      ctx.globalAlpha = dot.strength * (proof ? 0.77 : 0.75) * (1 - age ** 1.5);
      const x = dot.x + dot.dx * travel,
        y = dot.y + dot.dy * travel;
      left = Math.min(left, dot.x, x);
      top = Math.min(top, dot.y, y);
      right = Math.max(right, dot.x, x);
      bottom = Math.max(bottom, dot.y, y);
      print(idx, x, y, travel);
    }
    ctx.globalAlpha = 1;
    if (moving.size) {
      const pad = step * 2;
      dirty = [left - pad, top - pad, right - left + 2 * pad, bottom - top + 2 * pad];
      next = requestAnimationFrame(render);
    }
  };
  const splash = (point: Point, amount = 1) => {
    if (!setup()) return;
    const radius = (wide ? Math.min(width * 0.17, 109) : Math.min(width * 0.52, 108)) * amount;
    const now = performance.now();
    if (now - idle < 14) return;
    idle = now;
    const endX = Math.min(cols, Math.ceil((point.x + radius) / pitch));
    const endY = Math.min(rows, Math.ceil((point.y + radius) / step));
    for (let y = Math.floor(Math.max(0, point.y - radius) / step); y < endY; y++) {
      for (let x = Math.floor(Math.max(0, point.x - radius) / pitch); x < endX; x++) {
        const px = (x + 0.5) * pitch,
          py = (y + 0.5) * step;
        const vx = px - point.x,
          vy = py - point.y;
        const distance = Math.hypot(vx, vy);
        if (distance >= radius) continue;
        const idx = y * cols + x;
        const noise = ((idx * 2671 + y * 277) % 89) / 89;
        const edge = 1 - distance / radius;
        const strength = edge * edge * (3 - 2 * edge) * (0.74 + noise * 0.26);
        const last = moving.get(idx);
        if (last && now - last.born < 120 && last.strength > strength * 0.8) continue;
        const force = (strength * ((wide ? 9 : 5) + noise * 10)) / (distance + 10);
        moving.set(idx, {
          x: px,
          y: py,
          strength,
          born: now,
          dx: (vx - 0.12 * vy) * force,
          dy: (vy + 0.12 * vx) * force - noise * strength * 2,
        });
      }
    }
    if (!next) next = requestAnimationFrame(render);
  };
  function stop() {
    cancelAnimationFrame(next);
    moving.clear();
    next = 0;
    restore();
  }
  function reset() {
    proof = undefined;
    pixels = undefined;
    stop();
    canvas.width = canvas.height = 1;
  }
  return { splash, stop, reset, drawProof, ready: setup };
}

export function initLetterArt(still: () => boolean, paused: () => boolean) {
  const panel = document.querySelector<HTMLElement>('.scenery');
  const toggle = panel?.querySelector<HTMLButtonElement>('.letter-toggle');
  const canvas = panel?.querySelector<HTMLCanvasElement>('.letters');
  const image = () => panel!.querySelector<HTMLImageElement>('.coast-art:last-of-type')!;
  const sea = canvas && makeField(canvas, image, true);
  let ascii = false;
  let launch: Animation | undefined;
  const prints = new Map<HTMLElement, NonNullable<ReturnType<typeof makeField>>>();
  const enabled = () => !still() && !document.hidden && document.body.dataset.coastState !== 'paused';
  const stop = () => {
    sea?.stop();
    for (const item of prints.values()) item.stop();
  };
  const refresh = () => {
    launch?.cancel();
    sea?.reset();
    if (ascii) sea?.drawProof();
  };
  if (panel && canvas && sea && toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      ascii = !ascii;
      toggle.setAttribute('aria-pressed', String(ascii));
      refresh();
      if (enabled() && ascii && canvas.animate)
        canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 740, easing: 'ease-in-out' });
    });
    image()?.addEventListener('load', refresh, { once: true });
    document.addEventListener('portfolio:depart', () => {
      if (!enabled() || ascii || !canvas.animate) return;
      const lamp = panel.querySelector('.lamp')?.getBoundingClientRect();
      if (!lamp) return;
      sea.stop();
      sea.drawProof();
      const rect = canvas.getBoundingClientRect();
      const origin = `${lamp.x + lamp.width / 2 - rect.x}px ${lamp.y + lamp.height / 2 - rect.y}px`;
      launch = canvas.animate(
        [
          { clipPath: `circle(0% at ${origin})`, opacity: 0 },
          { clipPath: `circle(45% at ${origin})`, opacity: 0.36, offset: 0.48 },
          { clipPath: `circle(120% at ${origin})`, opacity: 0 },
        ],
        { duration: 2080, easing: 'ease-in-out', fill: 'both' }
      );
      launch.onfinish = () => {
        sea.reset();
        launch?.cancel();
      };
    });
    document.addEventListener('portfolio:entry', refresh);
    try {
      new ResizeObserver(refresh).observe(canvas);
    } catch {
      window.addEventListener('resize', refresh);
    }
    let lastRipple = 0;
    const ripple = (event: PointerEvent) => {
      const tap = event.pointerType === 'touch';
      if (document.body.dataset.entryState === 'leaving' || document.hidden || still() || paused()) return;
      if (tap ? event.type !== 'pointerup' : event.type !== 'pointermove' || panel.dataset.motion !== 'on') return;
      if ((event.target as Element)?.closest('button, a, .entry-glass, .intro-copy, .entry-footnote, .scene-tools'))
        return;
      const rect = canvas.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientY > rect.bottom) return;
      const x = event.clientX - rect.left;
      sea.splash({ x, y: event.clientY - rect.top }, tap ? 1.12 : 1);
      if (!panel.closest('.entry-gate') && (tap || event.timeStamp - lastRipple > 100)) {
        lastRipple = event.timeStamp;
        document.dispatchEvent(new CustomEvent('portfolio:ripple', { detail: { x: x / rect.width, tap } }));
      }
    };
    // A deliberate tap is a one-off effect. Never take over touch scrolling.
    window.addEventListener('pointermove', ripple, { passive: true });
    window.addEventListener('pointerup', ripple, { passive: true });
  }

  for (const frame of document.querySelectorAll<HTMLElement>('.stamp-image, .portrait-image')) {
    const target = frame.closest<HTMLElement>('.project-row, .case-cover .postage') || frame;
    function gesture(event: PointerEvent | FocusEvent) {
      const tap = 'pointerType' in event && event.pointerType === 'touch';
      if (tap ? event.type !== 'pointerup' || paused() || still() : !enabled() || event.type === 'pointerup')
        return;
      const img = frame.querySelector('img')!;
      if (!img.naturalWidth) return;
      if (!prints.has(frame)) {
        const layer = document.createElement('canvas');
        layer.setAttribute('aria-hidden', 'true');
        const field = makeField(layer, () => img);
        if (!field) return;
        frame.append(layer);
        prints.set(frame, field);
      }
      const field = prints.get(frame)!;
      const rect = frame.getBoundingClientRect();
      let x = 0.5,
        y = 0.5;
      if ('clientX' in event) {
        x = (event.clientX - rect.left) / rect.width;
        y = (event.clientY - rect.top) / rect.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) {
          if (event.type !== 'pointerenter') return;
          x = 0.6;
          y = 0.45;
        }
      }
      field.splash(
        { x: x * frame.clientWidth, y: y * frame.clientHeight },
        event.type === 'pointermove' ? 0.88 : 1.05
      );
    }
    target.addEventListener('pointerenter', gesture);
    target.addEventListener('pointermove', gesture, { passive: true });
    if (!target.matches('.project-row')) target.addEventListener('pointerup', gesture, { passive: true });
    target.addEventListener('focusin', gesture);
  }
  const sync = () => {
    if (!enabled() || panel?.dataset.motion === 'off') stop();
  };
  document.addEventListener('visibilitychange', sync);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync);
  window.addEventListener('pagehide', stop);
  return { refresh, sync };
}
