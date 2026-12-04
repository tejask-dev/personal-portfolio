# Coastal entry (sea-glass lens): independent review

> Superseded. The user rejected the round lens and asked for a terminal. The current review is the "Addendum: terminal entry" section at the end. The lens notes below are kept only as a record.

- Reviewer: Claude Code, native session `1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`. Model for this review: Claude Fable 5.2 (`claude-fable-5-2`), switched by the user before this pass. Earlier reviews in this session ran on Opus 5.5. Read-only; no source edits.
- Target: production build `http://127.0.0.1:4187/?intro=replay`, 2026-12-04, about 22:36–22:45 UTC. Source read: `client/src/vn/entry.ts`, `client/src/vn/entry.css`.
- Method: Playwright Chromium at 1440×900, 390×844 and 320×700. Real-time frame capture of Enter → reveal → typing (22 frames, 28–3269 ms after the click), box and style measurements, Tab/Escape checks, session-once reload.
- Evidence: `design/v-next/implementation-qa/coastal/review/entry-*.png` and `entry-frames/d-<ms>.jpg` (git-ignored).
- Limits: Chromium only, local build with no network delay. The chime was not auditioned (I cannot hear it). Reduced motion and short landscape were not captured in this pass; the QA agent owns functional tests. Scores are design judgments.

## Verdict

The idle state is good and is his own: a round lens, dark teal surround, an amber arc, the name in Instrument Serif italic. The reveal is the weak part. It does not open onto the page; it fades to a flat colour and then the page cuts in with a focus box around the greeting.

## Scores (1–5)

| Category | Score | Evidence |
|---|---|---|
| Type | 4 | Name at 76/56/46px italic serif, leading 0.92, fully inside the circle at all three widths. Three small lines say similar things (eyebrow, caption, footnote). |
| Rhythm | 3 | Lens growth to ~530 ms is smooth. From ~766 ms the frame is flat `#172c30`; at 864 ms the page appears complete in one frame. |
| Density | 4 | One object, two controls. No scrolling at 390×844 or 320×700 (`scrollHeight` equals `clientHeight`). |
| Restraint | 3 | The native white checkbox is the brightest thing after the name. The ivory slab button with a hard shadow belongs to a different site. |
| Alignment | 4 | Centred composition holds. `tk.` sits at x32 in the gate and x340 on the page, so it jumps on reveal. |
| Focus | 4 | The lens is clearly the one memorable thing. It has no visual link to the coast behind it. |

## Top issues, in priority order

1. **The reveal fades to a flat colour, then hard-cuts.**
   - Cause: `.entry-gate::backdrop` is opaque `#172c30` and is not part of the gate's opacity animation. The gate fades into its own backdrop, not into the page. The page only appears when the dialog is removed at 850 ms.
   - Evidence: `d-00766.jpg` and `d-00815.jpg` are flat teal; `d-00864.jpg` shows the whole page.
   - Fix: fade the backdrop with the gate: `.entry-gate.is-leaving::backdrop { animation: entry-exit 850ms cubic-bezier(.65,0,.25,1) forwards; }`. The coast and the page then cross-fade in under the growing lens for the last ~340 ms.
   - Related: the lens turns into a rounded square mid-flight (`d-00319.jpg`) because `entry-open` animates `border-radius: 0`. Keep it round and set the scale from the viewport: `Math.hypot(innerWidth, innerHeight) / lensWidth × 1.05`. By arithmetic, the fixed `scale(3)` gives 1680px, which does not cover viewports wider than 1680px. I did not capture that.

2. **Two focus-indicator problems.**
   - After Enter (mouse click) or Escape, focus moves to `h1.identity` and the site's 3px ivory outline draws a ~630×64 box around "Hey, I'm Tejass." It stays through the whole typing sequence (`d-00864.jpg` to `d-03269.jpg`, `entry-1440-after-escape.png`). To a sighted visitor this reads as a bug at the exact moment of arrival. Fix: `.identity:focus { outline: none; }`. It is a `tabindex="-1"` landing target, not a control.
   - The Skip button's focus ring is `#173a40` on `#172c30`, about 1.2:1, so it is effectively invisible (`entry-1440-skip-focus.png`). Line 24 of `entry.css` is left over from the ivory surround. Delete it so Skip uses the amber ring (`#eacb91`) like the other two controls.

3. **The controls are not in the site's component language.**
   - The checkbox is an unstyled bright-white 18px native box. Style it (transparent, 1px `--vn-edge` border, amber check) or reuse the header's sound toggle look.
   - "Sound on" beside an unchecked box is ambiguous, and the header says "Sound off" as a state. Label it "Play sound".
   - "Enter portfolio" is an 8px-radius ivory slab with a `0 3px 0` hard shadow. The site uses 30px pills and outlined circles. Use the pill shape, no hard shadow, and the Lucide arrow instead of the Unicode `↗`.
   - "Skip intro ↗": on this site the up-right arrow means "opens elsewhere". Drop the arrow.

## Smaller notes

- **Typing gaps.** The clone hides the link icons but keeps their space, so mid-typing it reads "Anticipation Labs   , building Elda   : a screenless…" (`d-01539.jpg`). The icons then pop in at the end. Show each icon when its link text completes.
- **Time to readable.** Enter costs about 3.0 s before the intro is fully readable (850 ms reveal plus ~2.1 s typing at 160 characters per second). Skip, Escape and wheel are immediate, and any key or pointer press ends typing.
- **Three taglines.** "A personal portfolio", "Software, hardware, and a little curiosity." and "A few things I've built…" overlap. Drop the eyebrow; the name does not need a label.
- **Amber period.** The period after the name is amber in the gate, but the `tk.` period on the page is ivory. Pick one.
- **Static ASCII.** The tide pattern does not move; only the light arc and the conic gradient do. A slow phase shift would make it read as a tide. At 3× scale during the reveal the characters look coarse (`d-00532.jpg`).
- **Touch.** A swipe does not dismiss the gate on phones; only wheel does. Skip and Enter are both reachable, so this is minor.
- **Likely wrap flicker.** A word typed at a line end sits on the upper line for roughly 30 ms before wrapping. I inferred this from the layout and did not capture it.

## Confirmed working

- **No flash of the page before the gate, locally.** The gate's arrival animation starts at 12 ms and first paint is at 44 ms. A slow network could still paint the page first; the 1500 ms guard limits that, but I could not test it.
- **Modal behaviour.** It is a real modal `<dialog>`, so the page behind is inert. Focus starts on "Enter portfolio". Tab order is Skip → Sound → Enter and cycles.
- **Escape.** Closes at once with no typing, unlocks scrolling and sets the session flag. A reload without `?intro=replay` shows no gate.
- **Scenery.** The coast film is paused under the gate and resumes on reveal.
- **Phones.** Everything fits without scrolling at 390 and 320. Hit areas are Skip 103×44, the sound label 77×44 and Enter 134×47.
- **Content integrity.** The real paragraphs stay in the DOM. The typed copy is `aria-hidden`, has its ids removed and its links taken out of the tab order.

## Addendum: terminal entry (current)

- Same session (`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`), model Claude Fable 5.2 (`claude-fable-5-2`). Read-only.
- Target: dev server `http://127.0.0.1:4186/?intro=replay`, 2026-12-04, with root still editing. Source read: `entry.ts`, `entry.css`, `entry-chime.ts`.
- Method: real-time frames of Enter → boot text → zoom → page typing at 1440×900 (34 frames, `entry-frames/t-<ms>.jpg`), idle and end-of-boot captures at 390×844 and 320×700, one zoom measurement at 1920×1080, Skip during boot.
- Limits: dev build, so no first-paint timing. Chromium only. I cannot hear the chime; the sound notes come from the source. Reduced motion not re-captured.

### Verdict

The terminal at rest is good: a teal glass window with an amber arc, `~ $ open ./portfolio` typed with a block caret, and a clear Enter control. The command and the boot text type cleanly. The problems are all in what happens after "Welcome aboard.": the terminal empties, zooms, fades to a flat colour, and the page cuts in.

Scores for the terminal: Type 4, Rhythm 2, Density 4, Restraint 4, Alignment 4, Focus 4.

### Critical issues, in priority order

1. **The reveal still fades to a flat colour and then hard-cuts.**
   - `.entry-gate::backdrop` is still opaque `#172c30` and is not animated, so the gate fades into its own backdrop.
   - Evidence: `t-02152.jpg` is flat teal. `t-02252.jpg`, 100 ms later, shows the complete page.
   - Fix: `.entry-gate.is-leaving::backdrop { animation: entry-exit 850ms cubic-bezier(.65,0,.25,1) forwards; }`. The page then cross-fades in under the zooming window.

2. **The terminal empties before it zooms, and the zoom does not cover wide screens.**
   - `.entry-copy` fades out in 220 ms at the start of the zoom. By `t-01646.jpg` the window is an empty panel with only the arc and ASCII. The text the visitor just read is gone before the motion begins.
   - Fix: hold the text for the first ~40% of the zoom and fade it over the same window as the gate (delay the opacity transition by ~340 ms).
   - The fixed `scale(3)` makes a 1800px panel. At 1920×1080 the panel measured x89–1831 while the gate was still at 0.73 opacity, so 89px strips of surround stay visible on both sides. Fix: set the scale from the viewport, `Math.max(innerWidth / w, innerHeight / h) × 1.05`.

3. **Enter costs about 4.3 seconds before the intro is readable.**
   - Boot text 1350 ms, zoom 850 ms, then the page intro types for ~2.1 s. Page typing started at ~2250 ms and had reached 192 of 338 characters at 3417 ms.
   - The boot text finishes at ~1160 ms but the zoom waits for a fixed 1350 ms.
   - Fix: start the zoom when the log completes. Then either type the page intro faster (about 2×) or type only the first paragraph and fade in the other two.

4. **Typing artefacts on the first page frame.** In `t-02252.jpg` the cursor sits well to the right of "I'm CO", and an empty rounded chip shows on the second line before any text is typed there. Root is already fixing the cursor gap; the empty chip looks like a link or icon box rendered before its text.

5. **The boot state strands focus and leaves a dead control.**
   - "Enter portfolio" becomes `visibility: hidden`, so focus falls to `body` for the full 2.2 s (measured `BODY.vn` on every boot frame). Keyboard and screen-reader users lose their place.
   - The bar is left holding only the sound checkbox, which no longer does anything, because the chime decision was made at the click (`t-01318.jpg`).
   - Fix: hide the whole `.entry-bottom` while booting and move focus to the dialog (`tabindex="-1"`).

6. **320px during boot is cramped.** The log wraps to four lines and pushes the control bar down 21px to the glass edge (bar bottom 519, glass bottom 521). "Welcome aboard." touches the bar, and "Play sound" wraps to two lines (`terminal-320-boot.png`). At rest the Enter label also wraps (133×58). Hiding the bar during boot fixes most of this; a shorter second log line at ≤359px fixes the rest.

7. **Sound, from the source only.**
   - The only entry sound is one chord at the Enter click. The typed command and the boot text are silent. If the user expects typing sounds like the reference, that is not built.
   - The chord's master gain peaks at 0.012 across 196, 247 and 294 Hz sines. The earlier decision cue used 0.24. At that level and those low pitches it is likely inaudible on laptop and phone speakers. Someone should listen to it.

### Smaller notes

- **Phone type sizes.** The log is 11px and the title, comment, label and Enter are 12px. The site's floor elsewhere is 13px.
- **Dialog name.** The dialog is labelled by `tejass@portfolio ~`, which is what a screen reader announces. Use `aria-label="Portfolio intro"` and leave the title bar decorative.
- **"Press return to enter."** This is only true while focus is on the Enter button. Add a dialog-level Return handler or reword it.
- **Leftover CSS.** The lens rules are still in `entry.css` (`.entry-eyebrow`, `.entry-caption`, the 76/56/46px title sizes, the first short-landscape block). They are overridden, not harmful.

### Confirmed working

- **Command and boot typing.** The command types in 16 steps over 850 ms after a 500 ms pause, with the block caret following. The boot log types 87 characters in ~1.16 s.
- **Skip and Escape.** Skip during boot ends at once (72–76 ms, no page typing, focus on the greeting).
- **Earlier findings fixed.** The greeting no longer shows a focus box. The Skip focus ring is now a visible colour. During this pass root also changed the label to "Play sound", restyled the checkbox and removed the Skip arrow.
- **Phones.** No scrolling at 390 or 320. Skip is 87×44, the sound label 77–82×44, Enter at least 44px tall.

## Final recheck: terminal entry on the frozen production build

- Same session (`1d33b6e7-c7b3-4eeb-be35-09d2b677bacd`), model Claude Fable 5.2 (`claude-fable-5-2`). Read-only; no edits, rebuilds or commits.
- Target: `http://127.0.0.1:4187/?intro=replay`, served CSS `index-BJWrxgAh.css`, 2026-12-04.
- Captures: `final-terminal-1440-idle.png`, `final-terminal-320-idle.png`, `final-terminal-320-boot.png`, `final-terminal-320-cross.png` and `entry-frames/f-<ms>.jpg` (36 frames, 11–3501 ms after Run).
- Timing of captures: the 1440 transition frames were taken a few minutes before 17:58 EST. The 320 captures and a CSS check ran at 17:58–17:59 EST and already had QA's two layout fixes (4px command gap measured; the 650px short-landscape rule is in the served CSS). Those two fixes do not touch the transition.
- Limits: Chromium only. No listening test. Reduced motion, 1280×720 and hit testing on the moving panel were not rechecked; QA owns those.

### Verdict

The opening is now coherent. The terminal types its command, Run prints three lines, the window grows, and the coast page dissolves in underneath with its own text already typing. There is no flat-colour frame and no cut. Scores: Type 4, Rhythm 4, Density 4, Restraint 4, Alignment 4, Focus 4.

### Status of the earlier terminal findings

| # | Finding | Status | Evidence |
|---|---|---|---|
| 1 | Reveal faded to a flat colour, then hard-cut | Resolved | Backdrop is transparent. Gate opacity runs 0.99 → 0.85 → 0.29 → 0.05 → 0 between 1402 and 1800 ms with the page visible beneath (`f-01503.jpg`, `f-01601.jpg`). Nothing changes on screen when the dialog is removed at ~1900 ms. |
| 2 | Terminal emptied before the zoom; zoom did not cover wide screens | Resolved | Text holds at full opacity until ~1300 ms and fades with the zoom (0.52 at 1402 ms, 0.17 at 1503 ms; `f-01302.jpg`). At 1920×1080 the panel covers the viewport from gate opacity 0.71 down and ends at x −136 to 2056. |
| 3 | About 4.3 s before the intro was readable | Improved | About 3.15 s now. The zoom starts when the log completes (~1.0 s) and page typing starts with it. The first paragraph is already complete when the gate clears (~1.8 s). |
| 4 | Detached cursor and an empty chip while typing | Resolved | The cursor sits against the text and each link's icon appears with its link (`f-01601.jpg`, `f-01903.jpg`). |
| 5 | Focus fell to `body`; dead sound control during boot | Resolved | The Run bar is hidden while booting, focus is on the dialog, then on the greeting. The sound checkbox is outside the glass, and by the source unchecking it now stops the sound. |
| 6 | 320px cramped during boot | Resolved | The log is four lines with no wrap and nothing touches (`final-terminal-320-boot.png`). The command fits with 23px to spare and no scrolling. |
| 7 | Sound nearly inaudible; typing silent | Changed, not verified by ear | The source now plays ten 12 ms noise ticks (gain 0.05) across the first 0.94 s after Run, and the chord peaks at 0.025 (was 0.012). Someone still needs to listen. The command that types before the click stays silent, which browsers require before a user gesture. |
| – | Dialog announced as `tejass@portfolio ~` | Resolved | `aria-label="Portfolio introduction"`. |
| – | "Press return to enter" not always true | Resolved | Return is handled on the whole dialog; the hint reads "Press Return to Run". |
| – | Phone type below 13px | Residual, minor | The log went from 11px to 12px. At 320 the title, comment, prompt, log and hint are 12px. |
| – | Leftover lens CSS | Not rechecked | – |

### Residual and new notes (all minor)

- **A second Return skips everything.** Pressing Return again during the boot text ends the intro at once and stops the sound (verified with a second press 250 ms later). A held key would probably do the same through key repeat; I did not test that. Fix: `if (event.repeat) return;` in the dialog's keydown handler, and consider ignoring Return while booting.
- **"Press Return to Run" shows on phones.** There is no Return key there (`final-terminal-320-idle.png`). Hide the hint on touch devices and keep the Run button.
- **Brief text overlap in the dissolve.** For about 200 ms the enlarged terminal text sits over the page text (`f-01503.jpg`, `final-terminal-320-cross.png`). It reads as a dissolve, not an error.
- **Warped glass.** The panel moves continuously (`water-warp`, 8 s). The Run button drifts about 2.5px across and 1.3px down over 1.5 s, and the terminal text slants slightly but stays readable. This is the look the user asked for.

This ends my review.
