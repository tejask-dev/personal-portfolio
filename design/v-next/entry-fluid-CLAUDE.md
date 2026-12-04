# Fluid entry: reference observation and acceptance criteria

- Author: Claude Code, native session `1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`, model Claude Fable 5.2 (`claude-fable-5-2`). Read-only; no production edits.
- Reference observed: `https://josecruzlopez.com/` (the `www.` host did not resolve), 2026-12-04, Playwright Chromium, 1440×900, three loads.
- Baseline compared: our frozen production build at `http://127.0.0.1:4187/?intro=replay`, as measured in `reference-rebuild-ENTRY-REVIEW.md` ("Final recheck").
- Evidence: `design/v-next/implementation-qa/coastal/review/jose/idle-*.jpg` and `run-*.jpg` (git-ignored), plus in-page logs of phase, blur, size, typed characters and Web Audio start calls.
- Limits: desktop Chromium only. I cannot hear audio; sound notes are start times and buffer lengths, not timbre. Not observed on the reference: phones, reduced motion, repeat visits, the tap flow.
- Use: this is for matching the feel. The text, command, colours and any shader settings must stay Tejass's own.

## 1. What the reference does (observed)

Times are milliseconds after Return unless stated.

### Material

- **Shape with no CSS box.** A 563×563 stage holds a 1126×1126 canvas (2× density). The canvas and its parents have no border, no radius, no shadow, no clip and no mask. The page is white.
- **Edges move.** The outline is a rounded square whose sides bow and ripple independently. In the running state the top edge bows by roughly 15px over 500px (`run-01996.jpg`).
- **Interior.** One continuous field running from near-white to near-black, with a single iridescent band (red, yellow and blue fringes) that drifts (`idle-06006.jpg`).
- **It reacts to Run.** During the output the field flares: a bright white-cored iridescent shape sweeps across most of the panel (`run-01996.jpg`). At rest it is calm.
- **Entrance.** At 2.3 s after navigation the material is a pale, heavily blurred cloud (`idle-02347.jpg`). At 6.0 s it is sharp.
- **Controls live in the material.** A frosted bar at the bottom holds "Press `return ⏎` to run" and a small Run button that has its own shader ring. Both are gone once it runs.

### Command and output

- **Command auto-types before any input.** 17 characters in about 1.2 s, starting about 0.9 s after the DOM is ready. Intervals vary between 50 and 150 ms, so it reads as a person typing.
- **Output prints line by line, not character by character.** Nine lines arrive between 146 and 1746 ms: three quick ones (146, 296, 345), a pause, then one every 200–250 ms (645, 846, 1096, 1296, 1496, 1746).
- **Two columns.** Each result line has a dim label and a bright value, aligned (`run-01996.jpg`). The last line is "ready".
- **Phases.** `ready` → `running` at 0 → `leaving` at about 2345 → removed at about 3495. There is a hold of about 600 ms between the last line and leaving.

### Sound (Web Audio start calls)

| Time | Event |
|---|---|
| 6 | 40 ms buffer plus a 440 Hz oscillator (the key press) |
| 35, 128, 248, 607, 827, 1047, 1268, 1488 | 30 ms buffers, one just before each output line |
| 1708 | three oscillators at 660, 990 and 1320 Hz, on the "ready" line |
| 2307 | one 0.7 s buffer, as leaving begins |

Sound plays on Return with no opt-in control; the terminal only says "# best with sound on".

### Dissolve

- **It melts; it does not zoom.** From 2345 to 3495 the stage blurs from 0 to about 24px on an accelerating curve and shrinks from 563px to about 462px (scale ≈ 0.82).
- **Overlay fade.** The full-screen white cover goes 0.99 → 0.91 → 0.59 → 0 between about 2700 and 3450.
- **The page is already underneath, in place.** The photo and greeting show through the fading cover where the terminal was (`run-03071.jpg`).

### Page text

- **Starts during the fade.** The greeting is on at about 3200, while the cover is still about 60% opaque.
- **Paragraphs run in parallel with staggered starts.** Six blocks (11, 152, 150, 141, 48 and 40 characters) start roughly 250–350 ms apart and overlap. One block ran 20 → 152 characters between 3452 and 4502, about 125 characters per second.
- **Done at about 4.9 s.** 523 of 542 characters were on at 4752.
- **No caret and no reflow.** Every character is its own span inside an unbreakable word span. Untyped characters are transparent, so the layout never moves.
- **Soft leading edge.** Each character runs a 220 ms settle from 25% opacity and 1.5px blur. Ahead of it sits a band of black pixel blocks (`run-03333.jpg`, `run-04013.jpg`). Inline logos resolve with the sweep.
- **Accessible text is separate.** The real sentences are in visually hidden spans; the animated characters are `aria-hidden`.

## 2. What I inferred (not measured)

- The outline is drawn by the shader's alpha. Basis: no CSS shape anywhere, and the edges ripple.
- The flare on Run is a shader parameter change. Basis: the picture changes sharply while `data-state` stays `ready`.
- The 30 ms buffers are key or tick noises and the 0.7 s buffer is a swell for the dissolve. Basis: lengths and timing only.
- The entrance blur takes one to two seconds. Basis: two captures, 2.3 s and 6.0 s.
- The pixel-block band is a deliberate dither effect. Basis: the `data-dither-block` attribute and `dither-settle` animation name; mechanism not examined.
- The terminal and the page text share a column on purpose, so the page appears where the terminal was.

## 3. Where our frozen build differs

| Aspect | Reference | Our 4187 baseline |
|---|---|---|
| Edge | No stroke, no shadow; the outline ripples | 1px white border, box shadow, inset highlight; a rigid rounded rectangle that tilts as one piece |
| Interior | One flowing field, wide tonal range, one iridescent band | Blurred conic gradient rotating at constant speed, plus an arc ring and ASCII |
| Reaction to Run | Strong flare during output | None |
| Output | Nine lines, one per beat | Three lines typed character by character at 75 per second |
| Sound | Key press, one tick per line, chime on "ready", swell on dissolve | Ten ticks at fixed offsets and one chord at the click; opt-in checkbox |
| Exit | Blur and shrink into the background over about 1.15 s | Zoom up to fill the screen with a cross-fade |
| Page text | Parallel staggered blocks, no caret, soft dithered edge, about 1.7 s | One caret typing three paragraphs in sequence, about 2.1 s |
| Return to readable | About 4.9 s | About 3.15 s |

The "still just a box" reaction follows from the first, second and sixth rows: a visible stroke, a rigid outline, and an exit that enlarges the rectangle.

## 4. Acceptance criteria for root

Each line is something I can check in a capture or a log.

### Material

- **M1. No box.** The stage and canvas have no border, outline, box shadow or inset highlight. The outline comes from the material's own alpha.
- **M2. Edges ripple.** In a still frame, each side deviates from a straight line by 1–3% of its length. Two frames one second apart show different deviations. The four corners are not identical.
- **M3. Interior flows.** Two frames two seconds apart differ in more than rotation. The field spans deep ink to mist or ivory, with exactly one warm amber-to-rose band standing in for the iridescent one.
- **M4. Blends into the surround.** At the outline the material meets the page's dark teal (`#172c30`) with no lighter rim line around the whole shape.
- **M5. Reacts to Run.** Within 300 ms of Return the field is visibly brighter or faster, and stays so until the last line.
- **M6. Resolves on entrance.** The first visible frame is blurred or faint; it sharpens over 0.8–2 s. No pop.
- **M7. Text stays readable.** The prompt, the command and the final line keep at least 4.5:1 contrast against what is behind them at rest. No backing plate behind the terminal text.
- **M8. Controls are part of it.** The hint and Run sit inside the material and disappear at Return. Skip stays.

### Command and output

- **T1. Command types like a person.** `npm start @Tejass_Kaushik007` types on load with uneven 50–150 ms intervals (about 2 s for 28 characters), not uniform steps.
- **T2. Output arrives by line.** Six to nine lines, each appearing whole, 150–250 ms apart, with one deliberate pause of about 300 ms after the first group.
- **T3. Two aligned columns.** Dim label, bright value.
- **T4. Lines are Tejass's facts.** Every value is already stated on the page. None of the reference's wording.
- **T5. Ends on a ready line, then holds.** 500–700 ms between the last line and the start of the dissolve.

### Sound

- **S1. Key press at Return** (within 30 ms).
- **S2. One tick per output line**, within 50 ms of the line appearing.
- **S3. A short chime on the ready line.** Keep our own chord, but pitch it where laptop speakers reproduce it (fundamentals at or above about 390 Hz).
- **S4. A soft swell of about 0.7 s** as the dissolve starts.
- **S5. Decision needed from the user.** The reference plays sound on Return without asking. Our build needs the checkbox ticked, and `design/TASTE.md` says opt-in. Root should confirm which the user wants; I have not assumed either.

### Dissolve and page text

- **D1. Melt, not zoom.** The stage blurs from 0 to 20–26px on an accelerating curve and scales to 0.8–0.85 over 1.0–1.2 s. Its bounding box never grows.
- **D2. Cover fades over 650–850 ms**, starting 300–400 ms after the dissolve begins.
- **D3. Page already in place.** The greeting is visible under the cover before the cover reaches 50% opacity.
- **D4. No gap.** The first page character is on while the cover is still at least 40% opaque.
- **D5. Parallel, staggered blocks.** Paragraphs start in reading order 250–350 ms apart and overlap, at 110–140 characters per second each.
- **D6. No caret, no reflow.** Untyped characters hold their space. No line changes length while typing.
- **D7. Soft edge.** Each character settles over 180–260 ms from low opacity and slight blur. A dithered or grainy band ahead of the text is welcome if it is original.
- **D8. Links and icons arrive with their words.**
- **D9. Timing.** The intro text is complete 1.2–1.8 s after its first character, and no later than 5.0 s after Return.

### Guardrails

- **G1. Originality.** Own copy, own command, coastal palette, own shader settings. The shader library's licence is recorded by the source researcher before use.
- **G2. Real text stays real.** The actual paragraphs remain in the DOM for assistive technology and no-JS; animated characters are `aria-hidden`.
- **G3. Fallbacks.** No WebGL, reduced motion or no JavaScript gives the current behaviour (static panel or straight to the page). Nothing is hidden if the shader fails.
- **G4. Exits kept.** Skip is visible from the first frame, Escape works, the intro shows once per session, deep links bypass it.
- **G5. Cost.** One canvas at no more than 2× density. It stops when the tab is hidden and after the intro is removed.
- **G6. Phones.** The stage scales to the viewport at 320 and 390 with no scrolling, and the hint reads "Tap to run" on touch.

## 5. How I will check the final build

Same method as above, on `http://127.0.0.1:4187/?intro=replay`: phase and blur/size log, Web Audio start log against line times, typed-character counts per paragraph, edge frames one second apart, and captures at 1440 and 320. I will report each criterion as met, partly met or not met, with the measured number.

## 6. Review of the fluid build (frozen 4187)

- Same session (`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`), model Claude Fable 5.2 (`claude-fable-5-2`). Read-only; no rebuild, no production edits.
- Target: `http://127.0.0.1:4187/?intro=replay`, 2026-12-04, Playwright Chromium, 1440×900 and 390×844. I used 390 as asked, not the 320 named in section 5.
- Evidence: `design/v-next/implementation-qa/coastal/review/fluid/` (`enter-*`, `idle-a`, `idle-b`, `run-<ms>`, `m390-*`), plus the same in-page logs as section 1. Times are milliseconds after Return.
- Limits: I cannot hear the audio. Edge and flow judgments are visual, from frames. QA owns lifecycle, fallback and contrast, so M7 and G2–G4 are not scored here.

### Verdict

It no longer reads as a box. The material is a real liquid surface with rippling edges and no stroke, the command and the seven output lines land on the beat, and the paragraph reveal is close to the reference and looks original. Two things still break the end-to-end feel. The real intro text shows complete through the fading cover, disappears, and is then typed in. And pressing Return makes the material darker and quieter, where the reference flares.

Similarity scores (1–5): material 4, command and output 5, sound timing 4 (not heard), dissolve 3, page text 3, overall 3. Fixing the first two items below would make the overall a 4.

### Against the criteria

| # | Result | Measured |
|---|---|---|
| M1 No box | Met | Border 0, radius 0, no shadow, transparent. The canvas (656×627) extends 28px past the 600×571 text area. |
| M2 Edges ripple | Met | Sides bow and differ between `idle-a.jpg` and `idle-b.jpg`, one second apart. Corners differ. |
| M3 Interior flows | Met, but busy | The whole composition changes within one second at rest. The reference is calmer at rest. One warm fringe is present. |
| M4 Blends into surround | Partly | No rim line. The body reads as neutral graphite on a teal page, with bright white lips along the left and bottom edges. |
| M5 Reacts to Run | Not met | The field gets darker and calmer during output (`run-00229.jpg`, `run-00604.jpg`, `run-01374.jpg`). The idle state is the livelier one. |
| M6 Resolves on entrance | Met | Opacity 0 and 16px blur to sharp in about 0.9 s. |
| M8 Controls in the material | Met | Hint and Run sit inside and hide on Run; Skip stays. The bar is a fairly opaque dark plate, heavier than the reference's frosted one. |
| T1 Command cadence | Met | 28 characters in 2.28 s, intervals 40–120 ms, starting about 0.8 s after DOM ready. |
| T2 Output by line | Met | Seven entries at 12, 246, 486, 687, 926, 1126 and 1366. The blank second entry provides the pause. |
| T3 Two columns | Met | `now / built / before / study / ready` with aligned values. |
| T4 Own facts | Met | All four values are stated on the page. |
| T5 Hold | Met | 560 ms between the last line and the dissolve. |
| S1 Key press | Met | Starts at 6–7 ms. |
| S2 Tick per line | Met | Seven noise starts, each within 40 ms of its line. One accompanies the blank line. |
| S3 Chime on ready | Met in timing | Three tones start at 1328 with the ready line. The source sets 660, 990 and 1320 Hz, which are the three pitches I logged from the reference; G1 asked for our own. |
| S4 Swell | Met | A noise start at 1928, with the dissolve. |
| S5 Default on or opt-in | Still open | The checkbox is unticked by default. |
| D1 Melt, not zoom | Partly | Blur 0 → 24px, size 600 → 492 (0.82), 1150 ms, never grows. The curve decelerates (15px by 160 ms, 20px by 280 ms); the reference accelerates. |
| D2 Cover fade | Partly | About 500 ms (roughly 2100 → 2600), starting about 170 ms into the dissolve. Target was 650–850 ms starting at 300–400. |
| D3 Page in place | Not met | The greeting and all three paragraphs are fully visible through the cover at 2154 and 2305, then hidden at about 2450 and revealed again (`run-02154.jpg`, `run-02305.jpg`, `run-02688.jpg`; same at 390 in `m390-leave.jpg`). |
| D4 No gap | Not met | The first animated character appears at about 2450–2570, when the cover is at 4–10%. |
| D5 Parallel blocks | Met | Three paragraphs reveal at once with staggered starts (`run-03342.jpg`). |
| D6 No caret, no reflow | Met | Text sits exactly where it ends up. |
| D7 Soft edge | Met | A band of small ivory blocks, then a settle. It looks original. |
| D8 Links with their words | Met | Chips and icons appear as their words complete. |
| D9 Timing | Met | Paragraphs take about 1.6 s; everything is readable about 4.35 s after Return. |
| G5 Cost | Partly observed | Canvas is 970×928 at 1440 (about 1.5×) and 756×965 at 390 (2×). No canvas remains after the intro. |
| G6 Phones | Partly observed | No scrolling at 390 and all seven lines fit. The hint still reads "Press Return to Run"; this emulation has no touch pointer, so a touch-only variant could not be verified. Terminal type is 12px. |

### Top three fixes

1. **Hide the real text before the cover fades.** Hide the greeting and paragraphs and insert the empty animated copies at the moment the dissolve starts, not 520 ms later. Then lengthen the cover fade to 650–850 ms starting about 350 ms in, so the first characters appear under a half-opaque cover. This resolves D2, D3 and D4 together.
2. **Make Run a flare.** On Return the field should get brighter or faster and stay that way until the ready line. Calm the idle state slightly so the change reads.
3. **Reverse the dissolve easing.** Let the terminal hold its form for the first third, then blur and shrink faster, as the reference does.

### Smaller notes

- **Body colour.** Tint the mid-greys toward the page's teal so the material reads as sea glass more than graphite.
- **Chime pitches.** Use a different triad from the reference's 660/990/1320 Hz.
- **Extra tone at the end.** An oscillator starts at about 3088, when the gate is removed and focus moves to the greeting. `sound.ts` has a `focusin` listener, so this is probably the interface focus sound; check that it is wanted there.
- **ASCII rows.** They still show faintly over the liquid. The reference has none; keep them only if the user still wants them.

This ends my review.

## 7. Final recheck of the three findings

- Same session (`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`), model Claude Fable 5.2 (`claude-fable-5-2`). Read-only; no rebuild.
- Target: `http://127.0.0.1:4187/?intro=replay`. The served page and `docs/index.html` both hash to `251d23a854d65c6a5ed71ac6be991265795a4869bb6c64fe42dae580ea8866ea`, the value root gave.
- Scope: only the three fixes, at 1440×900 and 390×844. Evidence is in `design/v-next/implementation-qa/coastal/review/fluid2/`. Times are milliseconds after Return.
- Not rechecked: everything else in section 6, the audio, contrast and fallbacks. Opt-in sound, the ASCII rows, the Run wording and the chime pitches stand as root's deliberate choices.

### Results

| Finding | Result | Measured (1440 / 390) |
|---|---|---|
| 1. Real text showed through the cover (D2, D3, D4) | Fixed | The originals are hidden and the empty copies are in place in the same sample that the dissolve starts (1951 / 1951). The cover stays at 1.00 until about 2290, then falls in a straight line to 0 by about 3100: a 345 ms hold and about 805 ms fade. The first animated character appears at 2491 / 2461 with the cover at 0.75 / 0.78. The first settled character appears at about 2640 with the cover at 0.56. No complete text is visible under the cover (`v1440-t2150.jpg`, `v1440-t2640.jpg`, `v390-t2640.jpg`). |
| 2. Run made the material darker (M5) | Fixed | A large white bloom with a warm core fills the lower third during output (`v1440-run.jpg`). Mean brightness of a text-free sample area: idle 16–33 / 15–47; at about 330 and 700 ms after Return 53 and 56 / 60 and 55. By 1.4 s the sample is back in the idle range (21 / 19), though the frame at 2150 still shows a large bright area, so part of that drop is the shape moving out of the sample window. |
| 3. Dissolve easing decelerated (D1) | Fixed | Blur after the dissolve starts: 0.3px at 240 ms, 1.4px at 420 ms, 4.8px at 630 ms, 9.8px at 810 ms, 18px at 990 ms, about 24px at the end. Width 600 → 594 at 420 ms → 556 at 810 ms → about 492 (0.82). At 390: 350 → 294 (0.84). The terminal holds its form for the first third, then melts. |

### Criteria status after the fixes

- **D1, D2, D4, M5:** met.
- **D3:** met, with one qualifier. The greeting begins as pixel blocks at 75% cover and has 3 of 14 characters settled at 53%; it is complete at about 30%.
- **Timing:** the intro is fully readable about 4.4 s after Return, against about 4.9 s on the reference.

### One small thing left

During the cover fade the blurred terminal lines are still faintly readable over the page for about 300 ms (`v1440-t2640.jpg`). On the reference the terminal text had gone by that point. Fading `.entry-copy` out over the first 400 ms of the dissolve would match it. This is polish, not a defect.

### Final scores (1–5)

Material 4, command and output 5, sound timing 4 (not heard), dissolve 4, page text 5, overall 4.

The opening now holds together from Return to the last paragraph: the terminal prints on the beat, the surface flares, the window melts into the page, and the page text assembles under the fading cover with no repeat and no cut. What keeps the material at 4 is unchanged from section 6: the body reads as graphite more than sea glass.

This ends my review.
