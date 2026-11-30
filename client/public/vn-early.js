// No text is hidden. A late or failed enhancement leaves the finished page.
(() => {
  try {
    const base = new URL('.', document.currentScript.src).pathname;
    if (![base, `${base}index.html`].includes(location.pathname) || (location.hash && location.hash !== '#top') || matchMedia('(prefers-reduced-motion: reduce)').matches || (document.referrer && new URL(document.referrer).origin === location.origin) || localStorage.getItem('vn:opening-seen')) return;
    localStorage.setItem('vn:opening-seen', '1');
    document.documentElement.dataset.opening = 'eligible';
    const cancel = () => { window.__vnOpeningCancelled = true; delete document.documentElement.dataset.opening; };
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'pagehide']) addEventListener(type, cancel, { once: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  } catch { /* Blocked storage or an unsupported API skips automatic motion. */ }
})();
