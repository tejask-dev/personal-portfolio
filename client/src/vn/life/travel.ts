import { profile } from '../../data/profile';
import { places, type List, type Place, type Point } from './data';
import { stampFor } from './stamps';
import { makeGlobe } from './globe';

type City = [string, string, number, number];
const sortKey = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const locationText = ({ lat, lon }: Point) =>
  Math.abs(lat).toFixed(1) + '° ' + (lat < 0 ? 'S' : 'N') + ' · ' + Math.abs(lon).toFixed(1) + '° ' + (lon < 0 ? 'W' : 'E');

export function travel(chapter: HTMLElement, still: () => boolean) {
  const atlas = chapter.querySelector<HTMLElement>('[data-atlas]')!;
  const caption = chapter.querySelector('.atlas-caption')!;
  const stamp = chapter.querySelector<HTMLElement>('.passport-mark')!;
  const status = chapter.querySelector('#place-status')!;
  function announce(text: string) {
    if (status.textContent !== text) status.textContent = text;
  }
  const buttons = atlas.querySelectorAll<HTMLButtonElement>('[data-choice]');
  const pins = atlas.querySelector<HTMLElement>('.journey-pins')!;
  const entry = atlas.querySelector<HTMLElement>('.guest-stop')!;
  const input = entry.querySelector('input')!;
  const suggest = entry.querySelector<HTMLAnchorElement>('.suggest-trip')!;
  const results = entry.querySelector('.city-results')!;
  const pinButton = entry.querySelector<HTMLButtonElement>('[data-pin]')!;
  const messages = { next: 'Where should I go next?', bucket: 'What belongs on my travel bucket list?' };
  const last = { visited: 0, next: 0, bucket: 0 };
  // Guest picks are ephemeral and always marked as such. No address, GPS
  // permission, third-party search, analytics payload or account needed.
  const guest: Partial<Record<List, Place>> = {};
  let list: List = 'visited';
  let cities: City[] | undefined;
  let loading = false;
  let matches: City[] = [];
  let focus: Awaited<ReturnType<typeof makeGlobe>> | undefined;
  let mapFailed = false;
  function label(name: string, region: string, mark: string) {
    caption.querySelector('strong')!.textContent = name;
    caption.querySelector('span')!.textContent = region;
    stamp.innerHTML = stampFor(mark);
    stamp.hidden = !stamp.innerHTML;
    if (!still() && stamp.animate && !stamp.hidden) stamp.animate([
      { opacity: 0, transform: 'translate(8px, -11px) scale(1.2) rotate(6deg)' },
      { opacity: 1, transform: 'scale(.96) rotate(12deg)', offset: .68 },
      { transform: 'scale(1) rotate(12deg)' },
    ], { duration: 405, easing: 'ease-out' });
  }
  function visit(index: number) {
    const selected = places[list][index];
    if (!selected) return;
    last[list] = index;
    [...pins.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    label(selected.name, selected.region, selected.name);
    focus?.(places[list], index, false);
    const announced = document.createElement('span');
    announced.className = 'life-announce';
    announced.textContent = selected.name + ', ' + selected.region + '. ';
    status.replaceChildren(announced, mapFailed ? 'Map unavailable.' : 'Drag the globe or pick a place.');
  }
  function propose(place?: Place) {
    if (list === 'visited') return;
    // An earlier list's result must never become an invisible default pin.
    matches = [];
    suggest.hidden = !place;
    if (!place) suggest.removeAttribute('href');
    pinButton.textContent = place ? 'Clear' : 'Pin it';
    focus?.(place ? [place] : [], place ? 0 : -1, true);
    results.replaceChildren();
    if (!place) {
      input.value = '';
      label('Your pick', list === 'next' ? 'A stop for my next trip' : 'A bucket list idea', '');
      status.textContent = mapFailed ? 'The map is unavailable. You can still suggest a city.' : 'Pick a place or tap the globe. This pin stays in your browser.';
      return;
    }
    guest[list] = place;
    label(place.name, 'Your suggestion · ' + place.region, '');
    const suggestion = place.name === 'Dropped pin' ? place.region : place.name + ', ' + place.region;
    input.value = suggestion;
    suggest.href = 'mailto:' + profile.email + '?subject=' +
      encodeURIComponent(list === 'next' ? 'An idea for your next trip' : 'A place for your bucket list') +
      '&body=' + encodeURIComponent('Hey Tejass, I’d put ' + suggestion + ' on your map.');
    status.textContent = 'Your suggestion, ' + suggestion + '. Nothing sent.';
  }
  function chooseCity([name, region, lon, lat]: City) { propose({ name, region, lon, lat }); }
  function search() {
    const query = sortKey(input.value);
    matches = [];
    results.replaceChildren();
    if (list === 'visited' || !suggest.hidden) return;
    if (!query) { delete guest[list]; return propose(); }
    if (!cities) {
      status.textContent = loading ? 'Opening the map index…' : 'Try coordinates or drop a pin on the globe.';
      return;
    }
    const candidates: City[] = places.visited.map(p => [p.name, p.region, p.lon, p.lat]);
    for (const city of cities) {
      if (sortKey(city[0] + ', ' + city[1]).startsWith(query)) candidates.push(city);
    }
    matches = candidates.filter(([name, code]) => sortKey(name + ', ' + code).startsWith(query))
      .sort((a, b) => Number(sortKey(b[0]) === query) - Number(sortKey(a[0]) === query))
      .filter((row, i, all) => all.findIndex(c => c[2] === row[2] && c[3] === row[3]) === i)
      .slice(0, 3);
    for (const city of matches) {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = city[0] + ', ' + city[1];
      option.addEventListener('click', () => { chooseCity(city); input.focus({ preventScroll: true }); });
      results.append(option);
    }
    announce(matches.length ? 'Pick a match or press Enter for the first result.' :
      'No match. Tap the globe or enter latitude, longitude.');
  }
  async function loadCities() {
    if (loading || cities) return;
    loading = true;
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'portfolio/life/cities.json');
      if (response.ok) cities = await response.json();
    } catch { /* Coordinates and the map work offline without the index. */ }
    finally {
      loading = false;
      if (!entry.hidden && input.value && suggest.hidden) search();
    }
  }
  function pin() {
    if (!suggest.hidden) {
      delete guest[list];
      propose();
      input.focus({ preventScroll: true });
      return;
    }
    if (matches.length) return chooseCity(matches[0]);
    const parts = input.value.trim().split(/\s*,\s*/);
    const [lat, lon] = parts.map(Number);
    if (parts.length === 2 && parts.every(Boolean) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180)
      return propose({ name: 'Dropped pin', region: locationText({ lat, lon }), lat, lon });
    status.textContent = loading ? 'Opening the city index…' :
      'Try a city or country, tap the globe, or enter 43.7, -79.4.';
    input.focus({ preventScroll: true });
  }
  pinButton.addEventListener('click', pin);
  input.addEventListener('input', () => {
    if (!suggest.hidden) {
      const value = input.value;
      delete guest[list];
      propose();
      input.value = value;
    }
    search();
  });
  input.addEventListener('focus', () => { if (!suggest.hidden) input.select(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && suggest.hidden) { event.preventDefault(); pin(); }
  });
  function switchList(key: List) {
    list = key;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.choice === list)));
    const empty = !places[key].length;
    pins.hidden = empty;
    entry.hidden = !empty;
    pins.replaceChildren();
    if (key !== 'visited' && empty) {
      entry.querySelector('label')!.textContent = messages[key];
      void loadCities();
      propose(guest[key]);
    } else {
      places[list].forEach((item, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = item.name;
        el.addEventListener('click', () => visit(i));
        pins.append(el);
      });
      visit(last[key]);
    }
  }
  buttons.forEach(button => button.addEventListener('click', () => switchList(button.dataset.choice as List)));
  chapter.querySelector<HTMLElement>('.life-static')!.hidden = true;
  atlas.hidden = false;
  switchList(list);
  void makeGlobe(chapter.querySelector('canvas')!, visit,
    point => propose({ name: 'Dropped pin', region: locationText(point), ...point }), still)
    .then(ready => {
      focus = ready;
      chapter.classList.add('map-ready');
      // Only upgrade the drawing. A slow fetch shouldn't replay the stamp,
      // re-announce the stop, or clear a suggestion someone is typing.
      if (places[list].length) focus(places[list], last[list], false);
      else if (list !== 'visited') {
        const pin = guest[list];
        focus(pin ? [pin] : [], pin ? 0 : -1, true);
      }
    }, () => {
      mapFailed = true;
      chapter.classList.add('map-offline');
      if (places[list].length) visit(last[list]);
      else status.textContent = 'Map unavailable. Try the city index or coordinates.';
    });
}
