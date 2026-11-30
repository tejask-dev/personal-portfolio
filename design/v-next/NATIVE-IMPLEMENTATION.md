# Native implementation receipt — 30 November 2026

Local implementation only. Nothing was committed, pushed or deployed by the native team.

## Sessions and model

| Role | Session | Model | How it ran |
|---|---|---|---|
| Native lead (review, coordination, this receipt) | `50428820-19e3-470f-89f6-ab3bc33d291b` (cmux name `overhaul-20261103-a0`, ref `400768`) | Claude Fable 5.2 (`claude-fable-5-2`) | Interactive Claude Code in cmux |
| Motion/audio teammate | named teammate `motion-audio`, ref `23cef4`, child of the lead session | Fable 5.2 requested via the spawn `model` option; not separately verified in its pane | Own cmux pane |
| Art/CSS teammate | in-process subagent of the lead session (no separate session ID) | Fable 5.2 requested via the spawn `model` option | In-process. Three attempts to open a named pane failed with `Socket closed before reply`; none of those attempts did any work |
| Independent QA reviewer | in-process subagent of the lead session (no separate session ID) | Fable 5.2 requested via the spawn `model` option | In-process, read-only on the repo |

No global model, permission or settings changes. No legacy bridge / team-scaler. Cortex was read by the lead only; root saves final memory.

## Files owned and written by the native team

| File | Owner | State |
|---|---|---|
| `client/src/vn/site.css` | art/CSS | Written, two rounds. 4,981 B gzipped from source (budget 20 KB) |
| `client/src/vn/motion.ts` | motion/audio | Written, review fixes applied. 12,872 B source; 2,743 B gzipped when minified in memory (budget ≈ 4 KB motion + 3 KB sound) — figure reported by the owner before the last two small changes |
| `tests/vn-motion.mjs` | motion/audio | Written. 28 tests |
| `design/v-next/NATIVE-IMPLEMENTATION.md` | lead | This file |

No other project file was edited by the native team. The art teammate ran `npx vite build` once in round 1, which rewrote `docs/assets`; root owns build output and has rebuilt since.

## Skills actually loaded

- Art/CSS: `frontend-design`, `ecc:accessibility`.
- Motion/audio: `animation-basics`, `ecc:accessibility`. The `ecc:motion-*` skills were deliberately not loaded (React / motion-library specific; no such dependency is used).

## Motion ↔ CSS contract the two files share

- Resting CSS is the fully drawn page. `motion.ts` animates only with `element.animate()` (transform/opacity) and settles by cancelling. It writes no inline styles or classes.
- DOM writes by `motion.ts`: `hidden` removed from `.motion-controls`; `data-motion-state`; `data-reduced`; `aria-disabled` on the silent Play button (reduced motion) and on a focused Stop at run end; `disabled` on Stop; `.motion-status` text; one appended `aria-hidden` `span.identity-echo` (expressive opening only, removed again if CSS does not position it absolutely).
- Default with no `data-motion-variant` on `body` is **quiet** for both groups. Expressive runs only under `?motion=expressive`. `static` leaves controls hidden and runs nothing.

## Lead review of the two implementations

`site.css` — accepted. Layout decisions signed off by the lead and accepted by root: intro goes two-column at 1100 px rather than 900 px (the control row overflowed at 900); lane outcome labels sit under the track; phone controls are two rows (silent Play + Stop, then "· with sound").

`motion.ts` — accepted after these fixes, all confirmed in the file by the lead:

1. Quiet by default (was expressive decisions when the attribute was absent).
2. Before dot holds at the 25% stop from 480 ms to 1200 ms and fades 1200–1280 ms (was fading at 480–560 ms, contrary to brief §14).
3. A focused Stop keeps keyboard focus at run end (`aria-disabled` instead of `disabled`).
4. Under reduced motion with failed audio, "Finished" no longer overwrites "Sound unavailable. Playing silently."
5. Visibility is re-checked after the audio-resume wait, for decisions and for a manual opening (button and `.role` block). Scrolling during those 300 ms starts nothing and shows the scroll status. The automatic opening keeps its existing eligibility rules.
6. Audio envelope changed on root's measurement to 5 ms linear attack, 95 ms linear decay, peak gain 0.24 (was exponential decay, peak 0.12).

The full-visibility guard was not weakened. The layout was compacted instead so the sequence fits.

## Checks actually run

By the lead, on the current source at 17:33 EST:

- `node --experimental-strip-types --test tests/vn-motion.mjs` → 28 tests: 27 pass, 0 fail, 1 skipped (the browser smoke, which needs `QA_URL`).
- `npx tsc --noEmit` → exit 0.

Reported by the motion owner (with all fixes in; minified size then 5,987 B / 2,749 B gzipped):

- `QA_URL=http://127.0.0.1:4186/ node --experimental-strip-types --test tests/vn-motion.mjs` → 28 of 28 pass, headless Chromium, 1280×900, `?motion=expressive`, dev server. The smoke covers expressive decisions only: Play, Escape, focus stays on Play, dots return to rest.
- Root's first run of an earlier version of that smoke against the production build failed (the test scrolled the marks offscreen, so the guard correctly refused to play). The test now centres the whole sequence and asserts the scroll status when it cannot fit.
- A mutation check on a scratch copy of the first version caught 10 of 11 mutants. It was not rerun after the fixes.

Reported by the art owner (Playwright Chromium against the dev server on port 4186):

- No horizontal page overflow on home, Anticipy, DocuBridge and `/open-water` at 320, 390, 768, 1280 and 1440.
- No non-inline link, button, summary or select under 44 px high.
- Control-to-last-decision span: 584 px at 390×844 and 320×700, 606 px at 768×1024, 504 px at 1280×900.
- Work section top at 390×844 moved from about 736 to 625.
- Name size measured 168 px at 1440, 92 px at 768, 88 px at 390, 72 px at 320.
- With image requests aborted, the Elda image keeps its reserved box.

## Known trade-offs

- On phones the tab order is silent Play → with sound → Stop while the visual order is silent Play, Stop, with sound. Matching them does not fit at 320 px.
- On phones the scroll status wraps to two lines and pushes content down 24 px when it appears (only after a press that does not play).
- The opening control slot reserves blank space on the no-JS page by design.
- With `element.animate` missing, a silent Play ends with no status text.
- Font URLs are root-absolute, as in the existing stylesheet; a non-root base was not tested.

## Not verified

- Audio has not been listened to by anyone on the native team. Loudness is root's measurement, not ours: root reports that peak 0.24 with linear decay passes its stereo exact-runtime meter (opening −23.77 LUFS / −12.41 dBTP, quiet decisions −25.23 / −12.54, expressive −25.78 / −12.54; target −24 ± 2 LUFS, ≤ −6 dBTP).
- No human reader or formative review took place.
- No real phone, no screen reader (VoiceOver/TalkBack), no Safari or Firefox run by the implementers.
- Device output latency and audio/visual sync.
- The opening, its auto-play, sound, reduced motion and the Stop focus fix are unit-tested against a hand-rolled DOM, clock and AudioContext; only expressive decisions has a real-browser smoke.
- The name echo's rendering (expressive opening).
- Browser zoom itself (narrow viewports down to 280 px were used as a stand-in), print output.
- The production preview on port 4187 predates the review fixes until root rebuilds it.

## Independent QA

In-process reviewer, read-only on the repo. It created and immediately deleted one stray probe file in the repo root by mistake; nothing remains.

### Pass 1 — visual only, OLD port-4187 build (before the review fixes)

Chromium 153.0.8010.12 headless only. Home, `/case-studies/anticipy`, `/case-studies/elda` at 1440×900, 768×1024, 390×844, 320×700, default variant, JS on. The reviewer was told to wrap up early, so this pass covers the visual check only.

No BLOCKER or MAJOR in the scope run. MINOR:

1. Elda case image renders 342×177 at 390 and 280×145 at 320 (the home row is correct at 236×122). The brief's ≤ 236 px cap names the Elda row, so applying it to the case artifact is a reading, not a clear breach. `site.css`.
2. The "Work" header link is 39 px wide (44 high); the other three are 45–59. `site.css`.
3. A 24×24 checkbox on the Anticipy case; whether its label supplies the 44 px target was not measured. `site.css` / demos.
4. Empty band between the opening controls and the Work label (about 445→628 at 1440, 565→737 at 390). Round 2 of the CSS shortened the phone reserve after this build; not yet re-measured independently.
5. Three-row phone controls — already changed to two rows after this build.

Passed in that scope: no horizontal scroll in all 12 combinations; Aspekta 400/600 actually loaded; computed type sizes match the §4 table (name 168 / 92.16 / 88 / 72 px); frame padding 64/24/24/20; Elda home image 356×184 at 1440 and 236×122 on phones with the exact caption; blue only on `.role-mark`, `.role-tick`, `.part-notes` border and `.decision-mark`; no gradient, shadow or filter anywhere; four header links on one row at 320; exact control labels; default variant resolves to quiet; zero console errors; rendered Elda, role, Anticipy and credit wording as specified.

Not run in pass 1: no-JS parity, all motion behaviour, reduced motion, audio paths, auto-opening, axe, keyboard order, forced colors, zoom, network audit, gzip budgets, the test suite, WebKit and Firefox, the other routes.

### Pass 2 — motion, reduced motion, audio, no-JS, accessibility on the current frozen code

**Findings pending** — this section is updated when the reviewer reports. Until then there is no independent real-browser evidence for those areas.
