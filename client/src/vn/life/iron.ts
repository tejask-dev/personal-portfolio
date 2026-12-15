import { lifts } from './data';

type Pair = [number, number];
const metal = '#102333', edge = '#e8c797', shadow = '#071624';

// The two segments keep their lengths as a hand or the leg press carriage
// travels. Solve in the plane of the cutout and choose the visible joint.
function bend(a: Pair, b: Pair, first: number, second: number, side: 1 | -1): Pair {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  const along = (length * length + first * first - second * second) / (2 * length);
  const height = side * Math.sqrt(Math.max(0, first * first - along * along));
  return [a[0] + (dx * along - dy * height) / length, a[1] + (dy * along + dx * height) / length];
}
function segments(start: Pair, mid: Pair, end: Pair, width: number) {
  return `<g stroke-linecap="round" fill="none" stroke-linejoin="round">
    <path d="M${start}L${mid} ${end}" stroke="${edge}" stroke-width="${width + 2}"/>
    <path d="M${start}L${mid} ${end}" stroke="${metal}" stroke-width="${width}"/>
    <path d="M${start}L${mid}" stroke="${metal}" stroke-width="${width + 3}"/></g>`;
}
function plate(x: number, y: number, r: number) {
  return `<g transform="translate(${x} ${y})">
    <circle r="${r}" stroke="${edge}" stroke-width="1.5" fill="${shadow}"/>
    <circle r="${r - 5}" fill="url(#metal-casting)" stroke="#566568"/>
    <circle r="${r * .43}" fill="${metal}" stroke="#657477"/>
    <circle r="6" fill="${edge}"/><circle r="4" fill="${metal}"/>
    <path d="M${-r * .58} ${r * .47}q${r * .58} ${r * .53} ${r * 1.16} 0" fill="none" stroke="#7d847a" stroke-width="2"/>
  </g>`;
}
function bench(t: number) {
  const hand: Pair = [330 + 17 * t, 309 - 68 * t], shoulder: Pair = [350, 369];
  const elbow = bend(shoulder, hand, 66, 65, -1);
  return `<path d="M78 480h391" stroke="${metal}" stroke-width="6"/>
    <path d="M174 480h28l-5-16-9-3-3-78 62 11 10-22-75-7q-12 0-13 17l2 79-22 9q-6 8 2 10Z"/>
    <rect x="209" y="395" width="233" height="16" rx="6"/>
    <path d="M237 409v69h-15v-69m200 0v69h-14v-69"/>
    <path d="M229 378q40 5 65-10t74-9l16 6v20l-33 8H237Z"/>
    <path d="M371 371l10-17 3-12 10 1 2-7q47-8 39 37-3 23-29 21l-31-12Z"/>
    <path d="M246 379 170 354q-13-5-17 11l-14 85-8 6-16 3q-10 5-8 12h49l12-80 64 16q22 2 31-16Z" stroke="${edge}" stroke-width="1.6"/>
    <path d="M111 466h45m-6 9h47" fill="none" stroke="${edge}" stroke-width="3"/>
    ${segments(shoulder, elbow, hand, 18)}
    ${plate(hand[0], hand[1], 43)}`;
}
function sled(t: number) {
  const hip: Pair = [226, 424], foot: Pair = [306 + t * 70, 329 - t * 62];
  const knee = bend(hip, foot, 119, 103, -1);
  const [x, y] = foot;
  return `<path d="M158 477h286M231 468l237-209M422 471V305M143 361l72 90h64" stroke="${metal}" stroke-width="13" fill="none" stroke-linejoin="round"/>
    <path d="M226 425 149 332l13-11 101 91 2 30h-48Z"/>
    <path d="M147 339q-32-23-7-46t44 13l-1 9 9 6-17 19-5 8Z"/>
    ${segments(hip, knee, foot, 26)}
    ${segments([180,354], [188,404], [230,415], 16)}
    <path d="M204 418h60m-32-9v32" stroke="${metal}" stroke-width="11"/>
    <g transform="translate(${x} ${y}) rotate(-42)">
      <rect x="2" y="-58" width="13" height="133" rx="4"/>
      <path d="M-9-27h13v49h-25l4-22Z"/>
      <path d="M9-17h44v88H9Z"/>
      ${plate(39, 18, 37)}
    </g>`;
}
function overhead(t: number) {
  const hand: Pair = [190 + 41 * t, 323 - t * 87], shoulder: Pair = [265, 350];
  const elbow = bend(shoulder, hand, 64, 60, -1);
  const arm = `${segments(shoulder, elbow, hand, 19)}
    <g transform="translate(${hand[0]} ${hand[1]})">
    <rect x="-47" y="-4" width="94" height="8" rx="3"/>
    ${[-1, 1].map(side => `<g transform="scale(${side} 1)">
      <rect x="16" y="-23" width="16" height="46" rx="4" stroke="${edge}" stroke-width="1.3"/>
      <rect x="32" y="-20" width="11" height="40" rx="3" stroke="${edge}" stroke-width="1.3"/>
    </g>`).join('')}
    </g>`;
  return `<rect x="254" y="344" width="92" height="121" rx="10" fill="${shadow}"/>
    ${arm}<g transform="translate(600) scale(-1 1)">${arm}</g>
    <path d="M289 332v-9q-10-5-11-23-4-27 19-29 30-3 25 29l-3 16-10 9v7l32 9 7 22-14 34 8 60h-84l7-60-14-34 7-22Z"/>
    <path d="M268 347q7 34 32 31t32-31l-6-8q-15 53-52 1Z" fill="${shadow}"/>
    <text x="300" y="411" fill="${edge}" text-anchor="middle" font-size="27" font-family="Instrument Serif" font-style="italic">tk.</text>
    <path d="M257 428q-25-9-33 12l12 25 24 11h86l21-29q4-22-19-18l-47 10Z"/>
    <path d="M214 464h172" stroke="${shadow}" stroke-width="12" stroke-linecap="round"/>`;
}
const drawings = [bench, sled, overhead];

function medal(index: number) {
  const lift = lifts[index];
  const accent = ['#ffc592', '#a8d7c9', '#ffaf81'][index];
  return `<svg viewBox="0 0 600 600" aria-hidden="true" fill="${metal}" focusable="false">
    <defs>
      <linearGradient id="metal-casting" x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#637579"/><stop offset=".24" stop-color="#263b4a"/><stop offset=".49" stop-color="#0f2231"/>
        <stop offset=".77" stop-color="#3a4e55"/><stop offset="1" stop-color="#112532"/>
      </linearGradient>
      <linearGradient id="gym-light" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#ffedc4"/><stop offset=".59" stop-color="${accent}"/><stop offset="1" stop-color="${index === 1 ? '#4b9894' : '#dc7049'}"/></linearGradient>
      <clipPath id="inside-plate"><circle cx="300" cy="300" r="202"/></clipPath>
      <path id="rim-text" d="M73 300a227 227 0 0 1 454 0"/>
      <path id="rim-bottom" d="M60 300a240 240 0 0 0 480 0"/>
    </defs>
    <circle cx="300" cy="300" r="266" fill="url(#metal-casting)" stroke="#8b9391" stroke-width="1.5"/>
    <circle cx="300" cy="300" r="260" fill="none" stroke="#021223" stroke-width="4"/>
    <circle cx="300" cy="300" r="252" fill="#112634" stroke="#697982"/>
    <circle cx="300" cy="300" r="211" fill="url(#metal-casting)" stroke="#071420" stroke-width="3"/>
    <g font-family="Menlo, monospace" text-anchor="middle" font-size="19" letter-spacing="4.8" fill="#fff0cf">
      <text><textPath href="#rim-text" startOffset="50%">${lift.name.toUpperCase()}</textPath></text>
      <text><textPath href="#rim-bottom" startOffset="50%">T K &nbsp; • &nbsp; TRAINING LOG</textPath></text>
    </g>
    <path fill="none" d="M76 246a226 226 0 0 0 0 108M524 246a226 226 0 0 1 0 108" stroke="#040f1a" stroke-linecap="round" stroke-width="18"/>
    <g clip-path="url(#inside-plate)">
      <rect x="95" y="95" width="410" height="410" fill="url(#gym-light)"/>
      <circle cx="300" cy="325" r="125" fill="#fff5d1" opacity=".32"/>
      <g stroke="${metal}" opacity=".2">${Array.from({ length: 18 }, (_, i) => `<path d="M90 ${331 + i * 10}h420"/>`).join('')}</g>
      <text x="300" y="210" font-style="italic" font-family="Instrument Serif,serif" font-size="97" letter-spacing="-2.5" text-anchor="middle">${lift.weight}<tspan font-size="39"> lb</tspan></text>
      <g data-athlete transform="${index === 0 ? 'translate(80 49) scale(.76)' : index === 1 ? 'translate(20 27) scale(.92)' : ''}">${drawings[index](0)}</g>
    </g>
    <circle cx="300" cy="300" r="263" data-effort pathLength="1" transform="rotate(-90 300 300)" fill="none" stroke="${accent}" stroke-width="6" stroke-dasharray="1" stroke-dashoffset="1"/>
    </svg>`;
}

export function training(chapter: HTMLElement, still: () => boolean) {
  const art = chapter.querySelector<HTMLElement>('.iron-art')!;
  const press = chapter.querySelector<HTMLButtonElement>('[data-press]')!;
  const reset = chapter.querySelector<HTMLButtonElement>('[data-reset]')!;
  const count = chapter.querySelector<HTMLElement>('.lift-count')!;
  const choices = [...chapter.querySelectorAll('.lift-list li')].map((item, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.lift = String(i);
    button.append(...item.childNodes);
    item.append(button);
    return button;
  });
  const totals = lifts.map(() => 0);
  let index = 0;
  let frame = 0;
  let cycle = 0;

  function draw(t: number) {
    art.querySelector('[data-athlete]')!.innerHTML = drawings[index](t);
  }
  function stop() {
    cancelAnimationFrame(frame);
    if (frame) draw(0);
    frame = 0;
  }
  function update() {
    const n = totals[index];
    const lift = lifts[index];
    const goal = 'reps' in lift ? lift.reps : 0;
    const finished = !!goal && n >= goal;
    press.textContent = finished ? 'New set' : 'Lift a rep';
    reset.disabled = n === 0;
    count.textContent = finished ? goal + ' of ' + goal + ' · You matched my set!' : 'Your reps · ' + n + (goal ? ' of ' + goal : '');
    art.querySelector('[data-effort]')!.setAttribute('stroke-dashoffset', String(1 - (goal ? n / goal : 0)));
  }
  function select(next: number) {
    stop();
    index = next;
    choices.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    art.innerHTML = medal(index);
    if (!still() && art.animate) art.animate([{ opacity: .2, transform: 'rotate(-10deg) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 440, easing: 'ease-out' });
    update();
  }
  function clear() {
    // Reset becomes disabled at zero. Keep keyboard focus in the set.
    if (document.activeElement === reset) press.focus({ preventScroll: true });
    stop();
    totals[index] = 0;
    update();
  }
  function lift() {
    const exercise = lifts[index];
    if ('reps' in exercise && totals[index] >= exercise.reps) return clear();
    stop();
    totals[index]++;
    update();
    if (still()) return;
    cycle = performance.now();
    const run = (time: number) => {
      const t = still() ? 1 : Math.min(1, Math.max(0, (time - cycle) / 840));
      draw(Math.sin(Math.PI * t) ** 1.42);
      frame = t < 1 ? requestAnimationFrame(run) : 0;
    };
    frame = requestAnimationFrame(run);
  }
  choices.forEach((button, i) => {
    button.addEventListener('click', () => select(i));
  });
  press.addEventListener('click', lift);
  reset.addEventListener('click', clear);
  art.addEventListener('click', lift);
  chapter.querySelector<HTMLElement>('[data-reps]')!.hidden = false;
  select(index);
  return stop;
}
