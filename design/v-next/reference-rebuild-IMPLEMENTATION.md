# Coastal portfolio — implementation receipt, 4 December 2026

Local work on `codex/portfolio-coastal-20261204`, based on preserved commit `85bbe56`.
Preview: http://127.0.0.1:4187/?intro=replay. Nothing in this pass was pushed or deployed.

## Delivered

- A compact coastal reading page: Instrument Serif italic headings, Aspekta body, six clickable project rows, clear Work/About/Résumé/Contact navigation, and Elda first under Anticipation Labs.
- Original coastal film, poster and SVG fallback. The film is silent, 10 seconds and 322,134 bytes. Phones start with the still; reduced motion, static mode and save-data avoid automatic video loading. The desktop scene can be paused.
- A session-once terminal opening with `npm start @Tejass_Kaushik007`, a separate gradient Run button, Return shortcut, liquid-glass motion, ASCII tide, and an interruptible transition into paragraph typing. Skip/Escape remain immediate. Deep links, reduced motion and no JavaScript retain direct reading. Replay is in the footer.
- Optional synthesized opening chord and ten typing ticks, plus restrained interface sounds. Audio requires an explicit choice; no downloaded third-party sound recording or new audio dependency.
- Instagram, LinkedIn and GitHub links. Social figures are dated snapshots with their scope visible. Project totals retain organization/team attribution; no new Elda adoption or revenue claim.
- All six case studies, twelve Anticipy contribution records, interactive HTML examples, résumé downloads and the optional Open Water archive remain available.

## Collaboration and sources

Codex implemented and integrated production code. A native Claude Code session in cmux performed independent design review: `1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`. The final terminal reviews used the UI-confirmed **Fable 5.2**, xhigh, for this session only. Earlier reading-page critique used Opus 5.5. The native teammate launch failed; no successful native subteam is claimed. Separate Codex specialists handled source/metric research, sound and browser QA.

Applied design guidance included `frontend-design` and the project `design-loop`. The user's updated `design/TASTE.md` supersedes the older white/ivory layout preferences. Jose Cruz Lopez and Tejas Thind informed interaction and composition; their branding, source and art were not copied. Exact adopted icon/font licenses and repository pins are in [SOURCES](reference-rebuild-SOURCES.md). The generated film's origin and processing are in [HIGGSFIELD](reference-rebuild-HIGGSFIELD.md). Metric provenance and limits are in [SOCIAL-EVIDENCE](reference-rebuild-SOCIAL-EVIDENCE.md).

## Verification

`npm run check`, `npm run build`, `npm run test:reading`, `npm run test:v4:content` and `git diff --check` passed. The content checks covered six routes, twelve contributions, canonical contacts, metadata, résumé synchronization, and the existing private-pattern scanner against generated output.

Browser commands use `QA_URL=http://127.0.0.1:4187`; `QA_OUTPUT` keeps new captures separate from historical receipts:

| Check | Evidence |
| --- | --- |
| Opening, six viewport sizes, controls, lifecycle, typing, opt-in sound, bypasses and replay | `tests/vn-entry.mjs`; `/tmp/portfolio-terminal-final-entry/` |
| Reading pages, six case routes, hit targets, no-JS, scenery lifecycle and failure recovery | `tests/vn-coastal.mjs`; `/tmp/portfolio-terminal-final-reading/`; 28 axe scans had no violations. This full reading pass preceded only the final two terminal layout corrections. |
| Animated terminal contrast | QA sampling at 1, 6 and 12 seconds across four widths; all 12 combinations passed, conservative minimum 7.35:1. Decorative ASCII excluded. |
| Audio | `tests/vn-entry-audio.mjs` and `tests/vn-sound.mjs`; `/tmp/portfolio-final-entry-audio-sound-worker.log`, `/tmp/portfolio-final-interface-sound-worker.log`. Opening module peak −23.41 dBFS, 1.049 seconds, one live context maximum, cancellation and failure checks passed. Module fixture measurements are separate from opening-dialog browser integration. |
| Illustrative project examples | `/tmp/coastal-demos.log`: consent, citations, cancellation/deletion, privacy, worksheets, responsive axe and no company-service calls passed. |
| Existing decision motion | `/tmp/coastal-motion.log`: 29 checks passed. |
| Optional ocean | `/tmp/coastal-archive.log`: desktop/phone real WebGL launch, helm input, native case navigation, no-JS, unavailable-WebGL and archive CSS-failure recovery passed. |
| Payload and throttled mobile lab | `tests/vn-performance.mjs`; `/tmp/coastal-performance-final-frozen/`. This is local Chrome/CDP measurement, not Lighthouse, production or physical-device evidence. |

The final opening run and independent review are summarized in [QA](reference-rebuild-QA.md) and [ENTRY-REVIEW](reference-rebuild-ENTRY-REVIEW.md). Earlier circle studies and failed terminal checks remain labeled as superseded evidence.

The final three throttled mobile observations measured a median first-visit LCP of **1,004 ms**, CLS **0.0000712**, and blocking time **0 ms**. This first-visit measurement includes the opening, not a claim about time until the full introduction finishes typing. The reading homepage compressed estimate was **128,387 bytes**; every measured reading route passed its budget. Fable's final visual judgment was 4/5 across Type, Rhythm, Density, Restraint, Alignment and Focus. It verified the repaired dissolve rather than a flat-colour cut.

## Limits

The optional pre-existing 3D archive still produces a large lazy-chunk build warning; it is not downloaded by the reading page. The full reading payload budget remains 200 kB compressed estimate, with the optional desktop film separately budgeted at 350 kB. Localhost excludes production analytics, so measured totals are not exact deployed totals.

No physical-device, thermal, Safari/Firefox, speaker/headphone listening or human comprehension study was performed in this pass. Automated contrast samples cover selected animation phases, not every possible display/frame. Social analytics are provider-reported dated figures, not an independent audience audit. No deployment or live-domain verification is claimed.
