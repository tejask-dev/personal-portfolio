// Only the public calendar is read. A commit, PR and review can each count
// as contributions. Do not treat these as commits, repositories or hours.
const DAY = 86400000;
export const account = 'tejask-dev';

export function readCalendar(html, year, today = new Date()) {
  const start = Date.UTC(year, 0, 1);
  const until = Math.min(Date.UTC(year + 1, 0, 1) - DAY, today.getTime());
  const size = Math.floor((until - start) / DAY) + 1;
  const allDays = (Date.UTC(year + 1, 0, 1) - start) / DAY;
  if (size < 1 || !Number.isInteger(size)) throw new Error('Invalid calendar year');
  // GitHub may group by weekday. Join labels by ID, never DOM order.
  const labels = new Map();
  for (const [, id, count] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="(contribution-day-component-[\d-]+)"[^>]*>\s*(No|[\d,]+) contributions? on /g
  )) {
    labels.set(id, count === 'No' ? 0 : Number(count.replaceAll(',', '')));
  }
  const counts = Array(size).fill(null);
  for (const [tag] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const date = tag.match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1];
    const index = (Date.parse(date) - start) / DAY;
    if (!Number.isInteger(index) || index < 0 || index >= allDays) throw new Error('Calendar date mismatch');
    if (index >= size) continue;
    const n = labels.get(id);
    if (!Number.isSafeInteger(n) || n < 0 || counts[index] !== null)
      throw new Error('Missing or duplicate contribution count');
    counts[index] = n;
  }
  const heading = html.match(
    /<h2\b[^>]*id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\s+in\s+(\d{4})/
  );
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (
    counts.includes(null) ||
    !heading ||
    Number(heading[2]) !== year ||
    Number(heading[1].replaceAll(',', '')) !== total
  ) {
    throw new Error('Calendar does not match its public total');
  }
  return { year, counts };
}

export async function publicCalendar(year, today = new Date()) {
  const url = new URL('https://github.com/users/' + account + '/contributions');
  url.searchParams.set('from', year + '-01-01');
  url.searchParams.set('to', year + '-12-31');
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    headers: { 'User-Agent': 'tejasskaushik.com portfolio', 'Accept-Language': 'en-US' },
  });
  if (!response.ok) throw new Error('Public contribution calendar unavailable');
  return readCalendar(await response.text(), year, today);
}
