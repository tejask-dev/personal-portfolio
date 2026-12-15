import { publicCalendar } from '../scripts/github-contributions.mjs';

// No user-supplied URLs, tokens, query parameters or visitor information
// are sent upstream. The static portfolio includes its own last good data.
export default async function activity(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return response.status(405).end();
  }
  try {
    const today = new Date();
    const year = await publicCalendar(today.getUTCFullYear(), today);
    response.setHeader('Cache-Control', 'public, max-age=300, s-maxage=21600, stale-while-revalidate=86400');
    return response.status(200).json(year);
  } catch {
    response.setHeader('Cache-Control', 'no-store');
    return response.status(503).end();
  }
}
