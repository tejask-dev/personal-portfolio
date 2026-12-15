import { initEntry } from './entry';
import { initMotion } from './motion';
import { boardFlight } from './life/boarding';
import { initAtmosphere } from './atmosphere';
import { initSound } from './sound';
import { initContributions } from './github-calendar';
import { initReading } from './reading';
import { initWorkReveal } from './work-reveal';

const base = import.meta.env.BASE_URL;
const legacyHashes = new Set(['voyage', 'descent', 'dive-surface', 'dive-connections', 'dive-fieldwork', 'dive-depth', 'dive-link-surface', 'dive-link-connections', 'dive-link-fieldwork', 'dive-link-depth']);
const legacyArchive = () => {
  if ([base, `${base}index.html`].includes(location.pathname) && legacyHashes.has(location.hash.slice(1))) {
    location.replace(`${base}open-water${location.hash}`);
    return true;
  }
  return false;
};
if (!legacyArchive()) {
  const variant = new URLSearchParams(location.search).get('motion');
  if (variant && ['static', 'quiet', 'expressive'].includes(variant)) document.body.dataset.motionVariant = variant;
  const sound = initSound();
  const journal = document.querySelector<HTMLElement>('.life');
  boardFlight(journal);
  if (journal) {
    void import('./life/init').then(({ openJournal }) => openJournal(journal, sound)).catch(() => {
      // Travel, lifts, links and all chapters are already in the document.
      journal.removeAttribute('data-scene');
    });
  }
  initEntry(sound);
  initWorkReveal();
  initAtmosphere();
  initMotion();
  if (document.querySelector('[data-demo]')) {
    void import('./demos').then(({ initDemos }) => initDemos()).catch(() => {
      // The example and its result remain in the document.
    });
  }
  initReading();
  initContributions();
  const launch = document.querySelector<HTMLButtonElement>('#launch-ocean');
  const stage = document.querySelector<HTMLElement>('#ocean-root');
  const status = document.querySelector<HTMLElement>('#archive-status');
  if (launch && stage && status) {
    let loadFailed = false;
    launch.hidden = false;
    stage.addEventListener('archive:failed', () => { status.textContent = 'The expedition could not finish loading. Close it and try again, or use the field guide.'; });
    stage.addEventListener('archive:closed', () => { launch.disabled = false; status.textContent = 'Expedition closed. The field guide is still here.'; launch.focus({ preventScroll: true }); });
    launch.addEventListener('click', async () => {
      if (launch.disabled) return;
      if (loadFailed) { location.reload(); return; }
      launch.disabled = true;
      status.textContent = 'Loading Open Water. The field guide remains available below.';
      try {
        const archive = await import('./archive');
        await archive.launchArchive(stage);
        if (!stage.querySelector('.archive-failure')) status.textContent = 'Open Water is open. Use Close expedition to return to the field guide.';
      } catch {
        // Vite caches failed CSS preloads; a fresh document resets that failed dependency graph.
        loadFailed = true;
        launch.textContent = 'Reload to retry Open Water';
        status.textContent = 'Open Water could not load. Reload to retry, or use the field guide below.';
        launch.disabled = false;
      }
    });
  }
}
window.addEventListener('hashchange', legacyArchive);
if (import.meta.env.PROD && location.hostname === 'tejasskaushik.com') {
  void import('../lib/analytics').then(({ startAnalytics }) => startAnalytics()).catch(() => {});
}
