import { writeFile } from 'node:fs/promises';
import { publicCalendar } from './github-contributions.mjs';

const today = new Date();
const results = [];
for (let year = 2025; year <= today.getUTCFullYear(); year++) {
  const entry = await publicCalendar(year, today);
  console.log(
    '%s · %d days · %d contributions',
    year,
    entry.counts.length,
    entry.counts.reduce((sum, n) => sum + n, 0)
  );
  results.push(entry);
}
// Write only after all years passed. Production builds work completely offline.
await writeFile(new URL('../client/src/data/github.json', import.meta.url), JSON.stringify(results) + '\n');
