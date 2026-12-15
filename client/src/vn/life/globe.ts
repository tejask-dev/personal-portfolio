import type { Place, Point } from './data';
import { camera, centerOn, clampLat, halftone, sphere, vector, wrap, type Vector } from './geo';

const { radius, cx, cy } = sphere;
const tau = 2 * Math.PI;
const colors = ['#355969', '#427281', '#528899', '#6aa3ae', '#83b6b8', '#a8cccc', '#d3ddcb', '#fae4bb', '#ffd097'];
type Pin = Place & { position: Vector };
type Cursor = { x: number; y: number };

function grid() {
  const lines: Vector[][] = [];
  for (let lon = -180; lon < 180; lon += 20) {
    lines.push(Array.from({ length: 91 }, (_, i) => vector({ lon, lat: i * 2 - 90 })));
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    lines.push(Array.from({ length: 181 }, (_, i) => vector({ lat, lon: i * 2 - 180 })));
  }
  return lines;
}

// Static shading and engraving are cached. Only rotating geography and the
// little area of type under the pointer are drawn during an interaction.
function ground(ctx: CanvasRenderingContext2D) {
  ctx.translate(cx, cy);
  const ring = (r: number) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, tau); };
  const sun = ctx.createRadialGradient(-130, -155, 0, -20, -20, 305);
  sun.addColorStop(0, '#356170');
  sun.addColorStop(.46, '#194355');
  sun.addColorStop(.89, '#0c2437');
  sun.addColorStop(1, '#091b2b');
  ring(radius);
  ctx.fillStyle = sun;
  ctx.shadowColor = '#85ddd230';
  ctx.shadowBlur = 38;
  ctx.fill();
  ctx.shadowBlur = 0;
  const rim = ctx.createLinearGradient(-160, -168, 170, 144);
  rim.addColorStop(0, '#ffdfae');
  rim.addColorStop(.55, '#87d0e0ae');
  rim.addColorStop(1, '#48738c66');
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.lineWidth = .7;
  ctx.globalAlpha = .4;
  ring(radius + 5);
  ctx.stroke();
  for (let i = 0; i < 180; i++) {
    ctx.save();
    ctx.rotate(i * tau / 180);
    ctx.globalAlpha = i % 5 ? .47 : .9;
    ctx.beginPath();
    ctx.moveTo(0, 254);
    ctx.lineTo(0, i % 5 ? 258 : 265);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffcf94';
  ctx.beginPath();
  ctx.moveTo(0, -271);
  ctx.lineTo(-4.2, -253);
  ctx.lineTo(0, -255);
  ctx.lineTo(4.2, -253);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = '12px Menlo, monospace';
  ctx.fillText('N', 0, -274);
}

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, picked: boolean, focus: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, picked ? 6 : 4, 0, tau);
  ctx.fillStyle = picked ? '#ffae62' : '#fff5db';
  ctx.strokeStyle = '#0c2034';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  if (picked) {
    ctx.strokeStyle = '#ffd39b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 11 + 18 * focus, 0, tau);
    ctx.stroke();
    ctx.fillStyle = '#fff4db';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, tau);
    ctx.fill();
  }
  ctx.restore();
}

export async function makeGlobe(canvas: HTMLCanvasElement, select: (i: number) => void,
    showPin: (p: Point) => void, still: () => boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const response = await fetch(import.meta.env.BASE_URL + 'portfolio/life/land.bin');
  if (!response.ok) throw new Error('No coastline');
  const dots = halftone(new Uint8Array(await response.arrayBuffer()));
  const lines = grid();
  const back = document.createElement('canvas');
  const size = Math.max(600, Math.min(1350, Math.round((canvas.clientWidth || 540) * devicePixelRatio)));
  canvas.width = canvas.height = back.width = back.height = size;
  const plate = back.getContext('2d')!;
  plate.scale(size / 600, size / 600);
  ground(plate);
  ctx.scale(size / 600, size / 600);
  ctx.translate(cx, cy);
  let center: Point = { lon: -115, lat: 23 };
  let pins: Pin[] = [];
  let active = -1;
  let guest = false;
  let frame = 0;
  let hover: Cursor | undefined;
  let inkTime = 0;
  let flight: { from: Point; end: Point; start: number; duration: number; intro?: HTMLElement } | undefined;
  let drag: (Cursor & { pointer: number; from: Point; moved: boolean }) | undefined;

  function nearest(cursor: Cursor) {
    const { project } = camera(center);
    let index = -1, distance = 18;
    pins.forEach((pin, i) => {
      const p = project(pin.position);
      const d = Math.hypot(cursor.x - radius * p.x, cursor.y - radius * p.y);
      if (p.z > 0 && d < distance) { index = i; distance = d; }
    });
    return index;
  }
  function animate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(time: number) {
    frame = 0;
    let swell = 0;
    if (flight) {
      const instant = still() || (flight.intro && !flight.intro.isConnected);
      const t = instant ? 1 : Math.min(1, Math.max(0, (time - flight.start) / flight.duration));
      const f = t * t * (3 - 2 * t);
      center = {
        lon: wrap(flight.from.lon + wrap(flight.end.lon - flight.from.lon) * f),
        lat: flight.from.lat + (flight.end.lat - flight.from.lat) * f,
      };
      swell = Math.sin(Math.PI * t);
      if (t === 1) flight = undefined;
      else animate();
    }
    const { project } = camera(center);
    ctx!.clearRect(-cx, -cy, 600, 600);
    ctx!.drawImage(back, -cx, -cy, 600, 600);
    ctx!.beginPath();
    for (const line of lines) {
      let visible = false;
      for (const point of line) {
        const { x, y, z } = project(point);
        if (z >= 0) {
          if (visible) ctx!.lineTo(radius * x, radius * y);
          else ctx!.moveTo(radius * x, radius * y);
        }
        visible = z >= 0;
      }
    }
    ctx!.strokeStyle = '#aad5dc3f';
    ctx!.lineWidth = .75;
    ctx!.stroke();

    const batches = colors.map(() => new Path2D());
    const trail = hover && !still() ? Math.max(0, 1 - (time - inkTime) / 540) : 0;
    if (trail > 0) animate();
    else hover = undefined;
    ctx!.font = 'bold 8px Menlo, monospace';
    ctx!.fillStyle = '#ffda9f';
    for (let i = 0; i < dots.length; i++) {
      const v = project(dots[i]);
      if (v.z < .025) continue;
      const x = radius * v.x, y = radius * v.y;
      const light = .5 + .37 * v.z - .32 * v.x - .33 * v.y + ((i * 17 % 41) / 41 - .5) * .15;
      const shade = Math.min(8, Math.max(0, Math.floor(light * 7.4)));
      if (hover && (x - hover.x) ** 2 + (y - hover.y) ** 2 < 3000 * trail && i % 2 === 0) {
        ctx!.fillText('~+*x;:.'[i % 7], x - 2, y + 2);
      } else {
        const r = .65 + v.z * .94;
        const path = batches[shade];
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, tau);
      }
    }
    batches.forEach((batch, i) => {
      ctx!.fillStyle = colors[i];
      ctx!.fill(batch);
    });
    pins.forEach((pin, i) => {
      const { x, y, z } = project(pin.position);
      if (z > 0) drawPin(ctx!, radius * x, radius * y, i === active, swell);
    });
  }

  function focus(list: Place[], index: number, suggest: boolean) {
    drag = undefined;
    hover = undefined;
    guest = suggest;
    active = index;
    pins = list.map(item => ({ ...item, position: vector(item) }));
    const place = pins[active];
    if (place) {
      const end = centerOn(place);
      const intro = document.querySelector<HTMLElement>('[data-takeoff]');
      if (intro) {
        // Start over the Pacific. The orbit lands at the exact same settled
        // camera as an ordinary selection, even if land arrived late.
        flight = { from: { lon: end.lon - 148, lat: 5 }, end, start: Number(intro.dataset.takeoff), duration: 1960, intro };
      } else {
        flight = { from: center, end, start: performance.now(), duration: 590 + 3.6 * Math.abs(wrap(end.lon - center.lon)) };
      }
    } else flight = undefined;
    animate();
  }
  function position(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 600 / rect.width - cx,
      y: (event.clientY - rect.top) * 600 / rect.height - cy };
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const here = position(event);
    if (Math.hypot(here.x, here.y) > radius + 8) return;
    flight = undefined;
    drag = { ...here, pointer: event.pointerId, from: center, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const here = position(event);
    if (drag && event.pointerId === drag.pointer) {
      if (Math.hypot(drag.x - here.x, drag.y - here.y) > 5) drag.moved = true;
      if (drag.moved) {
        center = { lon: wrap(drag.from.lon + (drag.x - here.x) * .32),
          lat: clampLat(drag.from.lat + (here.y - drag.y) * .32) };
        hover = undefined;
        animate();
      }
    } else if (!drag && event.pointerType !== 'touch') {
      canvas.style.cursor = nearest(here) >= 0 ? 'pointer' : guest ? 'crosshair' : 'grab';
      if (still()) return;
      hover = here;
      inkTime = performance.now();
      animate();
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.pointer) return;
    const point = position(event);
    const pressed = !drag.moved;
    drag = undefined;
    if (!pressed) return;
    if (guest) {
      const target = camera(center).invert(point.x / radius, point.y / radius);
      if (target) showPin(target);
    } else {
      const index = nearest(point);
      if (index !== -1) select(index);
    }
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  canvas.addEventListener('pointercancel', () => { drag = undefined; });
  document.addEventListener('visibilitychange', () => { drag = undefined; hover = undefined; });
  return focus;
}
