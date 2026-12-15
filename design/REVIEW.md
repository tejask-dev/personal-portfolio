# Portfolio design pass — 27 October 2026

## Direction and evidence

Retain the editorial, type-led reading route and the optional ocean. Five local
[structural studies](variants/index.html) were rendered at 1440×900 and 390×844.
Type-led preserves the common left edge and lets the Anticipy band supply contrast.
Split repeats the portrait/about treatment; centered breaks the grid; dark repeats
the next band; overlap reduces text legibility. The prototypes are not shipped UI.

The baseline references are eight real viewport captures of production a276d70,
not invented brand measurements. The original full-page chooser capture included
its background document; it was replaced with viewport captures before comparison.
Final selected captures are in `screenshots/final-*.png`.

## Design loop

Scores are subjective visual judgments, not accessibility or performance metrics.
Baseline scores came from Claude Fable 5.1 high; subsequent rows are the foreground
review of actual screenshots. All factual content, routes, boat and film logic stay.

| Round | Type | Rhythm | Density | Restraint | Alignment | Focus | Change / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline | 3 | 3 | 3 | 4 | 4 | 3 | Chooser Georgia/Arial differs from Spectral/Aspekta; reading 300 resolves to a thin 200 font file. |
| 1 | 4 | 3 | 3 | 4 | 4 | 3 | Shared font families and regular 400 body; phone prose and choice descriptions have clearer strokes. |
| 2 | 4 | 4 | 4 | 4 | 3 | 4 | 96px desktop headline, 96px hero rhythm, 68ch intro and 56px primary action; color-only hover. Larger phone labels expose awkward header wrapping. |
| 3 | 4 | 4 | 4 | 4 | 4 | 4 | Nonwrapping exit control; responsive 48–64px chooser title and 26–32px choice headings keep 320px useful without horizontal overflow. |

The final desktop hero holds the same two-line claim across a wider part of the
grid. Its primary action remains visible at 1440×900. Phone body stays 16px;
choice descriptions rise to 15px, small labels to 11px. Reading lead measure at
1440 falls from 767px to 696px. Shared surfaces remain ivory, teal and hairlines.
No hover elevation, new ornament, new runtime dependency or animation was added.

Final Fable screenshot review scored Type/Rhythm/Density/Alignment/Focus 4 and
Restraint 5. It caught a blank landscape-contact capture: the test had raced React
back-navigation restoration. Actual header-link navigation plus a visible-heading
wait produces the correct contact screen. It also found an inherited figure reset
winning over the case artifact's auto margins. A three-line shared CSS correction
centers both React and static case artifacts. A grid-alignment assertion failed
before that fix; the corrected build passes all four viewport profiles.

## Verification

Evidence directories (local, not web assets):

- `/tmp/portfolio-design-baseline-verified`: production baseline, five design/navigation scenarios.
- `/tmp/portfolio-design-grid-fixed`: final desktop, phone, 320px and short landscape,
  actual link hit-testing/case navigation, keyboard primary action, no-JavaScript
  navigation and desktop/phone axe WCAG A/AA checks.
- `/tmp/portfolio-design-final-entry`, `-boarding`, `-scroll`, `-security`: existing
  browser regressions, preserving motion, touch, resize, direct hashes, fallback,
  paused scenery, containment and normal link navigation.
- `/tmp/portfolio-design-audit.json`: dependency audit, zero vulnerabilities.
- `/tmp/portfolio-design-unit.log`: 54 logic tests passing.

Commands: `npm run check`; `npm test`; `vite build --outDir
/tmp/portfolio-water-entry-build`; prerender with `--out-dir` to that same folder;
public-output/contact tests; `QA_URL=http://127.0.0.1:4186 QA_OUTPUT=… node
tests/portfolio-{design,entry,boarding}-browser.mjs`,
`tests/open-water-scroll-dive.mjs`, `tests/portfolio-cinematic-security.mjs`.
Final release suites run serially. No generated `docs/` changes are committed.

Local results: **57 browser scenarios passed** (5 design, 16 entry, 9 boarding,
11 descent, 8 Chrome security/lifecycle, 8 WebKit security/lifecycle), plus
54 logic tests, 3 contact tests, typecheck, public-output and build checks.
Only the case-grid correction landed after the broad suites; its focused test was
rerun and passed at all four sizes with actual navigation and axe.

## Boundaries

Read-only Fable review task: `4f038896-7c7b-4368-8a15-cad73216d265`, job
`84f79ffb-fc16-4d7c-b00a-5e63ade608c2`, effective model `claude-fable-5-1`, high.
No private-company sources or old transcripts were read. No purchases or global
configuration changes. Skills used as source guidance are listed in references.
Figma has no supplied frame; img2threejs has no object to rebuild in this pass.
The previous licensed film and direct boarding transition remain intact.

Automated viewport/touch tests are not physical-device or thermal-performance
measurements. The optional yacht retains its pre-existing large lazy JS chunk.
A zero dependency audit is not a penetration-test guarantee.

## 3 November 2026: direct portfolio, optional ocean

The new owner brief removes the chooser, so this pass evaluates the immediate
reading page and explicit ocean entry instead. `design/tokens.css` is unchanged.
Actual captures are in [the overhaul review](overhaul-20261103/README.md).

| Round | Type | Rhythm | Density | Restraint | Alignment | Focus | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Integrated reading pass | 4 | 4 | 4 | 4 | 4 | 3 | Clear editorial headline and concise cards; three featured projects share a grid. First full-page capture exposed unloaded images and an incorrect ocean poster. |
| Corrected visual receipt | 4 | 4 | 4 | 4 | 4 | 4 | Loaded project imagery, a real rendered yacht poster, one Anticipy feature and a compact secondary list. Phone hero keeps Work and Email visible; its two-column proof strip labels team outcomes. |

Type: Spectral display and regular Aspekta body retain the existing character.
Rhythm: full-width Anticipy band gives the opening a clear second beat; About and
Ocean use quieter sections. Density: long workbench copy is replaced by six
compact rows, while each featured project keeps role and stage. Restraint: no new
palette, UI library or decorative animation. Alignment: shared left edges and
three equal desktop cards; the mobile header wraps into a deliberate second row.
Focus: professional work is visible immediately and the ocean requires an explicit
button. These scores are the foreground's visual judgments, not user-study data.

Browser testing also caught two control-presentation issues: global reading scroll
padding clipped the helm after same-hash returns, and pause telemetry lagged the
actual stopped position. Shared navigation/input fixes preserve native document
scrolling and the vessel's momentum. Existing keyboard, reduced-motion, no-JS,
asset-failure and touch regressions were retained rather than replaced by static
screenshots. Detailed commands, results and limits are in the review receipt.

## 4 December 2026: compact coast and water terminal

The owner rejected the oversized white reading design and requested a subtle
personal page, followed by an explicit Jose-inspired terminal entrance. Updated
`TASTE.md` governs this pass. The final entrance uses original teal/mist/amber
light, ASCII water, a typing command, a separate gradient Run button and optional
original audio. The earlier circular lens study was superseded.

| Round | Type | Rhythm | Density | Restraint | Alignment | Focus | Concrete evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Native reading critique | 3 | 3 | 3 | 4 | 3 | 3 | Oversized labels, quiet coast hidden behind the scrim, wasted decision-panel space and conflicting phone control targets. |
| Corrected reading page | 4 | 4 | 4 | 4 | 4 | 4 | Serif headings, readable 17/16px prose, visible right-side water, compact six-row work list, aligned footer rule and actual 44px phone hit targets. The proposed extra mobile nav padding was rejected after it covered Contact at 320px. |
| Native terminal critique | 4 | 2 | 4 | 4 | 4 | 4 | Terminal faded to flat teal before a hard cut; typed links showed empty chips and focus was lost during boot. |
| Native final terminal recheck | 4 | 4 | 4 | 4 | 4 | 4 | Transparent backdrop, held terminal text, viewport-sized zoom, concurrent introduction typing, no empty chips, and deliberate dialog focus. Captured transition frames show the real page beneath the dissolve. |

Scores are design judgments, not a user-study result. Claude Code's final review
was run through the visible cmux session with Fable 5.2, xhigh. Codex integrated
the changes and reviewed the real desktop, 320px phone and short-window images.
Native notes retain minor tradeoffs: the compact terminal uses 12px monospace on
phones, Return is an additional skip during boot, and the dissolve briefly layers
both text surfaces. The keyboard hint remains as requested; touch visitors have
the separate Run button. Continuous glass movement is deliberate, while reduced
motion bypasses it. Test clicks use actual measured hit targets rather than
waiting for an intentionally moving panel to become stationary.

Commands, licensed sources, exact evidence locations and boundaries are in
[the implementation receipt](v-next/reference-rebuild-IMPLEMENTATION.md),
[independent QA](v-next/reference-rebuild-QA.md), and
[native terminal review](v-next/reference-rebuild-ENTRY-REVIEW.md).
Typecheck/build, canonical/public content, demos, decision motion, optional
archive and audio checks passed. The final opening covers 1440×900, 1280×720,
1280×600, 390×844, 320×700 and 844×390. Animated text contrast was checked at
three phases; the conservative minimum was 7.35:1. No live deployment, physical
device, Safari/Firefox or speaker/headphone listening claim is made.

## 4 December 2026: liquid surface and pixel reveal

The user clarified that the entrance needed Jose's flowing material and actual
pixel-to-text reveal. Public source research identified the licensed Paper
Shaders engine; the exact personal-site repository was not found. The new
surface has no CSS border, radius or box shadow, and changes its silhouette and
reflections. Return prints authored portfolio facts with original audio cues,
then the material shrinks and blurs into overlapping glyph reveals.

Native Fable 5.2 reviewed real desktop and phone frames in cmux session
`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`. The first review caught completed text
flashing before the reveal and Run darkening the material. Both were corrected,
along with the direction of the dissolve easing. In the final independent
recheck, pixels begin beneath a 75–78% opaque cover, no completed text flashes,
and Run produces a measurable brighter bloom. Its final scores were material
4, command/output 5, sound timing 4 (not heard), dissolve 4, page text 5 and
overall 4 out of 5. These are subjective comparisons, not user-study scores.

The reading page, verified content and existing coast film are preserved.
Optional sound, ASCII tide and Return wording remain deliberate choices.
The surface is more graphite-like than the reference, and faint departing
terminal text overlaps the reading page briefly. No exact pixel-match claim.
Sources, frozen-build checks and remaining limits:
[implementation](v-next/entry-fluid-IMPLEMENTATION.md),
[QA](v-next/entry-fluid-QA.md),
[native review](v-next/entry-fluid-CLAUDE.md).

## 4 December 2026: creator paragraph and social icons

Added the owner's aspiring-content-creator story, inline Instagram/LinkedIn
icons, and a GitHub action. About now uses dated native-dashboard figures rather
than the previous Metricool intervals. All social contact links share the same
static, decorative SVG treatment. No new dependency or external embed.
Source and metric definitions: [native snapshot](v-next/creator-social-20261204.md).

The foreground reviewed the rendered introduction and About through CUA and the
390px screenshot. An independent reviewer inspected desktop, 390px, 320px and
short-landscape screenshots, plus the Elda contact section through CUA.

| Type | Rhythm | Density | Restraint | Alignment | Focus |
| --- | --- | --- | --- | --- | --- |
| 4.5 | 4 | 4 | 4.5 | 4.5 | 4.5 |

Scores are independent subjective judgments out of five. The fourth paragraph
fits the existing hierarchy; 16px social marks remain recognizable beside their
text. On phones GitHub wraps to a second action row with no overlap. The work
list begins below the initial phone viewport; top navigation and the explicit
Work action remain accessible. No blocking finding required a second round.

Passed commands:

- `npm run check` and `npm run build` (existing optional ocean chunk-size warning).
- `npm run test:reading` and `npm run test:v4:content`: six case routes, twelve
  accounts, metadata/resume, canonical contacts and generated public-output scan.
- `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-creator-entry-qa node tests/vn-entry.mjs`:
  28 checks, including paragraph/link clone geometry and the typing lifecycle,
  reduced motion, no-JS and six viewport sizes. Zero axe violations.
- Independent: `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-creator-independent-qa node tests/vn-coastal.mjs`:
  36 recorded checks, four viewports, all six cases, anchors, keyboard, overflow,
  no-JS and scenery lifecycle. Zero axe violations and no runtime errors.

Both browser suites checked HTML SHA-256
`641932b866fefeb1cab984f8fab861d6cf90d09a0a6341b808f1d56f2b907176`.
Evidence lives in each command's output directory (`results.json` and PNGs).
These are local Chrome browser-emulation checks; no physical-device or new
Safari/Firefox test was run. Automated contrast checks remain incomplete over
the scenic image and are not a contrast certification. Nothing was deployed.

## 4 December 2026: slower entrance and work revealed on scroll

The owner requested more time to read the entrance and work entries that arrive
as visitors scroll. Character cadence is now up to 16ms instead of 8ms, with a
480ms paragraph stagger instead of 240ms. Terminal output advances every 320ms
instead of 220ms. The measured Run-to-gate-close interval was 3.77s; the separate
text sequence took 4.70s from the start of the cover fade. These intervals overlap.
Skipping, input interruption and silent use remain available.

The work heading and six rows reveal once on viewport entry, after actual
scrolling, using opacity and a 22px rise over 800ms. Layout space is preserved.
Native anchors, keyboard focus, reduced motion, no JavaScript and failed observer
setup keep reading available. No dependency, page copy or route changed.

Independent review identified two concrete issues and both were fixed: invisible
rows previously accepted pointer input; an extremely tall viewport with no scroll
range could leave rows hidden. Pointer input now waits for visibility, keyboard
focus reveals immediately, and non-scrollable documents settle on initialization,
resize or entrance close. Print and reduced-motion CSS restore pointer access.

Foreground inspected the real entrance and scrolling in the in-app browser,
plus 1440px and 390px screenshots. Subjective design-loop scores:

| Type | Rhythm | Density | Restraint | Alignment | Focus |
| --- | --- | --- | --- | --- | --- |
| 4.5 | 4.5 | 4 | 4.5 | 4.5 | 4.5 |

Type and alignment retain the editorial grid and legible inline social marks.
Rhythm benefits from the slower lettering and once-only row entrance. The phone
introduction is still dense but its actions fit without overlap. Restraint and
focus preserve the same content hierarchy and Elda-first ordering; scrolling is
native and the visual effect never gates a case study.

Verification:

- Typecheck, production build and `git diff --check` passed.
- `npm run test:reading` and `npm run test:v4:content` passed: six routes, twelve
  contribution accounts, metadata, resume, contacts and public-output scan.
- `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-paced-entry-qa node tests/vn-entry.mjs`:
  28 entrance checks, six viewports, keyboard/cancellation, optional audio,
  no-JS/reduced motion and zero axe violations. HTML hash `f9ae788b255339f73190ddeab772b0677c877700743f54a9bf7a03590b75a9b1`.
- `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-paced-coastal-qa node tests/vn-coastal.mjs`:
  36 checks, all six cases, four viewports, scenery lifecycle and zero axe
  violations. HTML hash `7c414c34143b42dee94bbd03c9ea0fa67a42208f2a2b36321b2371dcaeaa218e`.
- Final `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-work-reveal-qa node tests/vn-work-reveal.mjs`:
  19 checks including individual/once-only reveals, invisible pointer hit-testing,
  hash/focus, reduced motion, fallback failures, tall/resize/entrance-close cases.
  Final HTML hash `c4c3d0b23c75a61024e2d00bab63df6b53cae84055c1cf6238aa4b1a0e15bae4`.

The final guard/print correction was covered by the focused suite; the unchanged
entrance was not rerun afterward. Evidence JSON and screenshots are in those
output directories. Browser emulation is not physical-device or thermal evidence.
BFCache lifecycle was simulated; scenic contrast remains incomplete in axe.

Native Claude Code review in cmux, session
`f74897dc-da7f-45ea-88a6-e28a8d530c87`, returned a scoped pass after reading the
final source and desktop/mobile evidence. It verified event ordering for the
non-scrollable fallback and identified no remaining actionable defect. It did
not rerun the browser suites or drive a live browser; foreground browser checks
and the implementer's test receipts are separate evidence. The report is kept
with the local shared-skill installation receipt, outside the public build.

## 4 December 2026: make Work navigation animate

The owner reported that selected work simply appeared. The prior hash-change
cleanup deliberately skipped motion for Work and Explore my work, and direct
`#work` loads bypassed setup. Those three paths now start the same once-only
viewport reveal as scrolling. Rows rise 36px over 950ms; simultaneous entries
stagger by 120ms, capped at 360ms. Native scrolling and layout remain unchanged.
Later projects still wait until they enter the viewport.

The existing pending class keeps invisible/moving rows from intercepting pointer
input. Keyboard focus immediately completes its row; reduced motion, missing
JavaScript, observer failures, other deep links and unscrollable pages retain
immediate reading. Fill is retained until cleanup removes the pending class,
then the animation is cancelled so no inline transform remains.

Typecheck and production build passed. The focused browser suite passed 22
checks at 1440px, 390px and 320px, including actual opacity/position samples
through each navigation path and focus during an active reveal. The Elda row
moved from 36px/0 opacity to about 22px/0.37 opacity in the sampled 250ms, then
settled at 0px/1. Evidence: `/tmp/portfolio-work-reveal-v2-qa/results.json` and
screenshots; tested home SHA-256:
`430f179713cbb21c648305433d1b81bf4939fb7297394b68e19b71495949596a`.

Inspected desktop/phone screenshots and the local in-app browser. Subjective
design scores: Type 4.5, Rhythm 4.5, Density 4, Restraint 4.5, Alignment 4.5,
Focus 4.5. The stagger is visible without changing the reading hierarchy.
Independent Codex source review found no blocking defect. No physical-device,
new Safari/Firefox, thermal or full archive regression was run for this bounded
motion correction.

Native Claude Code in cmux, session `f74897dc-da7f-45ea-88a6-e28a8d530c87`,
also returned a scoped pass on the final source. It checked the first-visit
deep-link gate, delayed pointer guard, focus cancellation and final-frame cleanup;
it did not run browser tests. Its review and the foreground test run are separate.

## 15 December 2026 · The painted shore

I reviewed the running portfolio in the entrance, home, work and contact states at
1440×900 and 390×844. I also checked the GitHub block, the portrait, the résumé
and the six project transitions. These scores express my judgment of those frames.

| Dimension | Score out of 5 | What I saw |
| --- | --- | --- |
| Type | 4.5 | The italic greeting lands on one baseline. The body stays in a narrow column as letters resolve. |
| Rhythm | 4.5 | Each project rises into place once. There is a distinct pause between the last stamp, the signature and About. |
| Density | 4 | The calendar wraps into two parts on phones. The date and the day controls fit on the same line at 320px. |
| Restraint | 4.5 | The lighthouse and the portrait remain recognizable under the pointer. The full letter print has a separate control. |
| Alignment | 4.5 | The navigation and greeting share a margin. The stamps keep the same left edge as the project list closes. |
| Focus | 4.5 | Elda leads the page and the list. The brightest part of the sky sits to the right of the text or above it on a phone. |

Restraint was the weakest part of the first version. The zoom pulled attention
away from the greeting and a passing pointer erased part of the picture. I
shortened the displacement, feathered its edge and brought the departure wave
down to 18% peak opacity. The second pass kept the scene legible throughout.
A narrow Night capture also showed the header over a bright patch of aurora.
A darker strip under the phone navigation corrected that. The GitHub picker
now leaves more room for a date and two full-size day controls.

Claude Code updated the HTML résumé and its source styles. The print design
and downloadable PDF are unchanged. Separate native reviews caught a project
row that could remain hidden on a tall screen, phone contrast and keyboard
issues, and the need to separate the signature from dated GitHub activity.
The browser checks below were run independently of that feedback.

### Checks

Use a production build served on localhost. Set `QA_URL` to that origin for
the browser scripts. The [art notes](v-next/shore-art.md) describe the clock,
its local overrides, the fallback calendar and the asset pipeline.

- `npm run check`, `npm run build`, `npm run test:reading` and
  `npm run test:v4:content` passed. A separate build with
  `--base=/personal-portfolio/` preserved the nested asset and navigation paths.
- `npm run test:shore` covered the clock boundaries, an identical instant in
  three time zones, tab overrides, delayed and failed paintings, missing canvas,
  the GitHub parser, keyboard and touch inspection, focus, and native navigation.
  The time-zone checks requested one initial painting each.
- Ran the entry, work-reveal, coastal, browser, demos, motion, audio, entry-audio,
  sound and archive scripts in `tests/vn-*.mjs`. Chrome exercised the interactive
  entrance and return paths. Firefox and WebKit exercised navigation, the light
  selector and résumé. A separate 26-size layout sweep included 320×568,
  568×320 and 2160×1080. No tested controls overlapped the copy.
- `node tests/vn-shore-contrast.mjs` sampled 2,751 text rectangles across
  102 still frames. The lowest sampled normal-text contrast was 5.02 to 1.
  This check excludes moving film and cannot certify every animation frame.
- `npm run test:reading:performance` passed the eight route budgets. Five local
  simulated mobile loads gave a median LCP of 1,816 ms, CLS of 0.0106 and
  0 ms measured blocking time. The budgeted homepage payload was 187,017
  bytes. Optional media and later requests are measured separately.
- `npm test`, `npm run test:v4` and `npm run test:swimming` passed. The archive
  smoke test exercised WebGL and its fallback. Vite still flags the large
  optional 3D bundle. Opening the portfolio does not load that bundle.

The local review used browser emulation and automated audio measurements.
Physical phones, listening tests, sustained thermal performance and visitor
comprehension remain unmeasured.

### Follow-up · deliberate entry, headphones and a clearer wake

The 18% pass was too quiet for Tejass. The settled wave peaks at 36%, with a
brighter, slightly wider pointer trail. Reviewed desktop and phone frames
still show the lighthouse through the marks. The headphone suggestion fits
inside the glass or alongside the sound switch on a short landscape phone.
The switch stays reachable while the command runs.

The entry, clock and shore suites now verify that wheel, swipe and scrolling
keys leave the terminal in place. The keyboard shortcut focuses Skip. Touch
scrolling resumes after activation. The contrast check sampled 2,778 text
rectangles with no sampled failures. The new shore sound test observed a
single output across the terminal and reading page, two surf layers, panned
notes with ASCII off, a working mute and silent replay after opting out.
The entry and interface sound suites also passed. The résumé now declares
the same navigation transition preference as the site, fixing a Chrome error
found while checking the production route.

## 15 December 2026 · Off the clock

I kept the professional page as the main route. One ticket under the photo in
About opens `/life`. Its three chapters turn a globe into a weight plate and
then a record. On phones each illustration sits between its story and its
controls. Each chapter has a direct link and an ordinary way back. The six
case studies and the standalone downloadable résumé are available throughout.

### Editorial scope

- The owner supplied the places, the solo trip for Stan Launchpad and the
  connection to his earlier work on Anticipy. I interpreted Cali as California
  and Vancouver as Vancouver, Canada. Broad regions use representative map
  points. The stamp art illustrates a region without claiming a particular
  stop or itinerary.
- `client/src/vn/life/data.ts` holds visited, next and bucket-list entries
  separately. The first pass had no confirmed future stops. Empty lists invite
  a reader suggestion. A suggestion lives in the current page. Opening an
  email draft takes a separate click. No location service or external search.
- In the first pass only the dumbbell shoulder press had an owner-supplied rep
  count. The update below covers all three. Neither a one-rep maximum nor a machine
  configuration is inferred. The record and little karaoke verse are original
  features for this site. The player never requests a microphone.
- Coastlines and lookup data are derived from [Natural Earth’s public domain
  datasets](https://www.naturalearthdata.com/about/terms-of-use/).
  `node scripts/build-life-atlas.mjs` checks three input hashes before
  deriving the local land bitmap and city/country index. The index is fetched
  only when needed. Check source versions and hashes before refreshing.

### Visual review

I opened viewport captures of the intro, home, work, contact, About, the
journey and the résumé after fonts, imagery and entrance motion settled.
The comparison sheets are local at `design/v-next/implementation-qa/life/`
under `1440x900-sheet.jpg` and `390x844-sheet.jpg`. These scores are my
visual judgments on those captures.

| Criterion | First pass | Final | What changed or held up |
| --- | --- | --- | --- |
| Type | 4 | 4 | The italic headings carry from the opening into the journal. Weights stay in a separate, right-aligned column. |
| Rhythm | 4 | 4 | The round object stays in the same place as the desktop chapter changes. A phone reader sees each illustration once, in order. |
| Density | 3 | 4 | At 320 px the rep button fell below the screen. A shorter illustration and tighter gaps now leave the whole button visible after a Gym jump. |
| Restraint | 4 | 4 | The ticket is confined to About. The printed lighthouse fades back to a painting and waits for another gesture. |
| Alignment | 4 | 4 | The ticket tucks under the photo. The globe caption and the disc centres align even in the two-column 667 × 375 view. |
| Focus | 4 | 5 | The greeting and role remain the opening focus. The phone layout puts each chapter’s main action alongside its own count or time. |

A separate short landscape pass found a small, centred disc in a long empty
row at 667 × 375. The revised layout keeps the illustration alongside its
controls at 640 px and above in short windows. Small landscape windows give
the space occupied by the sticky header back to the reader.

### Checks and corrections

Claude Code wrote the initial résumé browser checks. In a later read-only
pass the native lead exercised the journey in Chrome and the project’s
design-director reviewed the source. The audit prompted focus restoration
after Reset, a stable audio label on first play, intentional play in reduced
motion, better target sizes, printed lyrics and a plain list before JS loads.
I also cleared stale place matches across lists, handled missing activity
modules, fixed motion behind static replay and moved stylesheet links into
the head. The latter fixed a development-only navigation snapshot taken
before layout was ready. Four repeated 667 × 375 and four 390 × 844 ticket
transitions then completed in the development build.

From the repository root, run `npm run check`, `npm run build` and
`npm run preview -- --host 127.0.0.1 --port 4187 --strictPort`. In a second
shell use `export QA_URL=http://127.0.0.1:4187` and a separate `QA_OUTPUT`
directory per suite. The following checks were exercised locally.

- `npm run test:life` covers projection and pins, drag, input ownership,
  all lifts, mute, lyrics, no script, map and module failures, printed and
  interactive ASCII art, and PDF bytes. The same suite ran under a separate
  `/personal-portfolio/` build on port 4189.
- `npm run test:reading`, `npm run test:v4:content`, `npm run test:reading:browser`,
  `npm run test:reading:audio`, `npm run test:shore` and direct runs of
  `tests/vn-entry.mjs`, `tests/vn-coastal.mjs` and `tests/vn-work-reveal.mjs`
  check the reading site and its links back to the archive.
- `node tests/vn-shore-contrast.mjs` found no sub-target text samples over
  the painting or the ASCII print on 17 viewport sizes per state. The intro
  and home checks also passed in all three lighting settings.
- `QA_RUNS=3 QA_BASE_URL=http://127.0.0.1:4189/personal-portfolio npm run test:reading:performance`
  passed all ten route payload budgets and the prefix check. Estimated opening
  bytes were 188,450 for home, 124,966 for the journal and 127,141 for the
  résumé. The throttled home median was 1,792 ms LCP, 0.0106 CLS and 0 ms
  measured blocking after first paint. These are cold Chrome simulations on
  the local preview. They exclude live analytics, physical devices, thermal
  testing, real screen reader users and field performance.

### Private preview material

With a local preview running, `node scripts/portfolio-teaser.mjs` captures
the wide cut. Add `--portrait` for the vertical cut or `--proof` for a fast
draft. Both 30-second films use actual site interactions with edited timing
and a film-only title card. The audio renders offline from the same original
instruments as the journal. Chrome and FFmpeg are required. I decoded both
900-frame H.264 exports and checked their 48 kHz stereo AAC tracks. The
MP4s, subtitles, contact sheets, review notes and draft social copy are
outside the public build. No social delivery or site deployment was part
of this pass.

## 15 December 2026 · Postmark and the flight from About

The first pass repeated a compressed italic face across the greeting, section
titles, captions and résumé. On the owner's night screenshot, “Selected work”
had much the same visual emphasis as the introduction. I compared upright
faces against the actual paintings and chose Goudy Bookletter 1911. The
name and the small “tk.” mark use original outlines in
[`build-postmark.py`](../scripts/build-postmark.py). I drew the letters
for this site without using a handwriting sample. The greeting remains an HTML
heading, with selectable text and an aria-hidden copy during the reveal.
The web résumé and social cards follow the same type direction. The PDF
and the monospaced terminal command are unchanged.

### Visual review

I compared the first-pass home views in `design/v-next/implementation-qa/life`
with `takeoff/type-final` and `takeoff/entry-check` in the same local QA folder.
I opened the 1440 × 900 and 390 × 844 viewport images for the terminal, home,
work, About and contact. These scores are my judgments of those images.

| Criterion | First pass | Revised | Evidence |
| --- | --- | --- | --- |
| Type | 3 | 5 | An upright “Hey, I’m” sets up the gold handwritten name. Upright project and résumé headings leave that gesture to Tejass. |
| Rhythm | 4 | 4 | The tail of the j clears the first line of copy. The opening still resolves before the first project rises on scroll. |
| Density | 4 | 4 | The phone introduction keeps the role, links and three actions in view. The work list retains its six stamps. |
| Restraint | 4 | 5 | The terminal, lighthouse and clock stay in place. Only an intentional ticket activation starts the plane. |
| Alignment | 4 | 5 | The name stays on the same baseline as the typing resolves. The heading and first line of copy share the left margin. |
| Focus | 4 | 5 | Elda still leads. The personal journey starts below the portrait in About and never gates the work. |

### Corrections and evidence

- On a 320 px viewport, Georgia could extend 14 px past the right edge if the
  web fonts failed. Matching fallback metrics and allowing the text to wrap
  corrected that. Giving the animated title its intrinsic width fixed a second
  issue where fractional glyph widths could push only the animated name down
  a line. Local, blocked and deliberately wide fallback runs matched within
  1.5 CSS px at 320, 390 and 1440 px in Chrome, WebKit and Firefox. The evidence
  is in `takeoff/font-verified.log`. Rebuilding Postmark produced identical bytes.
  A separate delayed download test caught the paragraph starting 3.3 px high
  on a phone and 5.6 px high on desktop after a font swap. Observing the two
  text blocks during entry brought both offsets to zero. The observer
  disconnects when the reveal finishes or a visitor interrupts it.
- At 320 px WebKit kept “hardware–software” together only while typing, which
  added one line. An optional break after the dash restores the browser's
  usual wrapping. The original and animated paragraphs matched in height
  across 62 text widths from 270 to 600 px in Chrome, Firefox and WebKit.
  The narrow screen is now part of `tests/vn-shore.mjs`.
- Claude Code in cmux contributed the first browser checks for the ticket and
  reviewed the implementation. I added checks for delayed code and coastlines,
  storage failure, changes to motion preferences, legacy canvas APIs and the
  landing itself. A late script now leaves the visible journal alone. The
  journal preloads its own coastline. If the map is late the sky fades over
  180 ms and input still dismisses it immediately. Plain rectangles work on
  canvases without rounded ones. Claude's follow-up review closed all three
  findings. I ran the checks independently.
- The pass leads to the live globe and the first New York stamp. Up next has
  the Dominican Republic with no itinerary or travel date. Suggestions remain
  local. The selectable sets are 255 lb × 2 bench, 1,200 lb × 6 leg press and
  90 lb × 8 dumbbell shoulder press.
- Side B links to [Beauty and a Beat](https://music.apple.com/us/song/1440805856)
  and the [karaoke version](https://www.youtube.com/watch?v=xO3u3T8ztsA).
  The label stays hidden until the deck styles arrive. The Apple player
  exists only after an explicit request and is removed on dismissal. With
  the CSP from `vercel.json` applied to the local document, muted Chrome at
  desktop and phone widths made no external requests before opt-in. Media
  time advanced past six seconds after Play. The automated suite uses a stub
  so it can repeat the dismissal checks offline.

### Reproduction

I ran `npm run check`, `npm run build`, `npm run test:reading` and
`npm run test:v4:content`. The public content scan covered all six cases.
I used a local production preview at `127.0.0.1:4187` for the browser checks.
Set `QA_URL` to the preview origin and `QA_OUTPUT` to a local results folder.

- `npm run test:life` passed all 40 checks at the root and again in a separate
  build using `--base=/personal-portfolio/`. A no-script click timed out
  once during parallel capture. I checked five fresh no-script visits and
  made the regression assert the link target, scroll to it and click it.
  Both full reruns passed.
- `npm run test:reading:browser`, `npm run test:shore`,
  `npm run test:reading:audio` and direct runs of `tests/vn-entry.mjs`,
  `tests/vn-coastal.mjs` and `tests/vn-work-reveal.mjs` covered the opening,
  navigation, work reveals, cases and archive. The pixel sampler
  `node tests/vn-shore-contrast.mjs` found no below-target samples over the
  three paintings, their intro states and both résumé backgrounds.
- `QA_RUNS=3 QA_BASE_URL=http://127.0.0.1:4189/personal-portfolio npm run test:reading:performance`
  passed all route budgets and 12 base-path checks. Estimated initial bytes
  were 183,356 for the home page and 119,798 for the journal in the reading
  test. Simulated mobile median LCP was 1,808 ms and CLS was 0.0106. These
  measurements describe local browser runs with throttling. Physical phones,
  production caching, field performance and screen reader users remain untested.
- `node scripts/portfolio-teaser.mjs` and the same command with `--portrait`
  capture the real ticket activation. FFmpeg decoded 900 frames in each
  30-second H.264 film and measured the original stereo score at −16.1 LUFS.
  Both cuts, a short flight excerpt, captions and a draft caption remain
  outside the site build. No deployment or social post was made.
