import { places } from './data';
import { camera, centerOn, sphere, vector } from './geo';
import { airplane } from './plane';
import { pressStamp } from './stamps';
import './flight.css';

type Point = { x: number; y: number };
type Pose = Point & { z: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const ramp = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function curve(a: Point, b: Point, c: Point, d: Point, t: number): Pose {
  const k = 1 - t;
  const value = (axis: 'x' | 'y') => a[axis]*k**3 + 3*b[axis]*t*k*k + 3*c[axis]*t*t*k + d[axis]*t**3;
  return { x: value('x'), y: value('y'), z: 1 };
}

// The scenery has one very slow turn. No particle simulation or texture request.
function sky(cx: number, cy: number, radius: number) {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({ length: 105 }, () =>
    `<circle cx="${random()*100}%" cy="${random()*100}%" r="${.3+random()}" opacity="${.1+random()*.56}"/>`).join('');
  const chart = [1.15, 1.44, 1.51, 1.96, 2.58].map((r, i) =>
    `<circle r="${radius*r}" stroke-dasharray="${i === 1 ? '1 8' : 'none'}" opacity="${i === 1 ? .42 : .11}"/>`).join('');
  return `<svg fill="#ffdcb2">${stars}
    <g transform="translate(${cx} ${cy})" fill="none" stroke="#a0d4d9">
      ${chart}
      <g stroke="#ffdcab" stroke-width="1.2" opacity=".72">
        ${[26, 147, 194, 332].map(a => `<path transform="rotate(${a}) translate(${radius*1.51})" d="M-5 0H5M0-5V5"/>`).join('')}
      </g>
    </g></svg>`;
}

function jet(ctx: CanvasRenderingContext2D) {
  const hull = new Path2D(airplane);
  const cockpit = new Path2D('M40 -4 Q46 0 40 4 L42 4 Q48 0 42 -4 Z');
  const paint = ctx.createLinearGradient(0, -40, 0, 42);
  for (const [stop, ink] of [[0,'#fffdf0'], [.44,'#ffe1b4'], [.5,'#fff9e4'], [.56,'#e9bb7d'], [1,'#f6ce8b']] as const) {
    paint.addColorStop(stop, ink);
  }
  return (pos: Pose, width: number, heading: number, lit: number, bank: number) => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(heading);
    ctx.scale(width/108, width*bank/108);
    ctx.fillStyle = '#0d2030';
    ctx.shadowBlur = width*.12;
    ctx.shadowOffsetY = width*.085;
    ctx.shadowColor = '#010a16aa';
    ctx.fill(hull);
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha *= lit;
    ctx.fillStyle = paint;
    ctx.fill(hull);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.fillStyle = '#c57b3f';
      ctx.fillRect(-15, 41, 6, 1.6);
      ctx.fillStyle = '#ffeed0';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, 15, 14, 4.6, 1.9);
      else ctx.rect(0, 15, 14, 4.6);
      ctx.fill();
      ctx.fillStyle = '#467282';
      ctx.fillRect(11, 15, 1.3, 4.5);
      ctx.fillRect(-44, 7, 4, 7);
      ctx.fillStyle = side < 0 ? '#ff8e6b' : '#75ffe7';
      ctx.fillRect(-17, 46, 5, 2.5);
      ctx.restore();
    }
    ctx.fillStyle = '#183c53';
    ctx.fill(cockpit);
    for (let i = -29; i < 36; i += 4) {
      if (i > -9 && i < 17) continue;
      ctx.fillRect(i, 2.4, 1.65, 1.45);
      ctx.fillRect(i, -3.8, 1.65, 1.45);
    }
    ctx.fillStyle = '#417684';
    ctx.fillRect(-48, -1, 19, 2);
    ctx.restore();
  };
}

export function fly(layer: HTMLElement, x: number, y: number, finish: () => void) {
  const start = Number(layer.dataset.takeoff);
  const globe = document.querySelector<HTMLCanvasElement>('[data-globe]');
  if (!globe || !window.Path2D || performance.now() - start > 450) return finish();
  // Without a cross-document snapshot there's no paper behind the silhouette.
  // Start it already gold against the night sky in those browsers.
  const fromPass = 'activeViewTransition' in document && Boolean(document.activeViewTransition);
  const w = innerWidth, h = innerHeight, wide = w > h;
  const a = Math.min(w * .398, h * .423, 448);
  const radius = a * .68, cx = w/2, cy = h*.58;
  const size = Math.min(w*.123, h*.089, 96);
  const typeY = (cy - radius * 1.15 - size * 1.6) / 2;
  layer.innerHTML = `<div class="flight-sky">${sky(cx,cy,radius)}</div>
    <div class="flight-type" style="top:${typeY}px;--flight-size:${size}px">
      <small>TK 007 <i></i> NYC</small>
      <div><span>Get</span> <span>to</span> <span>know</span> <span>me<b>.</b></span></div>
    </div><canvas></canvas>`;
  const wash = layer.querySelector<HTMLElement>('.flight-sky')!;
  const text = [...layer.querySelectorAll<HTMLElement>('.flight-type span, .flight-type small')];
  const screen = layer.querySelector('canvas')!;
  const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3100000/(w*h)));
  screen.width = Math.round(w*dpr);
  screen.height = Math.round(h*dpr);
  const ctx = screen.getContext('2d');
  if (!ctx) return finish();
  ctx.scale(dpr, dpr);
  const airplane = jet(ctx);
  const origin = { x: x*w, y: y*h };
  const nyc = places.visited[0];
  const pin = camera(centerOn(nyc)).project(vector(nyc));
  const beginOrbit = 680, bank = 1760, landing = 2380, stop = 2690;
  // The portrait's ticket sits on the left on a phone and on the right
  // on a wide screen. Choose the near arc to match the direction of travel.
  const right = x > .48;
  const tilt = right ? -.37 : .26;
  const enter = right ? 2.44 : 1.23;
  const leave = right ? 5.38 : 5.16;
  const ca = Math.cos(tilt), sa = Math.sin(tilt);
  let destination: Point = { x: cx, y: cy };
  // A tilted circle in 3D. Paint the far arc before the actual rotating
  // world and the near arc after it. The silhouette disappears at the limb.
  function orbit(theta: number, tangent = 0): Pose {
    const sin = Math.sin(theta), cos = Math.cos(theta);
    const u = a * (sin + tangent * cos), v = a * .54 * (cos - tangent * sin);
    return { x: cx + ca*u - sa*v, y: cy + sa*u + ca*v, z: cos };
  }
  const first = orbit(enter), last = orbit(leave);
  // Use the exact tangents of the projected ellipse for both cubic joins.
  const entry = orbit(enter, -(right ? .55 : .82)), exit = orbit(leave, .55);
  const kick = Math.min(a * .50, (w-origin.x) * .70, origin.y * .66);
  const climb = { x: origin.x + kick, y: origin.y - kick };
  function at(t: number): Pose {
    if (t < beginOrbit) {
      const progress = t / beginOrbit;
      const f = progress * (.35 + 1.3*progress - .65*progress*progress);
      return { ...curve(origin, climb, entry, first, f), z: mix(1, first.z, ramp(f, .32, 1)) };
    }
    if (t <= bank) return orbit(mix(enter, leave, (t - beginOrbit)/(bank - beginOrbit)));
    const glide = { x: destination.x - a * .26, y: destination.y + a * .16 };
    const f = Math.min(1, (t - bank)/(landing - bank));
    return curve(last, exit, glide, destination, f);
  }
  // Measure once in screen space. Every visible segment keeps its own dash
  // phase, even as its tail recedes or passes behind the globe.
  const samples: (Pose & { length: number })[] = [];
  function trace() {
    samples.length = 0;
    let length = 0;
    for (let i = 0; i <= landing; i += 10) {
      const p = at(i), prev = samples.at(-1);
      if (prev) length += Math.hypot(p.x - prev.x, p.y - prev.y);
      samples.push({ ...p, length });
    }
  }
  function contrail(g: CanvasRenderingContext2D, t: number, front: boolean) {
    const from = Math.max(0, Math.floor((t - 1030) / 10));
    const to = Math.min(Math.floor(t/10), samples.length - 1);
    g.save();
    g.globalAlpha *= ramp(t, 65, 235) * (1 - ramp(t, landing - 220, stop - 65));
    g.strokeStyle = '#ffdbab';
    g.lineWidth = wide ? 1.55 : 1.35;
    g.lineCap = 'round';
    g.setLineDash([3, 7]);
    let connected = false;
    for (let i = from; i <= to; i++) {
      const p = samples[i];
      if ((p.z >= 0) !== front) {
        if (connected) g.stroke();
        connected = false;
      } else if (connected) g.lineTo(p.x, p.y);
      else {
        g.beginPath();
        g.lineDashOffset = p.length;
        g.moveTo(p.x, p.y);
        connected = true;
      }
    }
    if (connected) g.stroke();
    g.restore();
  }

  layer.classList.add('in-flight');
  function draw(time: number) {
    if (!layer.isConnected || !ctx) return;
    const t = Math.max(0, time - start);
    const rect = globe!.getBoundingClientRect();
    if (t >= stop || scrollY > 5) return finish();
    const ready = rect.width >= 5 && globe!.closest('.map-ready');
    if (t > 580 && !ready) {
      // Keep the last painted frame while the readable journal comes through.
      // Direct input still dismisses instantly via the boarding handler.
      layer.classList.add('at-altitude');
      layer.classList.remove('in-flight');
      if (!layer.animate) return finish();
      layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
        .finished.then(finish, finish);
      return;
    }
    const scale = rect.width / sphere.size;
    const finalR = sphere.radius * scale;
    const finalX = rect.left + sphere.cx * scale;
    const finalY = rect.top + sphere.cy * scale;
    const dx = finalX + finalR*pin.x, dy = finalY + finalR*pin.y;
    if (!samples.length || dx !== destination.x || dy !== destination.y) {
      destination = { x: dx, y: dy };
      trace();
    }
    const arrive = ramp(t, 1600, landing);
    const reveal = ramp(t, 130, 600);
    const r = mix(radius * (.72 + .28*reveal), finalR, arrive);
    const px = mix(cx, finalX, arrive), py = mix(cy, finalY, arrive);
    const ratio = r / sphere.radius;
    const cover = (fromPass ? ramp(t, 25, 375) : 1) * (1 - ramp(t, 1690, landing));
    if (t > 540 && !layer.classList.contains('at-altitude')) layer.classList.add('at-altitude');
    if (t >= landing - 45 && !layer.classList.contains('landed')) {
      layer.classList.add('landed');
      const stamp = document.querySelector<HTMLElement>('.passport-mark');
      if (stamp) pressStamp(stamp);
    }
    wash.style.opacity = String(cover);
    text.forEach((el, i) => {
      const on = ramp(t, 170 + i*54, 540 + i*54);
      const off = ramp(t, 1380 + i*31, 1700 + i*31);
      el.style.opacity = String(on * (1 - off));
      el.style.transform = 'translateY(' + (14*(1-on) - 9*off) + 'px)';
    });

    ctx.clearRect(0, 0, w, h);
    const pose = at(t), before = at(Math.max(0, t-2)), after = at(t+2);
    const heading = Math.atan2(after.y-before.y, after.x-before.x);
    const width = mix(24, Math.min(150, .46*a), ramp(t, 0, 410)) *
      (.83 + .17*pose.z) * (1 - .92*ramp(t, 1830, landing));
    const drawPlane = () => {
      if (t >= landing) return;
      ctx.save();
      ctx.globalAlpha = 1 - ramp(t, landing - 90, landing);
      airplane(pose, width, heading, fromPass ? ramp(t, 0, 130) : 1, .68 + .32*Math.abs(pose.z));
      ctx.restore();
    };
    contrail(ctx, t, false);
    if (pose.z < 0) drawPlane();
    // The source keeps its normal pointer handling and draws its own pins.
    // Copy that live frame, including the changing coastlines, at device scale.
    ctx.globalAlpha = reveal;
    if (ready) ctx.drawImage(globe!, px - sphere.cx*ratio, py - sphere.cy*ratio, sphere.size*ratio, sphere.size*ratio);
    ctx.globalAlpha = 1;
    contrail(ctx, t, true);
    if (pose.z >= 0) drawPlane();
    if (t >= landing - 80) {
      const f = (t - landing + 80)/(stop - landing + 80);
      ctx.beginPath();
      ctx.arc(destination.x, destination.y, 4 + 34*f, 0, Math.PI*2);
      ctx.strokeStyle = 'rgba(255,211,148,' + (1-f) + ')';
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
