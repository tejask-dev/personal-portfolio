import { icon } from './icons.ts';
import { profile } from '../data/profile.ts';

// Each row of a letter is a five-bit bitmap. The smile has seven columns.
// This illustration never shares its pixels or labels with the data view.
const letters = [
  [31, 4, 4, 4, 4, 4, 4], // T
  [31, 16, 16, 30, 16, 16, 31], // E
  [15, 2, 2, 2, 2, 18, 12], // J
  [14, 17, 17, 31, 17, 17, 17], // A
  [15, 16, 16, 14, 1, 1, 30], // S
  [15, 16, 16, 14, 1, 1, 30], // S
  [34, 34, 0, 65, 65, 34, 28],
];
function signature() {
  let path = '',
    wink = '';
  letters.forEach((glyph, i) => {
    const size = i === 6 ? 7 : 5;
    const offset = i === 6 ? 42 : 3 + i * 6;
    glyph.forEach((row, y) => {
      for (let x = 0; x < size; x++) {
        if (!(row & (1 << (size - 1 - x)))) continue;
        const pixel = `M${offset + x} ${y}h1v1h-1z`;
        if (i === 6 && x === 5 && !y) wink = pixel;
        else path += pixel;
      }
    });
  });
  return `<svg class="pixel-name" viewBox="0 0 53 7" role="img" aria-label="Tejass and a smiling face drawn in pixels">
    <defs>
      <pattern id="pixels" width="1" height="1" patternUnits="userSpaceOnUse"><rect x=".10" y=".10" width=".80" height=".80" rx=".15" fill="white"/></pattern>
      <mask id="pixel-screen"><rect width="53" height="7" fill="url(#pixels)"/></mask>
      <linearGradient id="signature-paint" x1="0" x2="1" y1="1" y2="0">
        <stop stop-color="#72bdc9"/><stop offset=".36" stop-color="#d2f0e5"/><stop offset=".70" stop-color="#ffe0ae"/><stop offset="1" stop-color="#ffad70"/>
      </linearGradient>
      <radialGradient id="signature-lamp" gradientUnits="userSpaceOnUse" cx="26" cy="3.5" r="6">
        <stop stop-color="#fff5cf"/><stop offset="1" stop-color="#ffdb99" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g mask="url(#pixel-screen)">
      <rect width="53" height="7" fill="#23384b"/>
      <path d="${path}" fill="url(#signature-paint)"/>
      <path d="${wink}" class="wink" fill="#ffb473"/>
      <rect class="pixel-light" width="53" height="7" fill="url(#signature-lamp)"/>
    </g>
  </svg>`;
}

export function githubBlock() {
  return `<section id="github" class="github-block" aria-labelledby="github-title">
    <header class="github-header">
      <h2 id="github-title">${icon('github')} GitHub</h2>
      <a href="${profile.socials.github}" target="_blank" rel="noreferrer">@tejask-dev ${icon('arrow-up-right')}</a>
      <div class="git-modes" role="group" aria-label="GitHub display" hidden>
        <button type="button" aria-pressed="true" data-view="signature">Pixel signature</button>
      </div>
      <noscript>Pixel signature</noscript>
    </header>
    <div class="git-sheet">${signature()}
      <div class="activity" hidden>
        <div class="calendar" role="slider" tabindex="0" aria-label="Contribution date" aria-describedby="calendar-help" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"></div>
        <span id="calendar-help" class="screen-reader">Arrow keys move a day. Page Up and Page Down move a week. Home and End jump to the first and last day.</span>
      </div>
    </div>
    <div class="git-footer" hidden>
      <span class="git-total" aria-live="polite"></span>
      <span class="git-scale" role="img" aria-label="Colour key for daily contributions, from none to one, two or three, four to seven, and eight or more">Less <i></i><i></i><i></i><i></i><i></i> More</span>
      <span class="git-picker">
        <button type="button" data-prev aria-label="Previous day">←</button>
        <span class="git-day" role="status"></span>
        <button type="button" data-next aria-label="Next day">→</button>
      </span>
    </div>
  </section>`;
}
