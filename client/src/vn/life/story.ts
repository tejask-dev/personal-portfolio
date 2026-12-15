import { profile } from '../../data/profile.ts';
import { icon } from '../icons.ts';
import { lifts, lyrics, places } from './data.ts';
import { airplane } from './plane.ts';

const flight = `<svg aria-hidden="true" viewBox="-54 -54 108 108" fill="currentColor"><path transform="rotate(-45)" d="${airplane}"/></svg>`;

export function invitation(base: string) {
  return `<a class="life-ticket" href="${base}life">
    <span class="ticket-stub" aria-hidden="true">${flight}TK 007</span>
    <span>Get to know me <small>Trips, lifts & karaoke</small></span>
    ${icon('arrow-up-right')}
  </a>`;
}

const arrow = (href: string, label: string) =>
  `<a href="${href}" class="life-continue">${icon('arrow-down')} ${label}</a>`;
const options = (group: string, choices: [string, string][]) =>
  `<div role="group" class="life-options" aria-label="${group}">${choices.map(([value, label], i) =>
    `<button type="button" data-choice="${value}" aria-pressed="${!i}">${label}</button>`).join('')}</div>`;
const graphic = (name: string, inner: string) =>
  `<div class="life-visual ${name}" aria-hidden="true"><div class="life-round">${inner}</div></div>`;

// The full journal is in the document. On capable browsers, each chapter
// upgrades its own set of controls, leaving the other chapters independent.
export function life(base: string) {
  const trip = places.visited[0];
  const singAlong = 'https://www.youtube.com/watch?v=xO3u3T8ztsA';
  const verse = `<p class="lyric-sheet">${lyrics.map(line => `<span>${line}</span>`).join(' ')}</p>`;
  return `<main class="vn-shell life" id="main" data-scene="places">
    <nav class="life-nav" aria-label="Get to know me">
      <a class="life-back" href="${base}#about"><span aria-hidden="true">←</span> About</a>
      <a href="#places"><span>01</span> Travel</a><a href="#lifts"><span>02</span> Gym</a><a href="#music"><span>03</span> Music</a>
    </nav>
    <div class="life-chapters">
      <section aria-labelledby="places-heading" class="life-chapter in-view" data-chapter="places">
        <div class="life-copy">
          <header id="places" tabindex="-1"><p class="section-label">01 &nbsp; / &nbsp; My travel log</p>
            <h1 id="places-heading">Off the clock.</h1>
            <p data-travel-note>${trip.memory!.replace('Anticipy', `<a href="${base}case-studies/anticipy">Anticipy</a>`)}</p>
          </header>
          <div class="life-action">
            <div class="life-static">
              <p>Some of the places I’ve been</p>
              <p>${places.visited.map(p => p.name).join(' · ')}</p>
              ${places.next.length ? `<p>Up next · ${places.next.map(p => p.name).join(' · ')}</p>` : ''}
              <a href="mailto:${profile.email}?subject=Travel%20suggestion">Tell me where to go next</a>
            </div>
            <div data-atlas hidden>
              ${options('Travel lists', [['visited', 'Been to'], ['next', 'Up next'], ['bucket', 'Bucket list']])}
              <div class="journey-pins" role="group" aria-label="Pick a place"></div>
              <div class="guest-stop" hidden>
                <label for="suggest-city"></label>
                <div class="city-entry">
                  <input type="text" maxlength="65" id="suggest-city" placeholder="City or country" autocomplete="off" aria-describedby="place-status">
                  <button type="button" data-pin>Pin it</button>
                </div>
                <div class="city-results" role="group" aria-label="Matching places"></div>
                <a class="suggest-trip" hidden>Open email draft ${icon('arrow-up-right')}</a>
              </div>
              <p class="life-hint" id="place-status" role="status"></p>
            </div>
          </div>
          ${arrow('#lifts', 'Next stop, the gym')}
        </div>
        ${graphic('atlas', `<canvas width="600" height="600" data-globe></canvas>
          <div class="passport-mark"></div>
          <div class="atlas-caption"><strong>${trip.name}</strong><span>${trip.region}</span></div>`)}
      </section>
      <section aria-labelledby="lifts-heading" class="life-chapter" data-chapter="lifts">
        <div class="life-copy">
          <header id="lifts" tabindex="-1"><p class="section-label">02 &nbsp; / &nbsp; Training log</p>
            <h2 id="lifts-heading">In the gym.</h2>
            <p>I bench ${lifts[0].weight} lb for ${lifts[0].reps} reps. <span data-set-prompt hidden>Pick a lift and tap once per rep to match my set.</span></p>
          </header>
          <div class="life-action">
            <ul class="lift-list">${lifts.map(lift =>
              `<li><span>${lift.name}</span> <strong>${lift.weight} lb × ${lift.reps}</strong></li>`).join('')}</ul>
            <div data-reps hidden>
              <div class="lift-play">
                <button type="button" class="life-primary" data-press>Lift</button>
                <span role="status" class="lift-count"></span>
                <button type="button" class="life-link" data-reset>Reset</button>
              </div>
            </div>
          </div>
          ${arrow('#music', 'Out for the night')}
        </div>
        ${graphic('iron', '<div class="iron-art"></div>')}
      </section>
      <section aria-labelledby="music-heading" class="life-chapter" data-chapter="music">
        <div class="life-copy">
          <header id="music" tabindex="-1"><p class="section-label">03 &nbsp; / &nbsp; After hours</p>
            <h2 id="music-heading">One more song.</h2>
            <p>I love going out dancing. And I’m always down for karaoke.</p>
          </header>
          <div class="life-action">
            <div class="life-static">
              <p>My karaoke pick is <a href="${singAlong}">Beauty and a Beat</a> by Justin Bieber ft. Nicki Minaj.</p>
              <p>My 16-second sing-along</p>${verse}
            </div>
            <div data-deck hidden>
              ${options('Choose a side', [['dance', 'A · Dance floor'], ['karaoke', 'B · Karaoke']])}
              <div class="deck-mix">
                <p>Make it yours. Bring the parts in and out.</p>
                <div role="group" class="mix-parts" aria-label="Mix the track">${['Drums', 'Bass', 'Keys'].map((part, i) =>
                  `<button type="button" data-track="${i}" aria-pressed="true"><span></span>${part}</button>`).join('')}</div>
              </div>
              <div class="deck-pick" hidden>
                <p>My karaoke pick</p>
                <h3>Beauty and a Beat</h3>
                <a href="https://www.youtube.com/watch?v=Ys7-6_t7OEQ" target="_blank" rel="noopener">Justin Bieber ft. Nicki Minaj ${icon('arrow-up-right')}</a>
                <div class="pick-actions">
                  <button type="button" class="life-primary" data-sing aria-haspopup="dialog">Apple Music preview</button>
                  <a href="${singAlong}" target="_blank" rel="noopener">Sing karaoke ${icon('arrow-up-right')}</a>
                </div>
              </div>
              <div class="deck-lyrics" hidden>
                ${verse}
                <p class="life-hint">Sing along. Your mic stays off.</p>
              </div>
              <div class="deck-controls">
                <button type="button" class="life-primary" data-groove>Play record</button>
                <button type="button" class="life-link" data-silent>Mute</button>
                <time>0:00</time>
              </div>
              <p class="deck-status life-hint" role="status"></p>
              <button type="button" class="life-link" data-flip-song hidden>Try the 16-second sing-along</button>
              <dialog class="sing-player" aria-labelledby="sing-title">
                <div>
                  <h3 id="sing-title">Beauty and a Beat</h3>
                  <button type="button" class="life-link" data-end-song autofocus>Close</button>
                </div>
                <div class="sing-screen"></div>
                <div>
                  <span>Original recording</span>
                  <a href="https://music.apple.com/us/song/1440805856" target="_blank" rel="noopener">Open in Apple Music ${icon('arrow-up-right')}</a>
                </div>
              </dialog>
            </div>
            <a class="song-suggestion" href="mailto:${profile.email}?subject=My%20karaoke%20song">What’s your go-to karaoke song? ${icon('arrow-up-right')}</a>
          </div>
          <a class="life-continue" href="${base}#about"><span aria-hidden="true">←</span> Back to the portfolio</a>
        </div>
        ${graphic('groove', `<div class="vinyl" hidden><div class="record-label">
          <span>Side A</span><b>tk.</b><i></i><strong>One more song</strong><small>Ontario · 007</small>
        </div></div><div class="tonearm"><i></i></div>`)}
      </section>
    </div>
  </main>`;
}
