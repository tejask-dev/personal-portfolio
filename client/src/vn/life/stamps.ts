// Tiny two-ink cuts. They illustrate a region, not a more specific itinerary.
const cuts = [
  ['New York City', 'NYC', '#ffb177', '#254156', `
    <path d="M0 88V65h12V49h7v9h8V35h9v10h6v8h6V30h3v-8h4L57 5l2 17h4v8h3v33h6V41h12v13h5V26h4v-5h8v5h5v20h9V35h11v53Z"/>
    <path fill="none" stroke="var(--sky)" stroke-dasharray="3 3" stroke-width="2" d="M54 36v32m7-32v27m36-32v23m-64-12v24m45-20v21"/>
    <path stroke="var(--sky)" d="M0 79q26-2 53 0t75 0M9 83h50m10 0h37"/>`],
  ['Vancouver', 'YVR', '#a0d3d7', '#103c4c', `
    <path d="M0 68 31 17l15 24L69 9l30 42 13-18 20 30v30H0Z"/>
    <path fill="var(--paper)" d="M15 45 31 17l14 24-12-10-1 5-5-3zm31-3L69 9l23 33-16-12-3 10-8-15z"/>
    <path stroke="var(--paper)" d="M0 74h127M12 78h30m13 0h52m-89 4h17m5 0h58"/>
    <path d="M23 72h22L34 43ZM8 72h19L17 37ZM100 72h21l-11-29Z"/>`],
  ['California', 'CA', '#f6b178', '#883d30', `
    <path d="M0 52q33 15 64-4 38-17 71-4v46H0Z"/>
    <path fill="none" stroke="var(--paper)" stroke-width="2" d="M0 56q41 15 67-3t58-4M0 67q28 11 61-1t69-2M8 78q24 6 59-2t46-2"/>
    <path d="M23 85q13-46 2-61h3q14 31 4 61zM29 29Q6 27 3 36q3-17 22-12Q14 15 7 17q13-7 21 4Q22 9 27 4l5 16q14-16 23-7L35 24q14-4 19 11Q41 26 34 28q15 8 9 20z"/>`],
  ['Mexico', 'MX', '#ffd178', '#185457', `
    <path d="M0 58q26-13 61 5 40-26 73-10v39H0Z"/>
    <path d="M31 74V23a6 6 0 0 1 12 0v12h4V21a4 4 0 0 1 8 0v14q0 9-12 10v31H31M35 42l-10-2V30a5 5 0 0 0-10 0v13q0 7 19 9M78 73l-9-41 15 21 6-35 6 34 15-16-6 31Z"/>
    <path d="M2 69q45-9 90 2t43 0m-129 8q39-9 67-2t63 2" fill="none" stroke="var(--paper)" stroke-width="1.4"/>`],
  ['Goa', 'GOA', '#82c5bb', '#234462', `
    <path d="M0 55q36-4 66 0t60 0v40H0Z"/>
    <path d="M55 4v49H22Z M59 13v40h19zM17 57h68l-9 7H28Z" fill="var(--paper)"/>
    <path d="M53 15v35H29Z"/>
    <path stroke="var(--sky)" fill="none" stroke-width="2" d="M0 69q18-4 41 0t59 0t36 0M0 78q28-5 51-1t51 0t29 0"/>
    <path d="M4 21q9 0 11 6 5-8 12-8-8 5-12 13Z"/>`],
  ['Bangkok', 'BKK', '#efa4a2', '#522c4a', `
    <path d="M0 80h128v10H0Z M16 81V53l13-9 2-19 2 19 15 9v28zm50 0V53l23-18 2-24 2 24 24 18v28z"/>
    <path d="m23 52 31-27L57 5l3 20 29 27-7-1v29H31V51zm-4 7L56 36l37 23Z"/>
    <path fill="none" stroke="var(--paper)" stroke-width="2" d="m25 51 32-25 31 25m-67 9 36-20 36 20M14 76h106M39 73V58m15 15V55m17 18V58"/>`],
  ['Dominican Republic', 'DOM', '#ffab80', '#114954', `
    <path d="M0 35Q18 28 35 43T71 47Q82 45 98 54H0Z" opacity=".65"/>
    <path d="M0 45q25-8 48 5l17 4H0ZM0 55H126V88H0Z"/>
    <path fill="#76c9be" d="M0 56h126v19Q94 64 55 75T0 79Z"/>
    <path fill="none" stroke="var(--paper)" stroke-width="1.6" d="M69 57h34m-30 4h21m-17 4h9M12 64h28m4 5h16M0 78q24 2 56-5t70 1M0 83q19 3 54-5"/>
    <path d="M8 87C7 55 18 27 38 20 22 32 13 55 20 87ZM35 23Q20 20 3 38 11 17 32 19 13 9 6 15 13 2 35 17 27 2 22 0 35 1 39 17 52 0 66 10 57 9 43 20 61 15 67 35 55 23 42 24 54 30 45 46 45 32 37 25L21 37Z"/>
    <path d="M99 12q3-4 8 2 2-7 11-7-7 2-10 11z"/>`],
] as const;

export function pressStamp(stamp: HTMLElement) {
  if (stamp.hidden || !stamp.animate) return;
  for (const animation of stamp.getAnimations()) animation.cancel();
  stamp.animate([
    { opacity: 0, transform: 'translate(8px, -11px) scale(1.2) rotate(6deg)' },
    { opacity: 1, transform: 'scale(.96) rotate(12deg)', offset: .68 },
    { transform: 'scale(1) rotate(12deg)' },
  ], { duration: 405, easing: 'ease-out' });
}

export function stampFor(place?: string) {
  const cut = cuts.find(([name]) => name === place);
  if (!cut) return '';
  const [, code, sky, ink, scene] = cut;
  return `<svg viewBox="0 0 126 118" style="--sky:${sky};--paper:#fff1d3;color:${ink}" fill="currentColor" focusable="false">
    <rect width="126" height="88" fill="${sky}"/>
    <circle cx="85" cy="29" r="19" fill="var(--paper)"/>${scene}
    <path stroke="currentColor" d="M0 94h126"/><path d="M1 101h6v15H1zM10 101h1.5v15H10zM14 101h2v15h-2zM19 101h5v15h-5z"/>
    <text x="120" y="115" font-size="18" letter-spacing="2" font-family="monospace" text-anchor="end" font-weight="bold">${code}</text>
  </svg>`;
}
