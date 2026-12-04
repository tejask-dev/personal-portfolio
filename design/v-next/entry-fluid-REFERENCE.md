# Jose Cruz Lopez entrance — implementation reference

Inspected 4 December 2026. Read-only source research; no remote JavaScript executed and no production files changed. Root owns the original implementation and browser review.

## Result and reuse rights

The liquid surface is **Paper Shaders Liquid Metal**, mounted with the vanilla `ShaderMount` WebGL2 renderer. It is a moving stripe/reflection shader over a preprocessed rounded-square mask, with a small custom UV-flow modification. It is not a simulated liquid solver or a video. Typing and sound are custom state/timer and Web Audio code.

**Use `@paper-design/shaders@0.0.84`**. The npm registry and upstream package manifest both report version `0.0.84`, Apache-2.0, zero dependencies. Upstream inspected commit: `0b37965274993bdc37217cdb70bbbed6360a3b40`. [Official source](https://github.com/paper-design/shaders/tree/0b37965274993bdc37217cdb70bbbed6360a3b40), [license](https://github.com/paper-design/shaders/blob/0b37965274993bdc37217cdb70bbbed6360a3b40/LICENSE), [notice](https://github.com/paper-design/shaders/blob/0b37965274993bdc37217cdb70bbbed6360a3b40/NOTICE), [npm metadata](https://registry.npmjs.org/@paper-design/shaders/0.0.84). Preserve LICENSE/NOTICE with the distributed dependency; visible attribution is not required for an end-product website by the upstream README. The changelog says Apache-2.0 began at 0.0.77; older forks may still show PolyForm Shield.

No exact public repository for josecruzlopez.com was found. The current [GitHub account is `cjxsez`](https://github.com/cjxsez); the older `Jose-Gael-Cruz-Lopez` account result is stale. Its complete public-repository API page returned 27 repos with none identifying this personal site. Repository search for `josecruzlopez.com in:readme` returned zero; `user:cjxsez portfolio` returned an unrelated course repo. This does not establish that no public repo exists. No license for the site's own wrapper, CSS, sound code or custom UV modification was established. Recreate behavior with original code and licensed Paper upstream rather than copying the site's bundle.

## Exact inspected assets

- [Application bundle](https://josecruzlopez.com/_next/static/chunks/app/page-1d0d9d27cb8fb3cc.js): 23,278 bytes. Webpack module 9513 contains the entry/mount/controller; 7579 contains sound synthesis.
- [Shader bundle](https://josecruzlopez.com/_next/static/chunks/573-3ff659bce9f8e190.js): 34,608 bytes. Paper renderer diagnostics, liquid-metal uniforms and image processor are identifiable.
- [Stylesheet](https://josecruzlopez.com/_next/static/css/ae9ef984ab33d597.css): 16,398 bytes. `.intro`, `.intro__metal`, `.intro__stage`, `.intro__text` and phase selectors govern the entrance.
- Local read-only copies and upstream source/license: `/tmp/jose-entry-20261204/`.
- Root separately reported REA observation `ev_fb3b0ac3b61975e7940e245243efe507fde7fd69f5967f2f2f6fee35b1359808`, including `data-paper-shader` wrappers. The mechanism above was independently checked in the actual public bundles; no playback claim follows from source inspection alone.

## Paper setup useful to the implementation

Imports from the pinned vanilla package:

```ts
import {
  ShaderMount, liquidMetalFragmentShader, LiquidMetalShapes,
  toProcessedLiquidMetal, getShaderColorFromString, ShaderFitOptions,
} from '@paper-design/shaders';
```

Create an original black filled shape on a transparent canvas. The reference uses a 1024 × 1024 canvas, rounded square at (40,40), dimensions 944 × 944, radius 92. Feed its PNG data URL into `await toProcessedLiquidMetal(dataURL)`, use the returned `pngBlob` to load a fully decoded `HTMLImageElement`, and revoke its object URL after load. The processor supplies edge-gradient/opacity data expected by Liquid Metal; a raw ordinary image is not interchangeable with its output.

Upstream [Liquid Metal source/API](https://github.com/paper-design/shaders/blob/0b37965274993bdc37217cdb70bbbed6360a3b40/packages/shaders/src/shaders/liquid-metal.ts) and [ShaderMount constructor](https://github.com/paper-design/shaders/blob/0b37965274993bdc37217cdb70bbbed6360a3b40/packages/shaders/src/shader-mount.ts) were inspected. Reference entrance settings:

| Uniform / mount setting | Observed value |
| --- | --- |
| `u_colorBack` | parsed `#ffffff00` (transparent) |
| `u_colorTint` | parsed `#ffffff` |
| `u_image`, `u_isImage`, `u_shape` | loaded processed image, `true`, `LiquidMetalShapes.none` (0) |
| `u_repetition`, `u_softness` | 1.4, 0.85 |
| `u_distortion`, `u_contour` | 0.05, 0.6 |
| `u_shiftRed`, `u_shiftBlue` | 0.35, 0.35 |
| `u_angle`, initial `u_scale` | 70 degrees, 0.9 |
| `u_fit`, `u_rotation` | `ShaderFitOptions.contain`, 0 |
| `u_offsetX`, `u_offsetY` | 0, 0 |
| `u_originX`, `u_originY` | 0.5, 0.5 |
| `u_worldWidth`, `u_worldHeight` | 0, 0 |
| speed, starting frame | 1 (0 for reduced motion), 2400 |
| minimum pixel ratio, max physical pixels | 1, 1,638,400 |

Constructor order: `new ShaderMount(host, fragment, uniforms, contextAttributes, speed, frame, minPixelRatio, maxPixelCount)`. The reference passes undefined context attributes for the main entrance. It calls `.dispose()` on cleanup and `.setUniforms()` after resize. `u_scale` is recomputed as the visible square width divided by `(0.921875 × stage width)`; 0.921875 is 944/1024.

The site's custom shader adds gentle two-dimensional trigonometric UV motion before sampling the image, amplitude `0.0075`. **That extra uniform is not part of stock Paper Liquid Metal.** Root should create an original flow variation if needed; the licensed stock shader already supplies moving reflection bands. Do not assume adding `u_flow` to unmodified upstream has an effect.

The separate metal button reuses one hidden shader (280 × 80), samples it into visible 2D ring canvases at 30fps, and adds a 7px blurred halo. Its source shader settings are repetition 1.7, softness 0.1, distortion 0.1, contour 0.5, red/blue shift 0.35, angle 80, scale 1. This is optional complexity; the entrance surface is the primary reference.

## Interaction and timing

Observed state progression is `typing → ready → running → leaving → done`.

| Phase | Timing / behavior |
| --- | --- |
| Liquid appearance | Opacity 0→1, scale 0.94→1, blur 16px→0, over **1400ms**, cubic-bezier(0.16,1,0.3,1). Fallback uses a static metal gradient when WebGL fails. |
| Terminal appearance | 900ms entrance, delayed 500ms. |
| Command typing | Begins after **1000ms**; one character every **45–115ms** (uniform random interval). White block caret, 1050ms step-end blink. |
| Ready hint | Appears 150ms after ready, duration 1100ms, same ease-out curve. Button starts a subtle 1300ms alternating pulse after 1350ms. |
| Return / tap | Completes any unfinished command immediately, moves to running and plays the thud. Keyboard auto-repeat ignored; Enter targeted at an existing button is left to that button. Terminal background tap also runs. |
| Output line sequence | For zero-based line index i: `120*i` ms for i<4; otherwise `600 + (i-4)*220` ms. Lines appear whole; they are not typed character by character. Nonblank lines tick; final line chimes. |
| End of output | Wait **600ms after the final line**, then enter leaving. |
| Leave | Stage scales to **0.82** and blurs to **24px** over **1100ms**; overlay fades over **900ms after a 200ms delay**. Cubic-bezier(0.32,0,0.67,0). Text fades/moves −6px/blurs6px over280ms. |
| Removal | Controller removes intro **1150ms after leaving starts**. Underlying content begins staggered arrival at350/450/520/590/660ms. |
| Escape | Goes straight to leaving from current phase. |

The reference command is `npx start @cjxsez` and its output is a package-install/calendar fiction. Use Tejass's own content and avoid inventing system activity. The reference disables background interaction with `inert` during intro and bypasses intro on hash deep links. It does not establish the current project's desired session-once behavior; root should preserve that project requirement, visible skip and complete no-JS reading.

## Main paragraphs after Return: dither reveal

Application module **5061** implements a custom `DitherText` effect. This is separate from command typing: the complete body copy is already laid out, and characters resolve from pixel noise. Words are whitespace-preserving wrappers with `white-space:nowrap`; each character has a visual span. A separate screen-reader-only copy exposes complete text while the animated duplicate is `aria-hidden`.

- Begins **520ms into the entrance's leaving phase** (or immediately if the page is already done). It waits for generated pattern images to decode before animating.
- Each paragraph/block receives **240ms × block index** start offset. Blocks **overlap**, rather than waiting until the prior paragraph finishes.
- Within each block, character delay is **min(8ms, 1400ms / character count)** times character index, plus random **0–40ms** jitter. Hence a long block's start-to-last-character budget is capped around1400ms, before its final resolution tail.
- A character initially shows a tiny crisp pixel pattern in its text color for **170ms**. The effect randomly changes that pattern every **55ms**, then exposes the real glyph with a **220ms** settle animation, cubic-bezier(0,0,0.2,1), from opacity0.25 and blur1.5px to normal. There are **14 generated patterns per text color**, each a random nonempty **2 × 3** arrangement of square pixels encoded as small SVG data URLs.
- **The SVG is a rectangular CSS background, not a mask clipped to the glyph.** Pending characters have opacity0. In the mix phase opacity becomes1 but the glyph color is transparent, exposing the pixel-pattern background. Ordinary-character background is positioned `0 calc(100% - 0.24em)`, size `100% 0.7em`, no-repeat. Wordmark elements use `0 0 / 0.5em 100% repeat-x`. On resolution, the inline background and mix class are removed, and the visible class triggers the settle animation. Full layout dimensions stay in place throughout.
- Once every character resolves, the container's dither attribute is removed. Reduced motion removes it immediately. Cleanup cancels animation frames, timeouts and the stage observer.

The main `.about` paragraphs use **Teodor Regular 400**, size `clamp(14px, min(2.3svh,4.1vw),18px)`, line height **1.35**, letter spacing **−0.01em**, centered text in a **31em** maximum column. Local Teodor WOFF/WOFF2 files are declared, but no font license was established, so use the portfolio's already licensed font. The terminal uses **Geist Mono / system monospace**. The main dither module does not call the sound provider; it is silent in the inspected source. These observations describe mechanics and dimensions; the site's prose and custom dither implementation are not licensed reuse sources.

## Sound mechanics (no downloaded samples)

The bundle creates an AudioContext only after the first pointerdown or keydown; resumed when suspended. Therefore the initial automatic command typing can be silent until the visitor interacts. Four synthesized effects:

| Trigger | Observed synthesis |
| --- | --- |
| Character / nonblank output line | **30ms** white-noise buffer through bandpass filter; center frequency randomized **2800–4400Hz**, Q1.4, peak gain0.12, attack up to6ms, exponential decay. |
| Return / run | Sine sweeps **190→70Hz in160ms**; gain reaches0.16 at8ms then decays by220ms; oscillator stops240ms. Accompanied by40ms filtered-noise click,1800Hz,Q0.9,gain0.1. |
| Final output line | Three sine notes **660,990,1320Hz**, starting70ms apart; gain0.06, attack10ms, decay900ms, stop950ms per note. |
| Leaving | **700ms** bandpass-noise sweep **300→3200Hz**, Q0.8, gain0.08, exponential envelope. |

These are source-observed parameters, not loudness measurements. Implement an original low-volume coastal sound palette using native Web Audio and the project's explicit opt-in sound control. No audio library or licensed sample asset is necessary. Retain mute, reduced-motion and skip behavior; don't copy the unlicensed sound-provider code.

## Limits

Exact site repository/license not located. Site code was read, not copied into production. Browser playback, visual match, GPU behavior, accessibility and actual sound volume remain root's integration checks. Official dependency license and npm version were checked live; the site's deployed Paper package version cannot be proven from the minified bundle alone.

## Final bounded GitHub lookup

User requested another exact source lookup after the initial research. Completed on 4 December 2026 using the GitHub connector's public API reads and code search:

- Exact account: **https://github.com/cjxsez**. Its [public profile README](https://github.com/cjxsez/Jose-Gael-Cruz-Lopez/blob/main/README.md) contains the same Jose identity and legacy GitHub username. Its project links lead to Underclassmen Opportunities, BadgeUp, Hack HQ and From Campus to Career; none identify josecruzlopez.com as their app. The older username's direct user API lookup returns404.
- Inspected metadata and **all 27 public default-branch recursive trees**, **5,065 tree entries**, **no truncated trees**. Checked for site/domain/config, Next app pages, entry/liquid/dither/sound component paths and repository READMEs. This is tree and targeted-source coverage, not a full read of every file or historical branch.
- Global GitHub code search for **`"josecruzlopez.com"`**, **`"josecruzlopez"`**, and **`"npx start @cjxsez"`** each returned **0 results**, `incomplete_results:false`.
- Account-scoped code searches **`"intro__metal" user:cjxsez`** and **`"DitherText" user:cjxsez`** each returned **0 results**, `incomplete_results:false`.
- Global **`"jose@cruz"`** search returned7 results in unrelated sample/contact data and other applications; no result connected to the inspected Next.js site. Exact-domain and terminal-string web searches also did not identify another owner account.
- Targeted README and tree checks ruled out plausible opaque names: `this-town` is a transit social game, `hear_me_out` has a multi-app architecture rather than this small Next portfolio, `3d_procedural_tree` is a Figma-derived tree demo, and `symbolic_logic` is a logic learning app. `donatechocolatechipcookie` is a separate community invitation site; it references `Jose-Gael-Cruz-Lopez/J` for prior fonts. Both `cjxsez/J` and `Jose-Gael-Cruz-Lopez/J` public repository API reads return404. A404 does **not** distinguish private, renamed or nonexistent, and that reference does not establish J as the personal-site repo.

Tree inventory:

```text
3d_procedural_tree; afterword-scrabblebot; AI-Studio-Challenge-Project-BTTAI;
BadgeUp; BTTAI_ECORNELL_PORTFOLIO; canopy;
CapitalOneTechSummit-2nd-Place-Winner; donatechocolatechipcookie; genco-chatbot;
Gilles-Castel-s-Lecture-Notes-Math-Science; git-reflex; github-readme-stats;
hear_me_out; Human-Tracking-Robotic-Walking-Table; Jose-Gael-Cruz-Lopez; Nemo;
PlateGallery-Bounty-Hunt; Rice-Designathon; sapling;
Smart-Hygiene-Dispenser-Enclosure-CAD; Split-World; symbolic_logic; tesseract;
this-town; underclassmen-opportunities; WiDs; world_cup
```

**Outcome: Jose's GitHub was found and checked; the exact personal-site repository and its reuse license were not found.** Its publicly served JavaScript and CSS were successfully inspected and remain temporary research artifacts above. The verified reusable implementation source is the separately licensed Paper Shaders dependency. Do not describe the personal site as open source or assert that its repository is private without further evidence.
