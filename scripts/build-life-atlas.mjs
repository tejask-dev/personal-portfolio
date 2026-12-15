/** Offline data for the /life globe. Re-run only to refresh the two small assets.
 * Natural Earth v5.1.2, public domain. The registry and a browser need no map keys.
 * Usage: node scripts/build-life-atlas.mjs [optional directory with land.json, cities.json and countries.json]
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const target = new URL('../client/public/portfolio/life/', import.meta.url);
async function read(key, source, hash) {
  const data = process.argv[2] ? await readFile(join(process.argv[2], key + '.json')) :
    Buffer.from(await (await fetch('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/' + source + '.geojson')).arrayBuffer());
  if (createHash('sha256').update(data).digest('hex') !== hash) throw new Error('Verify the new ' + key + ' dataset');
  return JSON.parse(data).features;
}
const land = await read('land', 'ne_110m_land', '9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9');
// Half-degree cells. Fill the polygon rings with an even/odd scan across
// the middle of each row, then pack the result into one bit per cell.
const bitmap = Buffer.alloc(720 * 360 / 8);
for (const { geometry } of land) {
  if (geometry.type !== 'Polygon') throw new Error('Expected land polygons');
  const rows = Array.from({ length: 360 }, () => []);
  for (const ring of geometry.coordinates) {
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1], [x1, y1] = ring[i];
      const start = Math.ceil(2 * (90 - Math.max(y0, y1)) - .5);
      const end = Math.ceil(2 * (90 - Math.min(y0, y1)) - .5);
      for (let y = start; y < end; y++) {
        const lat = 90 - (y + .5) / 2;
        const x = 180 + x0 + (x1 - x0) * (lat - y0) / (y1 - y0);
        rows[y].push(Math.ceil(x * 2 - .5));
      }
    }
  }
  rows.forEach((points, y) => {
    points.sort((a, b) => a - b);
    for (let i = 0; i < points.length; i += 2) {
      for (let x = points[i]; x < points[i + 1]; x++) bitmap[y * 90 + (x >> 3)] |= 1 << (x & 7);
    }
  });
}
await writeFile(new URL('land.bin', target), bitmap);

const features = await read('cities', 'ne_50m_populated_places_simple', '8e70756b39fae9bcdc1e332bfc510c024c5edd3a13203ffd20092ee37b61d978');
const cities = features.map(({ properties: p, geometry: g }) =>
  [p.name.trim().replace(/\s+/g, ' '), p.iso_a2 === '-99' ? p.adm0name : p.iso_a2, ...g.coordinates.map(v => Number(v.toFixed(2)))]);
const regions = await read('countries', 'ne_50m_admin_0_countries', '3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb');
// Region anchors are cartographic label positions. They are not travel claims.
const labels = regions.map(({ properties: p }) => [
  p.NAME_EN.length <= 20 ? p.NAME_EN : p.NAME,
  p.CONTINENT === 'Seven seas (open ocean)' ? 'Islands' : p.CONTINENT,
  Number(p.LABEL_X.toFixed(2)), Number(p.LABEL_Y.toFixed(2))
]);
await writeFile(new URL('cities.json', target), JSON.stringify([...cities.reverse(), ...labels]) + '\n');
