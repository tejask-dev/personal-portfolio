# Liquid entrance — implementation receipt

4 December 2026. Local work in `codex/portfolio-coastal-20261204`, based on
preserved coastal commit `6da3e92`. Preview: http://127.0.0.1:4187/?intro=replay.
No push or deployment performed for this revision.

## What changed

The earlier outlined, tilting glass card is replaced by a live liquid material.
Its silhouette subtly deforms, reflections flow through the surface, and Run
changes its speed and tint. There is no container border or box shadow. The
gradient Run button retains a keyboard focus indicator.

The command types with uneven delays. Run prints seven authored lines about
Tejass, one per beat, followed by a brief hold. The terminal then shrinks to 0.82
and blurs to 24px while dissolving. The greeting and three introduction
paragraphs resolve from small pixel patterns into normal letters; blocks
overlap, words reserve their space, and links arrive with their text. Actual
headings, prose and link DOM stay intact for accessibility.

Optional sound is original Web Audio synthesis: launch, short output ticks,
three-note ready chime and a soft departure sweep. No reference samples were
downloaded. Audio starts only after checked Play sound plus Run, and stops on
skip, hidden page or removal. Reading-page sound controls remain available.

## Sources and authorship

- Jose's public account is [cjxsez](https://github.com/cjxsez). All 27 public
  default-branch trees and focused code searches were checked; the personal
  site's repository and its own source license were not found. This is not
  evidence that the repository is private.
- The reusable engine is [Paper Shaders](https://github.com/paper-design/shaders),
  `@paper-design/shaders@0.0.84`, Apache-2.0, zero dependencies. LICENSE and
  NOTICE are distributed under `public/licenses/`. The shader is imported lazily.
- The mask, UV displacement, controller, typography, colours, copy, glyph reveal
  and audio implementation are original to this project. Jose's commercial
  Teodor font, personal copy and site wrapper were not copied.
- REA inspected the public page through an isolated local Chrome target;
  evidence `ev_fb3b0ac3b61975e7940e245243efe507fde7fd69f5967f2f2f6fee35b1359808`
  confirmed the Paper canvas wrapper. Source inspection and actual native
  Claude browser observation supplied separate mechanism and timing evidence.
- [Reference research](entry-fluid-REFERENCE.md) records exact sources,
  upstream commit, inspected bundles and the limits of the GitHub search.

No further Higgsfield generation was needed: live rendering responds to Run,
viewport and lifecycle. The previously generated coastal film remains in the
reading page. No additional credits were spent in this entrance revision and
the owner's reported 4,000 balance was not independently checked.

## Loading, accessibility and cleanup

- A preprocessed 512px mask (43,762 bytes) avoids running the image solver in
  visitors' browsers. Editable SVG and `scripts/build-entry-mask.mjs` reproduce
  it using the pinned package and local Vite server.
- One shader canvas, capped at 900,000 physical pixels. Delayed imports and
  image loads check cancellation before mounting. Context loss or asset failure
  leaves a static surface and working controls.
- Deep links, repeat visits, reduced motion and static mode preserve direct
  reading. No JavaScript exposes the entire ordinary HTML portfolio.
- Skip, Escape, wheel and hidden-page cancellation release animation/audio
  work. Held Return does not restart boot. Text animation cancels on visitor
  interaction and restores the full originals.
- Mobile keeps all controls in view; the short landscape terminal scrolls its
  output to the latest line. No page scroll hijacking is introduced.

## Verification

The final preview fingerprint is
`3f5ac8258885a1b8c3d601c37aa78e7390a0fbaf0b9d4af44be67d1de02c7303`.
Final assets: `index-aqXFjQ0t.css`, `index-fWIW3lq4.js`,
`entry-liquid-BrT2obda.js`. The full entry suite and native transition recheck
used the immediately preceding `251d23a854d65c6a5ed71ac6be991265795a4869bb6c64fe42dae580ea8866ea`
build. The final delta only extends the shader's text-safe dark area during
boot on narrow/short layouts, including resize; focused contrast and shader
lifecycle evidence for that delta is recorded separately in the QA receipt.

- TypeScript, production build, `test:reading` and `test:v4:content` passed.
  Six case studies, twelve contribution accounts, metadata, resume and
  public-output safeguards remain covered.
- Focused entry browser suite: 28 recorded checks, six screen sizes, six axe
  scans with zero violations. Includes actual pointer/keyboard entry, session
  and replay, dither geometry, no-JS, reduced motion, late imports, failed mask,
  blocked WebGL, lost context, repeated/held input and cleanup.
- Twenty-four actual idle/boot shader-frame contrast samples passed on the
  final build; minimum 5.34:1. The corrected compact boot text measured at least
  6.26:1 at both 320px and short landscape. Shader lifecycle and actual GPU
  compact-to-wide-to-compact shade checks also passed. Earlier separate frame
  captures changed 25.2% of pixels, confirming a live material.
- Audio graph tests exercised native context lifecycle and missing/rejected
  audio handling. Offline peak was -26.22 dBFS without clipping; maximum one
  entry-engine context and six active sources. These are measurements, not listening tests.
- Production dependency audit: zero vulnerabilities. The new shader has zero
  transitive dependencies; existing development-only audit findings were not
  changed with an unrelated automatic dependency update.

Detailed commands, captures and scope are in [independent QA](entry-fluid-QA.md).
[Native Claude review](entry-fluid-CLAUDE.md) records the actual Fable 5.2 session's
reference study and final visual comparison. Its criteria are design judgments,
not a claim of pixel identity or human usability testing.

The native review found a real transition defect: complete original text became
visible before the glyph clones replaced it. The controller now prepares hidden
originals and empty clones at the start of the dissolve, with a 520ms playback
delay. The cover holds for 345ms and fades over 805ms; the material accelerates
into its blur/shrink. Removing an excessive Run-only darkening and slowing the
idle flow makes the Run bloom visible. Claude rechecked all three corrections
on desktop and phone against the preceding full-suite fingerprint: fixed, approximately 4.4s
from Return to full introduction, with the first pixels appearing under a
75–78% opaque cover. Its final subjective score was 4/5 overall and 5/5 for page
text. Graphite-like material and about 300ms of faint terminal/page overlap
remain minor visual differences from the reference, documented rather than
represented as an exact clone.

## Performance and limits

Three final-build Chrome runs with 4x CPU slowdown and 1.6Mbps emulation measured
median mobile first-visit LCP 1,376ms, observed blocking time 0ms after FCP and
CLS 0.000091. An earlier liquid-build run recorded 247ms blocking, including
first shader compilation, so the final zero does not establish zero compilation
cost on other devices or cold graphics drivers. Reading payload budgets passed
at 129,309 estimated compressed bytes. The separately lazy shader bundle is
about 10KB gzip and is not loaded on reduced-motion/direct-reading paths.
Reproduction: `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-fluid-performance-final QA_RUNS=3 node tests/vn-performance.mjs`.
The JSON report and summary are in that output directory. Local totals exclude
the production-only analytics provider and are not exact deployed totals.

These are local Chromium lab results, not Lighthouse, field, physical-device or
thermal evidence. Safari/Firefox and speaker/headphone listening were not
checked in this revision. Shader patches depend on the pinned upstream source;
review the replacement anchors and repeat visual/fallback checks before an
upgrade. The page retains working reading controls when graphics fail.
