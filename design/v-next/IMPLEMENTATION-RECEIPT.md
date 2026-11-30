# Portfolio V-next — implementation receipt

30 November 2026. Local implementation on `codex/portfolio-v-next-20261130`, starting from preserved `25780189b7c69f5f78b00e994b813a59e15d30e8` (`codex/elda-first`). Nothing pushed or deployed. Production preview: http://127.0.0.1:4187/.

## What changed

The primary website is a white/ink Aspekta reading experience with blue marks for Tejass's contributions. Work starts with Elda. Work, About, Résumé and Contact use ordinary links. Optional original motion/audio explain the role line and Anticipy connector decisions. No entry gate or boat controls are required to read work.

The owner explicitly corrected the Elda account: he developed software for hardware–software integration, beyond discovery and testing. This is now in the homepage, Elda case, shared content, metadata and regenerated one-page résumé. This is owner-confirmed contribution wording, not independent verification of hardware readiness or subsystem ownership. No new metrics or anecdotes were invented.

All six case routes remain, with all twelve Anticipy contribution accounts, result limits and team/Claude/Codex credit. Elda remains in development; Anticipy is an earlier paused product; Fellowship remains coming soon. Synthetic private-source, privacy-boundary and DocuBridge demonstrations work locally without service calls. Public artifacts and supported stories remain accessible with JavaScript disabled.

The full Open Water world is preserved at `/open-water` behind explicit Launch. Existing races, reefs, wildlife and scenic descent remain. No Three.js, scene assets or ocean CSS loads on reading pages or before Launch. Ten legacy interactive fragments lead to the archive launch choice. Leaving the archive for a case uses document navigation; a return may restart the voyage, as the interface explains.

One canonical template renderer now supplies development and prerendered HTML. Small native DOM/Web Animations enhancements replace the old reading-page React replacement. React/Three/R3F/Motion remain for the archive. No new runtime dependency was added. Existing privacy filters and production-only analytics guards remain.

## Verification

Completed checks:

- TypeScript and production build.
- Canonical content, all six cases and twelve records, metadata, attribution, limits, links, base-path eligibility and no-JS parity.
- Résumé: shared-source synchronization, one-page PDF generation and failure preservation.
- Chromium responsive/axe and navigation checks at 320, 390, 768, 844 and 1440 widths; Firefox/WebKit navigation, case reload and history checks.
- Public-output scan and contact checks; real 404 GET/HEAD behavior; product images decode successfully.
- All synthetic demos including consent, revocation, cancellation, deletion, citations, worksheet change and reset. No service calls or browser exceptions.
- Archive launch/close/relaunch, real WebGL at desktop and phone sizes, keyboard movement, native case links, no-WebGL recovery, no-JS field guide and ten legacy hashes. Existing controller/V4 simulation checks remain passing.

- Motion: 29/29 checks, including actual 1280×900 playback and an intentionally too-short viewport that must stay still. Actual opening, repeat-visit suppression, silent replay, Escape and reduced-motion preference changes also checked in Chromium, Firefox and WebKit.
- Performance: all nine reading-route payload budgets pass. Home is 106,288 bytes of locally encoded response bodies (106,189-byte compressed estimate). Five cold mobile CDP simulations: median LCP 656 ms, CLS 0, observed post-FCP long-task blocking 0 ms. This is not formal Lighthouse TBT or field INP. Production-only analytics/provider costs are excluded.
- Subdirectory compatibility: eleven checks of a separate `/personal-portfolio/` build, including font paths, résumé links and true 404s. Dev/preview prefix handling and copied résumé URLs were fixed.
- Audio: the actual browser oscillator graph passes digital stereo metering: opening −23.77 LUFS / −12.41 dBTP, quiet decisions −25.23 / −12.54, expressive −25.78 / −12.54. Native AudioContext activation, silent replay, Stop/closure and reduced-motion audio checks pass. The final rebuild changed only the nav minimum width and generated chunk names after that audio capture; synthesis code is unchanged.

Receipts: [performance](qa/performance-summary.md), [audio](qa/audio-measurements.md), [archive regressions](qa/archive-browser.json), [native Claude contribution and visual review](NATIVE-IMPLEMENTATION.md), [desktop](qa/home-desktop.png), [phone](qa/home-phone.png).

Browser emulation and local measurements do not establish field Core Web Vitals, physical-device thermal behavior or human comprehension.

## Review and resolutions

Actual native Claude Code Fable 5.2 lead in cmux coordinated art/CSS, motion/audio and an independent visual reviewer. Codex coordinated canonical content/routing, synthetic demos, archive integration and independent source/browser/performance/audio checks. Native lead session `50428820-19e3-470f-89f6-ab3bc33d291b`; motion session `8871d159-a8b7-4f28-95ec-3d6c3405381c`. Failed pane launches were not counted as completed work.

The independent native visual review covered twelve route/viewport combinations and found no blocker or major issue in its scope. Its minor findings were resolved or assessed: Work now has a 44×44 target; consent has an enclosing clickable label of at least 44px verified in all three engines; phone controls were compacted to two rows and their empty reserve shortened; the Elda case image intentionally differs from the smaller homepage-row cap. Root reviewed actual screenshots after these changes.

Source review also caught and fixed dev résumé aliases, subdirectory handling, late offscreen audio, lost Stop focus, failure-message overwrite, and failed archive CSS retry. The archive failure test now proves a fresh document/CSS request and a styled working scene after explicit reload. The original six archive browser groups passed; the saved final filtered receipt records the three added/affected groups.

The Mac locked near the end, stopping further Screen Control. Native independent visual review is complete for its documented scope; its optional second behavior pass remains pending and is not counted. Codex's separate production-browser, accessibility, audio and motion checks above are completed evidence. No claim is made that every native reviewer performed every test.

## Deliberate implementation choices

- Quiet is the default. `?motion=static`, `?motion=quiet` and `?motion=expressive` provide actual comparison builds; no human preference-study claim is made.
- Audio is synthesized only after explicit sound activation. Its small code shares the motion module instead of creating a separate lazy chunk: the combined minified gzip module is below the individual 4 KB motion budget. There is no audio asset fetch or audio autoplay.
- Aspekta font binaries and license are unchanged. The archive keeps its original Spectral face. Anticipy's existing public screenshot has a 33,372-byte WebP derivative; the source JPEG remains. No product content was retouched.
- Physical listening and an unfamiliar-reader comprehension check remain release checks. Automated scores are not proof of originality, human authorship or a perfect experience.
