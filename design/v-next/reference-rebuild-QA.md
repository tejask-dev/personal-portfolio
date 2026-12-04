# Coastal rebuild — independent local QA

Date: 4 December 2026. Branch: `codex/portfolio-coastal-20261204`.

Result at 23:00 UTC: **PASS for the scoped local opening and reading checks**.
The terminal opening passed the final frozen build; the full reading suite passed
the preceding build before two opening-only CSS corrections. Exact fingerprints,
coverage and limitations are recorded below. The earlier 22:27 coastal baseline
evidence is retained separately.

## Scope

Independent review of the compact coastal reading site, with edits limited to this
receipt, `tests/vn-coastal.mjs` and `tests/vn-entry.mjs`. The running production preview and actual
screenshots are the evidence for browser claims. Source review alone does not
establish browser behavior, deployment, physical-device behavior or user preference.

The scripted pass covers 1440×900, 390×844, 320×700 and short landscape 844×390; six clickable case studies;
Elda-first work; role and hardware-development labels; the twelve Anticipy
contribution disclosures; native Work/contact links and browser Back; keyboard
skip/focus; overflow; axe accessibility including contrast; and complete no-JS
reading. Motion checks cover pointer transforms and the final scenic film.

## Commands and evidence

- `node --check tests/vn-coastal.mjs` — passed.
- `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-coastal-reviewed-qa node tests/vn-coastal.mjs`
  — passed against the production preview, including the final film and poster.
- Baseline evidence directory: `/tmp/portfolio-coastal-reviewed-qa`.
- Machine-readable results: `results.json`; sampled contrast: `contrast-measurements.json`.
- Screenshots: `home-{1440,390,320,844}.png`, `home-full-{width}.png`,
  `work-{width}.png`, `contact-{width}.png`, `elda-{width}.png`,
  `anticipy-{width}.png`, `home-no-js-390.png`, `film-start-1440.png`,
  `film-mid-1440.png`. Anticipy captures were refreshed with an instant scroll to
  the page top so the earlier disclosure interactions did not crop the header.
- Tested build `docs/index.html` SHA-256:
  `3847171bd37977dc84f50e2b9e7f1598d5977a859ad70336c042f5d8ea7f7cfb`.
- Film SHA-256: `20468d266261899c199aba938507d2406d3d964f687fbd2e0c65606f584fbef7`.

## Functional checks

At each of the four viewports, all six case links were actually clicked, with browser
Back returning to the homepage after each. Each case retained its canonical URL,
article metadata and nonempty description. Work and Contact navigated to native
hashes, and the email link retained the intended `mailto:` destination. No page
runtime errors were reported. Work begins at Elda. Navigation and case links
have at least 44×44 px hit targets. Keyboard Tab reaches the visible skip link
and Work link, and Enter activates their native anchors. No tested page overflowed.
At 320 px, separate center-point hit testing reached every intended navigation
link and the 80×44 px Sound off button, without an invisible full-row target.

The homepage retained COO at Anticipation Labs, software for hardware–software
integration and the bracelet's in-development status. The legacy homepage
opening panel is absent; the later intentional footer Replay opening action is
covered by the separate terminal suite below.
The Elda case retained its development and Apple Watch prototype distinctions;
Anticipy retained all twelve disclosures and the C5 audio-verification limit.

## No-JavaScript reading

A separate JavaScript-disabled context loaded the homepage and all six case
routes with visible titles, no dead playback controls, working native Work and
case links, and a functioning C12 disclosure. The CSS poster remained visible,
the film was never fetched, and all seven routes stayed within the phone width.
The earlier dev-server check was not used for styled no-JS acceptance: Vite
development injects this project's imported CSS through JavaScript. The built
preview supplies the stylesheet directly and passed.

## Accessibility and contrast

All **28 axe scans reported zero violations** across the homepage and six cases
at four widths. Two generic demo containers originally had `aria-label` without
a group role; the implementation owner added `role="group"`, and the final scans
no longer reported those manual-review items.

Axe could not determine contrast for some row text over the homepage scenery,
or case-page text over the subtle radial gradient. A separate rendered-background check hid
only those text elements, retained layout and scenery, captured the same text
rectangles, and compared each rectangle's background pixels with its computed
foreground color using the WCAG luminance formula. All sampled labels had
opacity 1 and a minimum ratio above 4.5:1:

| Sample | Lowest measured ratio |
| --- | --- |
| Desktop poster | 8.55:1 |
| Phone poster | 9.24:1 |
| Desktop film at 1, 5 and 9 seconds | 8.57:1 / 8.56:1 / 8.55:1 |
| Desktop contact | 7.54:1 |
| Phone contact | 6.89:1 |

These are conservative minima across the sampled text rectangles, not a claim
that every frame of the film was contrast-measured.

For the case-page gradient, the brightest composited background is bounded by
`rgb(37,54,54)` after rounding each channel upward. In isolated browser pages,
replacing only that gradient with this constant bound produced **12 additional
color-contrast scans with zero violations and zero incomplete results** across
all six cases at 1440 and 390 px. This conservative synthetic check is recorded
separately in `case-gradient-contrast.json`; it is not counted as an unchanged-page
axe scan.

## Visual review

The final screenshots were opened and reviewed at all four widths, including
the phone work/contact sections, Elda and Anticipy case headers, no-JS page and
playing desktop film. The review records observations rather than usability scores.

| Aspect | Observed result |
| --- | --- |
| Type | Modest italic greeting and contact heading, with readable sans-serif body copy. |
| Rhythm | Sections have clear breathing room; project rows maintain a repeatable vertical rhythm. |
| Density | Work is a compact six-row list; long contribution evidence stays inside its case. |
| Restraint | No Replay opening panel or loading gate; the dark scenery remains subordinate to the text. |
| Alignment | Shared column edges hold on desktop and phones; labels, row numbers and links align consistently. |
| Focus | The greeting, current role and Elda-first work remain identifiable; native Work navigation is immediately available. |

The initial fixed scenery control overlapped phone content. Its later utility-row
placement on phones and short landscape passed inspection; reduced/static mode
now hides this unnecessary action entirely. The earlier undersized phone Work link also
passed the final 44 px check after correction.

## Motion and film lifecycle

The initial lifecycle pass verified that pointer offsets remain bounded, settle
without continued animation-frame callbacks, and reset with no further callbacks
after explicitly pausing. It then exposed a reduced-motion state mismatch:
moving the pointer, pausing, resuming, moving again, and changing the emulated
OS preference to reduced motion stopped the transform updates but left the
state `running` and the button enabled as “Pause scenery”. A fresh, idle page
handled the preference change correctly. This reproduced in Chromium without
the test's frame counter instrumentation and was reported to the implementation
owner. The active frame's resting branch now synchronizes the control state;
the exact regression sequence passed on the final build.

Final checks verified:

- Pointer offsets stay within 6 px horizontally and 4 px vertically, settle,
  and stop scheduling application animation-frame callbacks.
- Desktop film is muted, inline and looping. Browser video-frame callbacks
  observed 240 frames and a timeline wrap during the 10-second loop.
- Touch/coarse-pointer and save-data contexts start paused without fetching the
  MP4. Explicit Play loads it, and Pause stops playback.
- Initial reduced motion and `?motion=static` never fetch the MP4 or start a
  running animation, and hide the scene action. A runtime reduced-motion change
  stops playback and motion and hides the action.
- Explicit pause, synthetic hidden-document and pagehide events stop playback
  and reset pointer offsets. Visibility restoration without pointer input does
  not start a transform loop.
- Aborted media fetches and rejected `play()` promises remove the failed video
  while preserving the still image and readable content.

## Limits

This is local Chromium and responsive emulation. Hidden/pagehide transitions were
synthetically dispatched to test the handlers; they are not physical background-tab
measurements. No deployment, live-domain verification, physical phone check,
real visitor study, audio evaluation, cross-browser certification or full archive
gameplay test is part of this focused pass. Existing broader tests remain separate
evidence. Screenshots and JSON remain in the stated local evidence directory.

## Final terminal opening

The user replaced the circular/card direction with a terminal-led opening. Earlier
visuals under `/tmp/portfolio-entry-qa` are superseded. The final visible contract
is `npm start @Tejass_Kaushik007`, “Press Return to Run”, a Run button, Skip intro,
and a separate unchecked Play sound control.

Final opening command:

`QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-terminal-final-entry node tests/vn-entry.mjs`

It passed at 23:00 UTC on homepage HTML SHA-256
`2e2189449cfa3e718a80243c9727c7a84eb22a7aa26ce43c17f4126861276539`.
The test checks the fingerprint again before completion. Six opening viewports
passed: 1440×900, 1280×720, 1280×600, 390×844, 320×700 and 844×390.
Run, Skip and the sound label remain entirely inside each viewport; Run and Skip
have real pointer hit targets of at least 44×44 px. The complete command fits at
320 px. Six axe scans reported zero violations, with gradient/image contrast
incomplete and addressed separately by the sampled check below.

Browser checks verified:

- Fresh root visits show the modal; Run, Return from Run or the checkbox, Skip
  and Escape work. Tab stays out of the inert reading-page controls. A completed
  or skipped entry is remembered once per session; explicit replay restores focus.
- Hash links, case routes, reduced motion, static mode and blocked storage bypass
  automatic entry. Explicit reduced/static replay has no running animations or
  pointer tilt. No-JS reading stays visible with a working Work anchor and no
  dead replay control.
- Run types launch logs and closes the dialog after a measured **1915 ms**.
  Decorative main typing progresses and finishes within the bounded test window;
  the original intro node and its complete HTML remain unchanged. The clone has
  no duplicate IDs or keyboard stops and is hidden from assistive technology.
  Keyboard and pointer interaction cancel it immediately.
- Scenic video requests remain deferred while entry is open or leaving and start
  after it closes. Replay pauses an already-created film.
- Fresh entry, unchecked Run, Skip and Escape do not create an audio context.
  Checked Run starts the three expected chime oscillator voices. This verifies
  consent and browser starts, not perceived audio quality or the separate typing
  tick mix; the audio owner's tests are separate evidence.

Because the requested glass warp deliberately keeps the Run button moving,
Playwright's stability-waiting locator click cannot settle. The test uses a real
pointer click at Run's measured center after entrance, first checking that the
center actually hits that button. It does not force a click through an overlay.

Final screenshots are in `/tmp/portfolio-terminal-final-entry`: six entry sizes,
`entry-transition-1440.png`, `entry-fade-1440.png`, `entry-typing-1440.png`,
`entry-finished-1440.png` and `entry-no-js-390.png`. These were visually inspected;
the final captures show the complete narrow command and visible controls.

## Final animated contrast samples

The corrected terminal passed rendered-background text-rectangle measurements at
1, 6 and 12 seconds for 1440, 390, 320 and 844 px viewports: **12 combinations,
zero sampled failures, minimum 7.35:1** (`~ zsh`, 390 px, 12 seconds).

Evidence and the reproduction script are under
`/tmp/portfolio-terminal-final-contrast`, with the same final build fingerprint
as the opening suite. `results.json` records each text string, font size,
required ratio and measured minimum. The method finishes finite entrance/typing
animations, seeks infinite decorations to each phase, disables text transitions,
records real visible text-node rectangles and foreground colors, then hides only
glyph colors/text shadows while preserving layout and backgrounds. Browser canvas
pixels supply conservative minimum WCAG luminance ratios for those rectangles.
Decorative aria-hidden ASCII is excluded. This is sampled phase evidence, not
exhaustive certification of every continuous animation frame.

## Reading integration and resolved regressions

The final full reading command was:

`QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-terminal-final-reading node tests/vn-coastal.mjs`

It passed at 22:56 UTC on
`32af3925876ca1e46e2b289ecd820f7efa51dd21579b0c9e03315fa208d55497`:
all four reading viewports, all six clicked cases, metadata and browser Back,
Work/contact and keyboard behavior, 28 axe scans with zero violations, complete
no-JS reading, and all atmosphere/video lifecycle scenarios. The owner then made
two opening-only CSS corrections: narrower phone prompt spacing and a shorter
glass/landscape height rule. The opening suite was rerun on the new fingerprint;
the 28 reading scans are explicitly attributed to their preceding build.

The integration checks caught and the owner resolved:

- Navigation padding at 320 px placed Sound off over Contact, leaving a 6 px
  clickable strip. The final reading suite verifies the corrected native targets.
- Static replay still animated or tilted. Final opening checks verify both stop.
- Moving reflections reduced prior terminal small-text contrast to 2.60:1 in one
  320 px sample. The final dark backing passes all twelve sampled combinations.
- The new command clipped its final characters at 320 px (197 px field versus
  202 px content). The corrected spacing now passes the complete-command check;
  failed evidence is preserved at
  `/tmp/portfolio-terminal-final-entry-before-command-fix`.

No scoped critical issue remains from this pass. Local responsive emulation,
sampled contrast and browser instrumentation retain the limitations stated above;
no deployment or physical-device claim is made.
