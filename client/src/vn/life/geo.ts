import type { Point } from './data.ts';

export const RAD = Math.PI / 180;
export const wrap = (angle: number) => ((angle + 180) % 360 + 360) % 360 - 180;
export const clampLat = (value: number) => Math.max(-86, Math.min(86, value));
export type Vector = { x: number; y: number; z: number };
// The landing animation and pin hit targets use the same projection.
export const sphere = { cx: 300, cy: 282, radius: 244, size: 600 };
export const centerOn = (p: Point) => ({ lat: clampLat(p.lat - 7), lon: wrap(p.lon - 11) });
export function vector({ lat, lon }: Point): Vector {
  const cos = Math.cos(lat * RAD);
  return { x: cos * Math.sin(lon * RAD), y: Math.sin(lat * RAD), z: cos * Math.cos(lon * RAD) };
}

// Orthographic projection. One camera is shared by the halftone, pins and
// hit tests. The inverse works in the same unit circle as the drawing.
export function camera(center: Point) {
  const sl = Math.sin(center.lon * RAD), cl = Math.cos(center.lon * RAD);
  const sp = Math.sin(center.lat * RAD), cp = Math.cos(center.lat * RAD);
  function project({ x, y, z }: Vector): Vector {
    const depth = x * sl + z * cl;
    return { x: x * cl - z * sl, y: depth * sp - y * cp, z: y * sp + depth * cp };
  }
  function invert(x: number, y: number): Point | undefined {
    const r2 = x * x + y * y;
    if (r2 > 1) return;
    const z = Math.sqrt(1 - r2);
    return { lat: Math.asin(Math.min(1, Math.max(-1, sp * z - cp * y))) / RAD,
      lon: wrap(center.lon + Math.atan2(x, cp * z + sp * y) / RAD) };
  }
  return { project, invert };
}

// Resample at a constant surface spacing so the poles don't become a solid blob.
export function halftone(bitmap: Uint8Array) {
  if (bitmap.length !== 720 * 360 / 8) throw new Error('Invalid coastline grid');
  const dots: Vector[] = [];
  const spacing = 1.04;
  for (let lat = -89; lat < 90; lat += spacing) {
    const row = Math.floor((90 - lat) * 2) * 90;
    const stride = spacing / Math.cos(lat * RAD);
    for (let lon = -180 + stride / 2; lon < 180; lon += stride) {
      const x = Math.floor((lon + 180) * 2);
      if (bitmap[row + (x >> 3)] & (1 << (x & 7))) dots.push(vector({ lat, lon }));
    }
  }
  return dots;
}
