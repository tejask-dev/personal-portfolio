/** Reading enhancements remain independent from the terminal, sound and ocean archive. */
export function initReading() {
  const button = document.querySelector<HTMLButtonElement>('[data-copy-email]');
  const feedback = document.querySelector<HTMLElement>('.copy-status');
  const email = document.querySelector<HTMLAnchorElement>('.contact-email')?.href.slice('mailto:'.length);
  if (button && email && feedback && navigator.clipboard?.writeText) {
    let timer = 0;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        feedback.textContent = 'Copied';
        button.classList.add('copied');
      } catch {
        button.classList.remove('copied');
        feedback.textContent = 'Select the address to copy it.';
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        button.classList.remove('copied');
        feedback.textContent = '';
      }, 2600);
    });
  }

  const index = [...document.querySelectorAll<HTMLAnchorElement>('.case-index a')];
  if (index.length && typeof IntersectionObserver === 'function') {
    const sections = index.map((a) => document.querySelector(a.hash));
    const mark = () => {
      let current = 0;
      sections.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= innerHeight * 0.34) current = i;
      });
      index.forEach((link, i) => {
        if (current === i) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    // Observe a band just under the sticky navigation. Use pixel margins as IO
    // resolves percentages relative to viewport width on some browser versions.
    let observer: IntersectionObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      try {
        observer = new IntersectionObserver(mark, {
          rootMargin: `0px 0px -${Math.floor(innerHeight * 0.66)}px 0px`,
        });
        for (const section of sections) if (section) observer.observe(section);
      } catch {
        observer?.disconnect();
        index.forEach((link) => link.removeAttribute('aria-current'));
        return;
      }
      mark();
    };
    observe();
    window.addEventListener('resize', observe);
    window.addEventListener('hashchange', mark);
  }
}
