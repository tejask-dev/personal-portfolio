# Coastal rebuild: independent visual review (Claude)

- Reviewer: Claude Code, native session `1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`, model Claude Opus 5.5 (`claude-opus-5-5`). Read-only. No source edits.
- Target: live dev preview `http://127.0.0.1:4186/`, branch `codex/portfolio-coastal-20261204`, 2026-12-04 22:18–22:23 UTC. I reloaded after root's mobile/nav fixes. The scene changed during the review (SVG → poster + `coastal-dusk-loop.mp4`), and I re-captured the film state.
- Method: Playwright Chromium. I took viewport captures at 1440×900, 390×844 and 320×700 after `document.fonts.ready`, plus computed-style and box measurements and `elementFromPoint` hit tests. Captures are in `design/v-next/implementation-qa/coastal/review/` (git-ignored).
- Limits: Chromium only. No Safari, Firefox or physical device. No axe run, because root's `tests/vn-coastal.mjs` owns that. Scores are design judgments, not visitor testing.

## Scores (1–5)

| Category | Score | Evidence |
|---|---|---|
| Type | 3 | The greeting is right: Instrument Serif italic 400, real italic font loaded. But it is 52px, and the brief says 40–48px max. Headings at the same level use three treatments. "Selected work" is Aspekta 600 at 17px, which is smaller than its own row titles (h3 at 18px). About h2 is Aspekta 600 at 30px. Contact h2 is serif italic at 40px. Case h2s are Aspekta 600 at 24px. Small text drops to 11px (`.project-number`, `.scene-toggle`) and 12px (eyebrow, sound toggle, row meta, phone nav). |
| Rhythm | 3 | The home page is calm: 102px opening top, 24px row padding, 128px rows. Anticipy has an unexplained ~80px void between "Play the decisions" and the journeys rule, because `.signature .motion-slot` reserves a 48px status row. The three-item `.decision-list` lays out 2 + 1, leaving an orphan (`anticipy-1440-signature.png`). |
| Density | 3 | The six work rows (~800px total) are well judged. On phones the header spends a second row (y64–96) on two 11–12px utilities, "Pause scenery" and "Sound off". On case pages a lone "Sound off" sits on a row by itself (`home-390.png`, `anticipy-390.png`). |
| Restraint | 4 | There are no bento cards, no UI blobs, and no playback panel on the home page. The palette is quiet. Two deductions: the gold 2px left rails on `.part-notes` and `.decision-list li` bring back the old contribution rail in a new colour, and six outlined circular arrow buttons add chrome to a list that already links on the whole row. |
| Alignment | 3 | Nav links use `min-width: 44px` with left-aligned text, so the gaps look uneven. At 1440, Work→About is about 26px but Résumé→Contact is about 16px, and the same shows at 390 and 320. The header and footer span 808px (x316–1124), while the content rules span 760px (x340–1100). |
| Focus | 3 | The film is the one memorable thing and is now far better than the SVG. But the `body::after` scrim darkens the whole frame: 66–81% horizontally plus up to 70% vertically. Dusk reads as gloomy night, and the warm sun is a ~12px dot. The busiest textured cliff edge runs diagonally behind the reading column. Case pages drop the scenery entirely (flat `#172c30`), so the identity disappears after one click (`elda-1440.png`). |

## Top 3 fixes (priority order)

1. **One heading system (Type).**
   - `.identity`: 48px on desktop, 40px on phones.
   - Every h2 in Instrument Serif italic 400 at 28–30px (26px on phones): `.section-heading h2`, `.about h2`, `.contact h2`, `.case-prose h2`. Contact can stay as the largest at 40px.
   - Aspekta 600 only for h3 (project titles, "built along the way" titles).
   - Raise the small-text floor to 13px for `.project-number`, `.eyebrow`, `.section-heading > span`, `.project-copy small`, `.scene-toggle`, `.sound-toggle`, and phone `.site-nav a` (13–14px).
2. **Header and navigation (Alignment, Density).**
   - `.site-nav a { justify-content: center; }`, or replace `min-width` with `padding-inline: 6px`, so the visual gaps are equal.
   - Put `.vn-header` and `.site-footer` on the same 760px inner edge as the content rules.
   - On phones, keep the sound control on the nav row as a 44×44 control that keeps its `aria-label`. Return "Pause scenery" to the fixed bottom-right pill used on desktop.
   - Two problems with the current phone sound toggle: its box is 342×32 (`flex-basis: 100%`), so it has an invisible hit area, and the hit test at its centre lands on "Pause scenery". It is also 32px tall, below the project's 44px standard.
3. **Let the coast breathe outside the column, and carry it into cases (Focus).**
   - Keep the column scrim at ≥0.77 but open up the edges. I tried this in the browser only, without saving (`home-1440-film-probe.png`): right-edge alpha 0.40→0.06, vertical stops 0.40/0.70→0.25/0.63. The sun, island and water then read on the right third, and the text stays clear.
   - Changing `object-position` alone did almost nothing at 16:10.
   - Consider mirroring the film or choosing a crop so the cliff edge is not behind x340–1100.
   - Give case headers a quiet static echo: the poster's top ~280px at low opacity, masked into ink. No motion.

## Bugs found

- **Wrong screen-reader state on the scenery button.** `atmosphere.ts` sets `aria-pressed = !resting()` while the visible label also switches. While the film plays, it announces "Pause scenery, toggle button, pressed", which says the opposite of what is happening (`outerHTML`: `aria-pressed="true">Pause scenery`). Either keep a fixed label "Pause scenery" with `aria-pressed = paused`, or switch labels and remove `aria-pressed`.
- **Disabled button under reduced motion.** It renders a disabled "Still scenery" button. Hide it instead, since a disabled control with no purpose is clutter.
- **Anticipy decision panel.** Drop the extra `.signature .motion-slot` status reserve, which causes the ~80px void, and make `.decision-list` one column below ~760px so it doesn't break 2 + 1.
- **Minor.** `.coast-art, .coast-film` use `!important` for height and max-width.

## What is working

- The Instrument Serif greeting, `tk.` wordmark and contact heading have the personal, quiet tone of the reference without copying it.
- Body text is 17px at 1.6, with a ~594px measure on the intro and ~588px in case prose.
- No horizontal overflow at 1440, 390 or 320, on home or cases.
- The 44px nav targets now pass hit tests.
- The film is muted and looping, with the poster and SVG as the still and no-JS fallbacks.

## Final recheck (production build, `http://127.0.0.1:4187/`, 2026-12-04 22:26–22:28 UTC)

Same session (`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`), read-only. Bounded to home at 1440/390/320 and the Anticipy decision panel. Captures are `final-*.png` in the review folder.

### Confirmed fixed

- **Type.** The h1 is Instrument Serif italic 400 at 48px on desktop and 40px at 390. The h2s ("Selected work", About, case prose) are serif italic at 30px desktop and 26px on phone. Contact stays at 40px. No visible text element on the 1440 home page is below 13px. Phone nav is 13px.
- **Scenery.** The right-edge scrim is now 0.063 alpha and the vertical stops are 0.25/0.63. The sun, island and water read on the right third, and the column stays dark enough to read (`final-home-1440.png`).
- **Scenery button.** It is now a plain `<button class="scene-toggle">Pause scenery</button>` with no `aria-pressed`. With reduced motion emulated it is `hidden` (computed `display: none`), the coast state is `reduced`, there is no film element, and no animations run.
- **Phone header.** At 390 and 320 the utility row holds "Pause scenery" (109×44) and "Sound off" (80×44). No interactive header boxes overlap, and every centre hit test lands on its own control. I accept root's reason for rejecting the icon-only sound button.
- **Anticipy decisions.** The list is three equal columns (183px each), with no 2 + 1 orphan. The gap between the controls and the journeys rule dropped from ~80px to 44px, including the 24px status reserve (`final-anticipy-1440-decisions.png`).
- **Overflow.** None: `scrollWidth` equals the viewport at 1440, 390 and 320.

### Still open (minor)

1. **Uneven nav gaps.** Centring the text inside fixed 44px-wide boxes still leaves uneven gaps, because short words get extra inner space. Measured text-to-text gaps are 23/18/16px at 1440 and 18/12/8px at 320, where Résumé and Contact look nearly touching. Suggested fix: `.site-nav { gap: 0 } .site-nav a { min-width: 0; padding-inline: 8px; justify-content: center; }`. That gives a uniform 16px visual gap, and "Work" at 13px stays about 48px wide. Re-measure at 320 after the change, because the row fits with only a few pixels to spare.
2. **Footer rule overhang.** The header content edges do align at x340–1100, so root's correction is right about the header. The footer is different: it draws a visible 1px `border-top` across its padded box, x316–1124 at 1440. That rule overhangs the work-row rules (x340–1100) by 24px on each side. Suggested one-line fix: replace the border with `background: linear-gradient(var(--vn-rule) 0 0) top center / calc(100% - 2 * var(--vn-pad)) 1px no-repeat;`.
3. **Unchanged by choice, noted for the record.** The gold left rails remain on `.part-notes` and the decision items. The case pages still have no scenery echo. On phones the section descriptor wraps to two lines next to "Selected work".

### Updated scores

| Category | Before | Now | Evidence |
|---|---|---|---|
| Type | 3 | 4 | One serif-italic system for h1 and h2, sans 600 only for h3, 13px floor. |
| Rhythm | 3 | 4 | Decision-panel void cut to 44px, three-column decisions, home rows unchanged and calm. |
| Density | 3 | 4 | The phone utility row is explicit and doesn't overlap. It costs about 44px of header height, which root accepted. |
| Restraint | 4 | 4 | No new chrome. The gold rails remain. |
| Alignment | 3 | 3 | Nav gaps still uneven (23/18/16 and 18/12/8), and the footer rule still overhangs the content rules by 24px. |
| Focus | 3 | 4 | The coast reads on the right edge, and the column stays quiet. |

Every category except Alignment is now ≥4, and the two Alignment items above are single-rule CSS changes. This ends my review.
