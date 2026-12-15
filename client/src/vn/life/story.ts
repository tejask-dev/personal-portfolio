import { profile } from '../../data/profile.ts';
import { icon } from '../icons.ts';
import { lifts, lyrics, places } from './data.ts';

const flight = '<svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor"><path d="M27 4c3-1 3 1 2 3l-7.2 8.1 3 12.3-1.8 1.8-6.1-9.9-6.5 5.2.6 4-1.2 1.2-3.2-4.3-4.3-3.2L3.5 21l4 .6 5.2-6.5-9.9-6.2 1.8-1.8 12.3 3L25 4.6z"/></svg>';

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
            <p>${trip.memory!.replace('Anticipy', `<a href="${base}case-studies/anticipy">Anticipy</a>`)}</p>
          </header>
          <div class="life-action">
            <div class="life-static">
              <p>Some of the places I’ve been</p>
              <p>${places.visited.map(p => p.name).join(' · ')}</p>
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
            <p>I did eight reps at 90 lb on the shoulder press. Pick a lift and try a set.</p>
          </header>
          <div class="life-action">
            <ul class="lift-list">${lifts.map(lift =>
              `<li><span>${lift.name}</span> <strong>${lift.weight} lb${'reps' in lift ? ' × ' + lift.reps : ''}</strong></li>`).join('')}</ul>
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
            <div class="life-static">${verse}</div>
            <div data-deck hidden>
              ${options('Choose a side', [['dance', 'A · Dance floor'], ['karaoke', 'B · Karaoke']])}
              <div class="deck-mix">
                <p>Make it yours. Bring the parts in and out.</p>
                <div role="group" class="mix-parts" aria-label="Mix the track">${['Drums', 'Bass', 'Keys'].map((part, i) =>
                  `<button type="button" data-track="${i}" aria-pressed="true"><span></span>${part}</button>`).join('')}</div>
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
            </div>
            <a class="song-suggestion" href="mailto:${profile.email}?subject=My%20karaoke%20song">What’s your go-to karaoke song? ${icon('arrow-up-right')}</a>
          </div>
          <a class="life-continue" href="${base}#about"><span aria-hidden="true">←</span> Back to the portfolio</a>
        </div>
        ${graphic('groove', `<div class="vinyl"><div class="record-label">
          <span>Side A</span><b>tk.</b><i></i><strong>One more song</strong><small>Ontario · 007</small>
        </div></div><div class="tonearm"><i></i></div>`)}
      </section>
    </div>
  </main>`;
}
