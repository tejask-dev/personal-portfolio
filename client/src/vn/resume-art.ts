import { makeField } from './letter-art';

// Only the painted margin gets ink. The name, links, PDF and print layout
// remain ordinary HTML even if the image or canvas is unavailable.
const canvas = document.querySelector<HTMLCanvasElement>('[data-resume-art]')!;
const coast = canvas.closest('header')!;
const painting = coast.querySelector('img')!;
const button = coast.querySelector<HTMLButtonElement>('[data-resume-toggle]')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const isStatic = new URLSearchParams(location.search).get('motion') === 'static';
const still = () => reduced.matches || document.hidden || isStatic;

function enhance() {
  if (!painting.naturalWidth) return;
  const field = makeField(canvas, () => painting, true, true);
  if (!field?.ready()) return;
  let printed = false;
  let reveal: Animation | undefined;
  const refresh = () => {
    reveal?.cancel();
    reveal = undefined;
    field.reset();
    if (printed) field.drawProof();
  };
  // Sweep one soft edge of type away from the lamp on arrival. Typing and
  // pointer gestures can always interrupt it. There is no running idle loop.
  function dissolve(arrival: boolean) {
    if (still() || !canvas.animate) return refresh();
    field!.drawProof();
    reveal = canvas.animate(
      arrival ? [
        { maskPosition: '0% 0', opacity: .66 },
        { maskPosition: '12% 0', opacity: .62, offset: .22 },
        { maskPosition: '100% 0', opacity: 0 }
      ] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: arrival ? 1850 : 390, easing: 'ease-in-out' }
    );
    reveal.onfinish = refresh;
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    printed = !printed;
    button.setAttribute('aria-pressed', String(printed));
    if (!printed) return dissolve(false);
    refresh();
    if (!still() && canvas.animate) reveal = canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480 });
  });
  const ripple = (event: PointerEvent) => {
    const touch = event.pointerType === 'touch';
    if ((touch ? event.type !== 'pointerup' : event.type !== 'pointermove') ||
        (event.target as Element).closest('button, a') || still()) return;
    if (reveal && !printed) refresh();
    const rect = canvas.getBoundingClientRect();
    field.splash({ x: event.clientX - rect.left, y: event.clientY - rect.top }, touch ? 1.5 : 1.18);
  };
  coast.addEventListener('pointermove', ripple, { passive: true });
  coast.addEventListener('pointerup', ripple, { passive: true });
  let size = [canvas.offsetWidth, canvas.offsetHeight];
  const resize = () => {
    if (canvas.offsetWidth === size[0] && canvas.offsetHeight === size[1]) return;
    size = [canvas.offsetWidth, canvas.offsetHeight];
    refresh();
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', refresh);
  if (coast.getBoundingClientRect().bottom > 0) dissolve(true);
}

if (painting.complete) enhance();
else painting.addEventListener('load', enhance, { once: true });
