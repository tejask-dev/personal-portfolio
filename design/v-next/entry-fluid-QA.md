# Fluid opening — independent local QA

Date: 4 December 2026. Preserved baseline: `6da3e92`.

**PASS for this focused local check**, completed at 23:45 UTC. No scoped critical
issue remains. Production files, broad reading tests and the previous coastal
receipt were not edited by this worker.

## Frozen build and evidence

- Preview: `http://127.0.0.1:4187`.
- Full entry suite: `QA_URL=http://127.0.0.1:4187 QA_OUTPUT=/tmp/portfolio-entry-fluid-native-final node tests/vn-entry.mjs`.
  **28 checks passed at 23:42 UTC**, with homepage HTML SHA-256 unchanged:
  `251d23a854d65c6a5ed71ac6be991265795a4869bb6c64fe42dae580ea8866ea`.
- The subsequent change affects only compact boot shader shading and its resize
  guard; the controller, reveal logic and CSS remain unchanged.
- Final shader-only regression and contrast runs passed at 23:45 UTC on unchanged
  SHA-256 `3f5ac8258885a1b8c3d601c37aa78e7390a0fbaf0b9d4af44be67d1de02c7303`.
  Six focused shader checks and their reproduction script are under
  `/tmp/portfolio-entry-fluid-shader-final`; **24 contrast samples**, their script
  and screenshots are under its `contrast` directory. Each run retains its own
  `results.json` and fingerprint.

## Verified behavior

All six opening sizes passed: 1440×900, 1280×720, 1280×600, 390×844, 320×700 and
844×390. The container has no CSS border or outline. Run, Skip and Play sound
fit completely inside each viewport, and the real Run/Skip hit targets remain
at least 44×44 px. The full command fits at 320 px. Recorded command samples
grow as valid prefixes of `npm start @Tejass_Kaushik007`; Run completes an
unfinished command immediately.

The live liquid surface produced changing rendered pixels: **24.9% of viewport
pixels changed** between the two sampled frames. Context-loss handling, blocked
WebGL, a failed mask request and dismissal before the lazy shader import resolves
all retain usable reading/entry controls. Synthetic hidden-document cleanup
removes the opening. Application animation callbacks settle after disposal and
completed entry. Reduced/static replay creates no active shader canvas, running
CSS animation or pointer tilt.
The final shader regression also resized the actual Run flare from 320 to 1440
and back to 320 px. The GPU's text-shade uniform changed from approximately .18
to .35 and back to .18; disposal then stopped animation callbacks.

The overlapping paragraph reveal was observed on desktop, 390 px and 320 px.
Pixel-noise glyphs settle to their original `data-char` values, and unrevealed
glyphs remain hidden. Paragraph and link x/y/width/height remain within 1.5 px
of the unchanged original DOM during the effect. The original heading and intro
HTML remain intact; decorative clones are hidden from assistive technology,
contain no keyboard stops, and are removed at completion. Desktop samples show
182 then 298 of 298 non-space paragraph glyphs entering or completing their
reveal, with the intended overlap between blocks.

A mutation observer records the exact start of leaving and dialog removal. At
0, 202 and 401 ms into leaving, both original text blocks have opacity 0; both
decorative clones and all 312 heading/paragraph glyphs already exist, with zero
glyphs revealing or visible. This verifies the 520 ms preparation delay without
an original-text flash. Observed dialog removal occurred **3089 ms** after Run.

Session-once behavior, replay/focus return, Return from Run and the sound checkbox,
Skip/Escape, pointer/keyboard cancellation, hash/case/storage-denial bypasses,
deferred scenic video and no-JS reading all pass. Entry remains silent without
consent; checked Run starts audio. This verifies browser audio starts and consent,
not the perceived mix or the audio owner's separate cue assertions.

## Accessibility, contrast and visual inspection

Six axe scans reported **zero violations**. Canvas/gradient contrast remained
incomplete in axe, so it was measured separately in idle and actual Run-flare
states at shader times 2.4, 8.4 and 14.4 seconds across 1440, 390, 320 and 844 px:
**24 combinations, zero sampled failures, minimum 5.34:1** (idle desktop Return
label at 14.4 seconds). The corrected compact boot samples have a minimum of
**6.26:1 at both 320 and 844 px**.

The sampler pauses/seeks the real upstream ShaderMount, completes the entrance,
waits for the command, and uses the real Run action for flare samples. It holds
animation callbacks after the seventh boot line and before leaving, preserving
the actual flare uniforms. It clips text rectangles to every overflow ancestor,
preserves backgrounds while hiding only glyphs, and compares rendered pixels
with computed foreground colors. Visible boot text is included; decorative
aria-hidden ASCII is excluded. These are conservative sampled ratios, not
exhaustive certification of every continuously animated frame.

Actual captures inspected under `/tmp/portfolio-entry-fluid-native-final` include
`entry-{1440,390,320,844}.png`, the two 1280 px
heights, `liquid-frame-{a,b}-1440.png`, fallback, launch/fade, and
`entry-dither-early-1440.png`, `entry-dither-{390,320}.png` plus the corresponding
finished pages. The pixel-phase captures show stable word/link positions and
the finished captures restore complete readable text.
Final compact boot captures are
`/tmp/portfolio-entry-fluid-shader-final/contrast/entry-boot-320-phase-14.4s.png`
and `entry-boot-844-phase-14.4s.png` in that directory; resize captures are
`boot-resized-wide.png` and `boot-resized-compact.png` in its parent directory.

## Regression resolved and limits

The first frozen run caught horizontal scrolling at 390 px: dialog scroll width
439 px in a 390 px viewport. Both the negative liquid inset and nowrap ASCII
contributed. The owner reduced the phone inset and clipped the decorative ASCII;
the complete final run passes phone and landscape overflow checks. Earlier
failure/diagnostic evidence is preserved at
`/tmp/portfolio-entry-fluid-before-overflow-fix`; its mixed-build diagnostic is
not a final frozen pass.

The native review then found original text briefly visible before clones mounted.
The preparation-delay assertions above verify its correction. Expanded boot
contrast sampling subsequently caught the final log crossing a bright reflection
at 320 px (1.00:1) and short landscape (1.37:1 after correct clipping). The owner
added stronger compact boot text shading with a resize guard. The final 24-sample
pass verifies that correction while retaining brighter larger-layout flare.

This is local Chromium with responsive emulation. Context loss, blocked WebGL,
request failure and visibility changes were induced to test handlers. No physical
phone, cross-browser certification, deployment, live-domain check or full reading
suite rerun is claimed by this focused receipt. Prior reading evidence and the
implementation owner's separate checks retain their own attribution.

## Final handoff

Full-suite evidence remains attributed to `251d23a…` (28 checks, six axe scans).
The final shader-only build `3f5ac825…` passes six focused regressions and all
24 idle/boot contrast samples, including compact resize from .18 to .35 and back
to .18. Both full hashes and evidence paths are recorded above. All QA browser
processes are closed; the receipt and test script are ready for the local commit.
