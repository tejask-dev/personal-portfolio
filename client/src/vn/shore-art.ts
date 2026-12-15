import type { CaseStudyContent } from '../data/caseStudyContent.ts';
import { icon } from './icons.ts';

export const signet = '<span class="monogram">tk<span>.</span></span>';

export function shoreline(base: string) {
  return `<div class="scenery">
    <div class="coast-scene" aria-hidden="true">
      <div class="coast-frame">
        <noscript><img class="coast-art" width="1672" height="941" alt="" fetchpriority="high" src="${base}portfolio/shore-dusk.avif"></noscript>
        <div class="lighthouse"><i class="beacon"></i><i class="lamp"></i></div>
        <div class="glints">${glints()}</div>
        <div class="night-sky"><i></i><i></i><i></i></div>
      </div>
      <canvas class="letters"></canvas>
    </div>
    <div class="scene-tools" role="group" aria-label="Shoreline appearance" hidden>
      <button type="button" class="sky-auto" aria-label="Auto, follow local time" aria-pressed="true">${icon('clock')}<span>Auto</span></button>
      <div class="sky-choices" role="group" aria-label="Light">
        <button type="button" data-sky="dawn" aria-pressed="false">${icon('sunrise')}Dawn</button>
        <button type="button" data-sky="dusk" aria-pressed="true">${icon('sunset')}Dusk</button>
        <button type="button" data-sky="night" aria-pressed="false">${icon('moon')}Night</button>
      </div>
      <button type="button" class="letter-toggle" aria-label="ASCII art" aria-pressed="false" title="Draw the shore with characters" hidden>ASCII</button>
      <button type="button" class="scene-toggle" hidden>Pause scenery</button>
      <span role="status" class="sky-status"></span>
    </div>
  </div>`;
}

// Shimmer within the two painted reflections. Stable positions keep the server and client in sync.
function glints() {
  return Array.from({ length: 36 }, (_, i) => {
    const lamp = i % 4 === 0;
    const depth = ((i * 19) % 37) / 37;
    const spread = ((i * 13) % 29) / 29 - 0.5;
    const x = (lamp ? 79.8 : 65) + spread * (lamp ? 3 : 7 + depth * 14);
    return `<i style="left:${x.toFixed(1)}%;top:${((lamp ? 74 : 70) + depth * 22).toFixed(1)}%;width:${(0.28 + depth * 1.45).toFixed(2)}%;animation-delay:-${((i * 7) % 32) / 10}s"></i>`;
  }).join('');
}

// Cancellation mark shared with the generated link previews. Each project
// carries the same illustration from the index to its full-size plate.
export function postmark(index: number) {
  return `<svg class="postmark" aria-hidden="true" focusable="false" viewBox="0 0 164 88" fill="none" stroke="currentColor">
    <defs><path id="seal-arc" d="M12 44a32 32 0 0 1 64 0"/></defs>
    <g stroke-width="1.4"><circle cx="44" cy="44" r="42"/><circle cx="44" cy="44" r="29" stroke-width=".9"/>
      <path stroke-linejoin="round" d="m42 25-13 21h13zM46 29v17h10zM25 50h38l-7 7H32z"/>
      <path d="M28 62q4 -3 8 0t8 0t8 0t8 0"/>
      ${[34, 44, 54].map((y) => `<path d="M85 ${y}q10 -5 19 0t19 0t19 0t19 0"/>`).join('')}
    </g>
    <g fill="currentColor" stroke="none" text-anchor="middle">
      <text font-size="8" letter-spacing="1.75"><textPath href="#seal-arc" startOffset="50%">ONTARIO · CA</textPath></text>
      <text x="44" y="83" font-size="9" letter-spacing="2">Nº 0${index + 1}</text>
    </g>
  </svg>`;
}

export function stamp(base: string, image: CaseStudyContent['imageAsset'], index: number, cover = false) {
  const size = cover ? 400 : 240;
  return `<span class="postage" data-stamp="${index}" aria-hidden="true" style="view-transition-name:print-${index}">
    <span class="stamp-paper"><span class="stamp-image">
      <img src="${base}portfolio/stamp-${image}-${cover ? 'plate' : 'mini'}.avif" alt="" width="${size}" height="${size}" loading="${cover ? 'eager' : 'lazy'}" decoding="async">
    </span></span>${cover ? postmark(index) : ''}
  </span>`;
}
