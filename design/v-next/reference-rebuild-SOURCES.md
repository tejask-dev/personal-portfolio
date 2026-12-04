# Portfolio reference and source record — 2026-12-04

The current owner request replaces the earlier oversized white editorial direction with a restrained, scenic personal site. This record separates visual research, inspected reusable source, and assets actually copied. No external project was installed or executed. Seven permissively licensed repositories and the exact Tejas reference were shallow-cloned with blob filtering under `/tmp/portfolio-reference-20261204/`.

## Tejas Thind: exact source and REA inspection

- Live site: <https://www.tejasthind.com/>. Its own HTML links to <https://github.com/Tejas-Thind>.
- Exact public repository: <https://github.com/Tejas-Thind/tejas-thind-portfolio>, whose repository homepage points to the same domain.
- Inspected commit: `db707cf85d48592afac688be9811b568f11969d4`; local checkout `/tmp/portfolio-reference-20261204/Tejas-Thind--tejas-thind-portfolio`.
- Source inspected: `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `components/scene-backdrop.tsx`, `components/ink-mountains.tsx`, `components/page-transition.tsx`, `package.json`, and `README.md`.
- No license file or reuse grant was found in that checkout. The README only describes the personal website. Public availability alone is not a permissive code or asset license; the custom mountain scene and personal content are reference-only for this rebuild.
- Source facts: Instrument Sans body, Newsreader italic greeting, roughly 62rem outer content width, compact upper navigation, generative canvas landscape. The canvas pre-renders scenery and blits the layers, and the scene persists in the application layout between route changes. These are observations, not copied implementation.
- Design takeaway: modest greeting and short biography over an atmospheric landscape; plainly visible experience navigation; generous quiet space. Tejass's copy and new coast illustration remain original to his portfolio.

REA was explicitly requested and completed against a fresh headless Chrome profile owned by this research task, not the user's browser session. Endpoint `http://127.0.0.1:9337`, exact origin `https://www.tejasthind.com`, page target `78B39A21380D2F89D3BE4B8E471CE0D4`.

| REA operation | Evidence | Result and limits |
| --- | --- | --- |
| `list_browser_targets` | `ev_5a5b4f382d83723db586ac95fae45fa0747fa2ea863e88a7c3992cdaf1cff5e3` | One matching public page. |
| `inspect_web_page` | `ev_ebb6c40c452f552901da767b2e58322e9ecd07c7f903fe3f3904caea79a6228b` | 649 DOM nodes, 21 script metadata entries, 18 resources; 500ms passive observation. No script bodies, storage values, or pre-attach network history captured. Origin/policy-filtered; no truncated sections. |
| `capture_web_screenshot` | `ev_33d7486c44b4b746ddcf238cbb60a5aaac2471e038583076fac2786d40183b7f` | Observed 1440 × 913 viewport. PNG SHA-256 `85771cb6d7b67699782ccff4dc0c9977152898582394e942873504f578fce5e2`, 1,746,609 bytes. Current deployed screenshot, not proof that the public repository commit is deployed. |

Compact inspection metadata was saved to `/tmp/portfolio-reference-20261204/rea-inspection-summary.json`. The screenshot remains in REA's returned evidence. The isolated browser was closed after inspection.

## Seven cloned reusable projects

Commit hashes identify the actual local source inspected; licenses were read from those checkouts. Root license notices must accompany copied code. Personal biography, photographs, trademarks, and linked external media are not treated as interchangeable template content.

| Repository | Pinned commit | License read | Useful inspected source / decision |
| --- | --- | --- | --- |
| [Lucide](https://github.com/lucide-icons/lucide) | `2f44fd7ca3943a86f73de4416ab316c8261eb232` | `LICENSE`: ISC; listed Feather-derived icons additionally carry MIT notice | `icons/arrow-up-right.svg`, `arrow-down.svg`, `arrow-up.svg`, `mail.svg`. Four tiny SVGs copied; full combined license retained. |
| [Motion](https://github.com/motiondivision/motion) | `00dc9a024f3793fdd8f1d7b377cf61d0fd274db4` | `LICENSE.md`: MIT, Motion B.V. | `packages/motion-utils/src/easing/ease.ts`, `circ.ts`. Standard ease-out maps to cubic-bezier(0,0,0.58,1); CSS can supply this directly. No new animation library or source copied. |
| [Magic UI portfolio / Dillion Verma](https://github.com/magicuidesign/portfolio) | `5ef12e4c8bd0de3e22e89c2181ee77a35925ec8b` | `LICENSE`: MIT, Dillion Verma | `src/components/magicui/blur-fade.tsx` and `src/components/project-card.tsx`. Useful compact entrance envelope and explicit external-link labels; React card stack and videos omitted. |
| [Bartosz Jarocki CV](https://github.com/BartoszJarocki/cv) | `8faa527766b0504f4a016bc283dbd960b0707314` | `LICENSE`: MIT, Bartosz Jarocki | `src/components/ui/section.tsx`, `date-range.tsx`, `src/app/page.tsx`. Compact typographic sections and calm dates suit experience pages. No source copied. |
| [Brittany Chiang v4](https://github.com/bchiang7/v4) | `539cef0bf60cad438499a69d76dba2c27cc16c9a` | `LICENSE`: MIT, Brittany Chiang; README also requests visible credit for forks | `src/hooks/usePrefersReducedMotion.js`. Examined preference initialization and listener cleanup. Hook credits Josh Comeau and uses legacy addListener; no wholesale copy. |
| [Magic UI](https://github.com/magicuidesign/magicui) | `2ef6969696aa8ddea19dbaf9a77536285e318694` | `LICENSE.md`: MIT, Magic UI | `apps/www/registry/magicui/particles.tsx`. Small motion ideas, canvas sizing and RAF cleanup inspected; full particle system unnecessary for the new coast and has no reduced-motion guard in this component. No source copied. |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | `f171c8ffcd10316e1133fc176d5c67cbe862c03c` | `LICENSE.md`: MIT, shadcn | `apps/v4/registry/new-york-v4/ui/button.tsx`. Focus-visible states and compact icon sizing examined; full React/Radix variant machinery is unnecessary in the static reading shell. No source copied. |

Local checkout directories use `owner--repository`; the complete clone/license record is `/tmp/portfolio-reference-20261204/clone-evidence.json`. Nothing from their install scripts, build scripts, or dependencies was run.

## Actual extracted assets and checks

### Lucide icons

`client/src/vn/icons.ts` contains the exact child geometry from the four Lucide SVGs above. The wrapper is a local static-string helper, with 20px dimensions, inherited stroke color, `aria-hidden="true"`, `focusable="false"`, and escaped optional CSS classes. Meaningful labels belong on the enclosing link or adjacent text. There is no runtime icon dependency.

The complete upstream `LICENSE` is copied byte-for-byte to `client/public/licenses/lucide.txt`, including both the Lucide ISC and Feather MIT text. Source pin: [Lucide icon directory](https://github.com/lucide-icons/lucide/tree/2f44fd7ca3943a86f73de4416ab316c8261eb232/icons).

A Node assert-based local check compared all four output child paths with the cloned upstream SVGs, verified dimensions/decorative attributes, exercised quote/angle/ampersand class escaping, and compared the complete license bytes. All passed. Parent integration and browser presentation are separate checks.

### Instrument Serif italic

Instrument Serif is a deliberate font choice for the new portfolio, not a claim that Tejas's site uses it.

- Destination: `client/public/fonts/InstrumentSerif-Italic.woff2`.
- Official source: [Google Fonts Latin italic WOFF2](https://fonts.gstatic.com/s/instrumentserif/v5/jizHRFtNs2ka5fXjeivQ4LroWlx-6zAjjH7M.woff2), discovered through [Google Fonts CSS](https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&display=swap).
- Font: italic 400, Latin subset, 22,128 bytes. SHA-256 `5a51946dfffa82972bc98745359c46761515641fda557c25116459a9f83da4a7`.
- Complete license: `client/public/fonts/InstrumentSerif-OFL.txt`, SIL Open Font License 1.1, copyright 2022 The Instrument Serif Project Authors. Retrieved from [Google Fonts OFL](https://github.com/google/fonts/blob/a313704ad294d2cf73bba5b12a3ce91464d1e520/ofl/instrumentserif/OFL.txt). Latest directory commit observed: `a313704ad294d2cf73bba5b12a3ce91464d1e520`.
- License bytes: 4,405; SHA-256 `129ed7618959716959f2941fdd5b49e0ad6e6c1d78726761786a00253d865521`.
- Local checks: WOFF2 header and OFL marker verified. Used official already-compressed WOFF2; fontTools was absent, so no conversion or extra dependency was needed. Use a Georgia serif fallback and `font-display: swap`. This Latin subset is sufficient for current English copy; add a licensed wider subset if future text requires it.

### Strongest optional motion reference

Magic UI portfolio's MIT `blur-fade.tsx` defaults to a 400ms ease-out entry, 6px upward offset and 6px blur, running once when visible. The useful small piece is the entrance envelope. For this static shell, a CSS-only opacity/short translate transition with a reduced-motion override reaches the same practical goal without its React/Motion wrapper. This is a recommendation, not a claim of copied or integrated code. Keep substantive copy visible without JavaScript; do not loop the greeting scramble.

## Additional candidates evaluated, not copied

- [Paco's archived 2020 site](https://github.com/pacocoursey/paco): README expressly permits cloning and use as a template, but no conventional license file was reported. Good typography reference; not counted among the seven verified permissive-license clones.
- [Lee Robinson's next-mdx-blog](https://github.com/leerob/next-mdx-blog): public starter; no license reported by GitHub and no license grant in the current README inspected. Not selected for extraction.
- [Onur's site](https://github.com/suyalcinkaya/onur.dev): README license section says inspiration is welcome and asks against direct copying. Reference-only.
- [Nim](https://github.com/ibelick/nim): README calls it free/open-source, but GitHub reports no license and the inspected README provides no license text. Not selected for extraction when explicit MIT alternatives are available.

No source investigation establishes deployment parity, accessibility of all reference interactions, or permission for unrelated personal assets. No production deployment was performed by this research worker.
