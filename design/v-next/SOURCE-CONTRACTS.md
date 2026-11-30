# Current portfolio source contracts for native Claude

Verified source reads, 30 November 2026. Public repository content only. These are observed implementation/content facts, not an endorsement that every historical claim remains current. No production edits, installs, builds, or tests were performed. File-read restrictions were not altered.

Source root: `/Users/tejasskaushik/Developer/portfolio-local/overhaul-20261103`.
HEAD: `25780189b7c69f5f78b00e994b813a59e15d30e8`, clean `codex/elda-first`, matches remote main. During today's audit, live `https://tejasskaushik.com/` HTML exactly matched `docs/index.html`. Older `/Developer/personal-portfolio/main` is stale at `c7241163…` and contains untracked historical design work.

All relative paths below resolve against this source root. This report is sufficient for bounded design planning; it does not authorize additional reads or production changes.

## Runtime and package

Node >=22.6.0. React18.3.1, Wouter3.3.5, Three0.167.1, R3F8.18.0, Motion12.23.22, Vite6.4.3, TypeScript5.6.3. The exact declared ranges are below. Old Framer Motion/Rive/Spline/Drei dependencies are absent from this production-source package.

```json
{
  "dependencies": {
    "@react-three/fiber": "^8.18.0",
    "@vercel/analytics": "2.0.1",
    "lucide-react": "^0.453.0",
    "motion": "^12.23.22",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "three": "^0.167.1",
    "wouter": "^3.3.5"
  },
  "devDependencies": {
    "@axe-core/playwright": "4.13.0",
    "@types/node": "^24.7.0",
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "@types/three": "^0.167.2",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "gh-pages": "^6.3.0",
    "playwright": "1.63.0",
    "postcss": "^8.5.26",
    "tailwindcss": "^3.4.17",
    "typescript": "5.6.3",
    "vite": "^6.4.3"
  }
}
```

Exact package scripts:

```json
{
  "dev": "vite",
  "build": "vite build && node --experimental-strip-types scripts/prerender.ts",
  "build:github": "vite build --base=/personal-portfolio/ && node --experimental-strip-types scripts/prerender.ts",
  "preview": "vite preview",
  "check": "tsc",
  "deploy": "npm run build:github && gh-pages -d docs --include-dotfiles",
  "test": "node --experimental-strip-types --test tests/open-water-controller.test.ts tests/open-water-race.test.ts tests/open-water-v3.test.ts tests/open-water-physics.test.ts",
  "test:browser": "node tests/open-water-v3-browser.mjs",
  "test:static": "node --experimental-strip-types tests/open-water-static.mjs",
  "test:touch": "node tests/open-water-touch.mjs",
  "test:touch-layout": "node tests/open-water-touch-layout.mjs",
  "test:cross-browser": "node tests/open-water-cross-browser.mjs",
  "test:gameplay": "node --experimental-strip-types tests/open-water-gameplay.mjs",
  "test:v2:browser": "node tests/open-water-browser.mjs",
  "test:v3:browser": "node tests/open-water-v3-browser.mjs",
  "test:v3:performance": "node tests/open-water-v3-performance.mjs",
  "test:v4": "node --experimental-strip-types --test tests/open-water-v4-expedition.test.ts tests/open-water-v4-failure.test.ts tests/open-water-v4-games.test.ts tests/open-water-v4-regions.test.ts tests/portfolio-v4.test.ts && node tests/open-water-v4-regions-render.mjs && node tests/open-water-v4-companions.mjs && node tests/open-water-v4-character-reentry.mjs",
  "test:v4:browser": "node tests/open-water-v4-browser.mjs",
  "test:v4:performance": "node tests/open-water-v4-performance.mjs",
  "test:v4:content": "node --experimental-strip-types tests/portfolio-v4-public-output.mjs --out-dir docs && node --test tests/portfolio-v4-contact.mjs",
  "test:v4:assets": "node scripts/check-open-water-v4-assets.mjs design/open-water-v4/implementation-qa/art",
  "test:scroll": "node tests/open-water-scroll-dive.mjs",
  "test:swimming": "node tests/open-water-fish-swimming.mjs && node tests/open-water-fish-shader.mjs",
  "test:swimming:browser": "node tests/open-water-v4-swimming-browser.mjs"
}
```

## Routes and boot

`client/src/App.tsx` imports Home eagerly and CaseStudy with `lazy(() => import("@/pages/CaseStudy"))`. Wouter's base is `import.meta.env.BASE_URL.replace(/\/$/, "")`. Switch order is `/` → `/case-studies/:slug` → NotFound. Lazy cases sit inside `RouteBoundary` + Suspense with a reading-index link. Error state offers Reload and Work. No additional application route handles `/resume`; Vercel serves the public static HTML file.

`client/src/main.tsx` imports App, `index.css`, `features/open-water/open-water.css`, `features/open-water/expedition.css`, and `startAnalytics`. It calls `createRoot(document.getElementById("root")!).render(<App />)`; it does not hydrate the prerendered DOM. Analytics starts only when PROD and hostname equals `tejasskaushik.com`.

`Home.tsx` current visible order is header → hero/proof → LabsFeature → Work → About → optional Open Water/descent → Contact/footer/credits. Header links: Work `#work`, About `#about`, Open Water `#ocean`, static `/resume`, Contact `#contact`. **`LabsFeature` has `id="current-work"`; `#work` follows it, so Work navigation currently skips Elda.** There is no current preloader/pathway chooser.

## Static generation

`npm run build` executes Vite then `scripts/prerender.ts`. Vite root is `client`, output is `docs`; current base is `/`. `--out-dir` is accepted by prerender for alternate output.

Prerender reads the built `index.html` as template, removes legacy inline `.static-portfolio` style rules, derives base from built script URL, escapes text, and locates emitted image filenames by prefixes. It reuses public content but has **separate HTML layout**, rather than rendering the React component tree.

Functions: `applyMetadata(html: string, title: string, description: string, route: string)`; `asset(prefix: string)`; `studyImage(study: CaseStudyContent)`; `projectIndexHtml(study: CaseStudyContent, index: number)`; `nav(casePage = false)`; `artifact(study: CaseStudyContent)`; `studyHtml(study: CaseStudyContent)`; `homeHtml()`; `replaceRoot(html: string, content: string)`. Helpers include `homeLink(hash = "")`, `caseLink(slug: string)`, `external(href: string, label: string, className = "")`, and `paragraphs(body: string[])`.

`homeHtml()` emits complete reading homepage with `flagshipStaticHtml(base)` and `moreProjectsHtml(base)`. Optional ocean becomes a field-guide details section. `studyHtml()` emits ordinary case reading pages, with `anticipyStaticHtml(base)` for Anticipy and `workbenchStatic` for DocuBridge. Each case gets both `case-studies/<slug>/index.html` and `case-studies/<slug>.html`. It also writes a real `404.html` with noindex. `replaceRoot` replaces nested #root content. `applyMetadata` updates title, description, canonical, social fields, and page entry of JSON-LD.

`components/portfolio-v4/staticHtml.ts` exports `flagshipStaticHtml(base: string)`, `careerStaticHtml(base: string)`, and `anticipyStaticHtml(base = "/")`. Content imports: `data/caseStudyContent.ts`, `data/profile.ts`, `components/portfolio-v4/content.ts`, `lib/socialMetadata.ts`, `lib/siteMetadata.ts`, editorial `notesContent.ts` and `workbenchStatic.ts`.

The production preview middleware in `vite.config.ts` validates real generated files and returns 404 rather than masking missing routes with SPA fallback. Dev behavior differs.

## Vercel boundary

Exact checked-in `vercel.json` (not a live dashboard setting report):

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "docs",
  "installCommand": "npm install",
  "framework": "vite",
  "cleanUrls": true,
  "redirects": [
    {
      "source": "/:path*",
      "has": [
        {
          "type": "host",
          "value": "tejass-kaushik.vercel.app"
        }
      ],
      "destination": "https://tejasskaushik.com/:path*",
      "permanent": true
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob:; media-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Permissions-Policy",
          "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
        },
        {
          "key": "Cross-Origin-Opener-Policy",
          "value": "same-origin"
        }
      ]
    }
  ]
}
```

## Reading/navigation and scene coupling

`client/src/features/open-water/voyage.ts` exports one module-level mutable object, not a persistence service:

```ts
import { createBoat } from "./systems/boatController";
import { createRace } from "./systems/raceController";
import { initialExpedition } from "./systems/expeditionController";
import { createReef } from "./systems/reefController";
import { createV4Games } from "./systems/v4Games";

// Route changes preserve the voyage without persisting any visitor data.
export const voyage = {
  boat: createBoat("superyacht"),
  anchoredYacht: null as ReturnType<typeof createBoat> | null,
  games: createV4Games(),
  actorSafePose: createReef({ regionId: "crown" }),
  race: createRace(),
  bestTimes: {} as Record<string, number>,
  sailing: false,
  paused: false,
  daylight: true,
  cameraMode: "aerial" as "aerial" | "follow",
  returnFocus: "",
  returnPending: false,
  returnScroll: 0,
  expedition: initialExpedition(),
  reef: createReef({ regionId: "crown" }),
  hasExplored: false,
};
```

`client/src/lib/portfolioReturn.ts` is exactly:

```ts
import { diveChapters } from "@/features/scroll-dive/content";

// ScrollDive renders these exact IDs for its case-study links. Returning to
// one needs the lazy section mounted before native scroll and focus restore.
const interactiveReturnTargets = new Set<string>([
  "yacht-controls",
  "open-work-index",
  ...diveChapters
    .filter(chapter => chapter.href.startsWith("/case-studies/"))
    .map(chapter => `dive-link-${chapter.id}`),
]);

export const isInteractiveReturnFocus = (id: string) => interactiveReturnTargets.has(id);
```

Home's private helpers: `const oceanHashes = ["voyage", "descent"]`; `needsOcean(hash: string)` is true for those or a `dive-` prefix. `WorldReady({onReady}: {onReady: () => void})` signals lazy settle. `Home()` owns `worldOpen`, `worldReady`, navigation counter and opening/closing focus refs. `openWorld()` sets `#voyage`; `closeWorld()` pauses voyage, unmounts lazy world, replaces interactive hash with `#ocean`, restores trigger focus.

Home captures ordinary case-link clicks and writes `voyage.returnPending`, `returnScroll`, `returnFocus`. On return it restores scroll/focus and clears pending. Explicit hash destinations focus their headings. It handles same-hash navigation deliberately. CaseStudy imports `voyage` and `isInteractiveReturnFocus`; it distinguishes Back to Open Water from reading returns, and explicit Work/About/Contact destinations override saved return state.

Home lazily imports OpenWaterExperience + ScrollDive. Main still imports scene CSS eagerly. Generic reading navigation is therefore currently coupled to world state and scroll-dive IDs even if no scene loads.

`ScrollDive.tsx` uses Motion `useScroll`/`useMotionValueEvent`; native document scrolling drives CSS progress and word masks. It has reduced-motion/save-data/poster fallback, visibility pausing and video failure handling. Existing sound is local to OpenWaterExperience: optional AudioContext filtered noise, initially off; it is not a general intro sound system.

## Case-study role, stage, period

Observed `client/src/data/caseStudyContent.ts` values:

| Slug | Title | Role | Status | Period |
|---|---|---|---|---|
| elda | Elda | COO at Anticipation Labs | In development (`elda.status`) | Current focus |
| anticipy | Anticipy | COO at Anticipation Labs | Paused prototype | Earlier product |
| stellar-learning | Stellar Learning | CTO | Shipped | Aug 2025–Jul 2026 |
| global-health-research | Global health research | Co-author and student researcher | Published | 2024–2025 |
| docubridge | DocuBridge | Software engineering intern | Prototype | Summer 2025 |
| soma-ai | Soma AI | Backend and model integration | Sunset 2026 | 2025–2026 |

`data/projects.ts` maps `caseStudyContent` to images. It exports types `CaseStudySection`, `CaseStudy = CaseStudyContent & { image: string }`, and values `caseStudies`, `flagshipStudies`, `secondaryStudies`, `getCaseStudy(slug: string): CaseStudy | undefined`. `data/selectedWork.ts` derives index cards. Stable routes use `/case-studies/<slug>`.

## Resume values

Source `resume/content.mjs`; generated HTML `client/public/resume.html`; downloadable PDF `client/public/Tejass-Kaushik-Resume.pdf`. Name **Tejass Kaushik**, location **Ontario, Canada**, contact email **tejas.kaushik@outlook.com**, site **tejasskaushik.com**, GitHub **tejask-dev**, LinkedIn **tejasskaushik**.

| Organization/section | Detail/title | Source date string |
|---|---|---|
| Anticipation Labs | COO (current); previously Founding Software Engineer | Aug. 2026 to present |
| Stellar Learning | Chief Technology Officer | Aug. 2025 to Jul. 2026 |
| DocuBridge | Software Engineering Intern | Jul. 2025 to Aug. 2025 |
| Youreka Canada | Co-author and student researcher | 2025 |
| Western University | Computer Science; Ivey Advanced Entry Opportunity (AEO) | Student |

No separate inferred promotion date. Resume projects: MoleculeAI, PromMatch, ACS can-drive app, RelayPass, Open Water. `scripts/build-resume.mjs` renders HTML and TeX from shared content, compiles with Tectonic, requires one-page US Letter and extractable complete text, then replaces public HTML/PDF only after those checks. Normal site build does not regenerate them.

## Public content and art inputs

- `profile.ts` headline: **“I build AI products people use.”** Introduction/current role says COO at Anticipation Labs; Elda main focus; customer discovery/software testing; former Stellar CTO. Four proof items are 40,000+ learners on Stellar, 27,000+ cans in campaign using app, national first-place 2025 Youreka **team**, and 2026 Stan Launchpad founder camp. Preserve attribution; this report does not newly verify those underlying metrics.
- Elda in `content.ts`: “Help within reach.” Screenless bracelet in development for older adults/families; personal work customer discovery and software testing, care-home/caregiver conversations. Public concept image `portfolio/elda-bracelet-concept.jpg`, caption expressly labels it a concept from Elda's website. Website `https://tryelda.com/`; company `https://www.anticipationlabs.com/`.
- Anticipy is earlier product, current focus Elda. Public product website `https://anticipy.ai/`; existing screenshots `portfolio/anticipy-desktop-2026-10-01.jpg` and mobile equivalent. Brand/product attributed to Anticipation Labs. Main lead stories: deployed consent-to-sign-in navigation repair; local source-selected cited private brief prototype with hosted AI off; bounded browser privacy tests. Contributor directed priorities/acceptance and hands-on tests; Claude/Codex used for implementation, investigation/review; existing team foundations explicitly credited. Device installation/recovery more strongly verified than pairing/audio/transcripts. No live product-service calls in illustrative demos.
- Twelve public contribution records: C1 connected-app recovery (Deployed); C2 browser privacy (Locally tested); C3 consistent permissions (Locally tested); C4 native-client testing (Limited device checks); C5 wearable prototypes (Prototype); C6 identity/organizations (Local foundation); C7 source-backed briefs (Prototype); C8 spending limits (Locally tested); C9 selected email (Prototype); C10 release coordination (Preview, AI off); C11 Fellowship website (Coming soon); C12 product direction (Past product work).
- `profile.ts` MoleculeAI: live organic chemistry search/editor/properties/interactive3D app; React/TypeScript/FastAPI/RDKit/PubChem; `portfolio/molecule-desktop.webp`; public repo `https://github.com/tejask-dev/OrganicChem-WebApp`, app `https://organic-chem-web-app.vercel.app/`.
- `editorial/notesContent.ts`: PromMatch questionnaires/weighted answers/semantic similarity/mutual matching; can-drive tracking/leaderboards/coordination built in five days; RelayPass narrowing signed delegation with inherited revocation, **hackathon prototype / simulated services**; DocuBridge spreadsheet internship prototype; Soma team-reported300+ tried, closed2026; optional Open Water project.
- Existing retained artifact families: `client/src/assets/Stellar/stellar-current.webp`, `Docubridge.webp`, `SomaAI.webp`, portrait `portrait-tejass.jpeg`, research `client/public/portfolio/research-evidence.svg`. Public visual asset provenance is in `client/public/portfolio/ARTIFACTS.md`. Do not turn concept imagery, illustrative flows, or team metrics into verified shipped personal outcomes.

## Font and asset inventory

Typography sources: `design/tokens.css` (`--ow-*` current ivory/teal system), `client/src/index.css` (@font-face plus legacy tokens), `pages/portfolio-v3.css`, `pages/editorial-home.css`, `components/portfolio-v4/portfolio-v4.css`. Fonts self-hosted; Spectral Light and Aspekta400 preloaded in `client/index.html`.

| Public path | Bytes |
|---|---:|
| `client/public/fonts/PortfolioSans-200.woff2` | 17,760 |
| `client/public/fonts/PortfolioSans-400.woff2` | 17,800 |
| `client/public/fonts/PortfolioSans-600.woff2` | 18,172 |
| `client/public/fonts/Spectral-Light.woff2` | 44,472 |
| `client/public/licenses/Aspekta-OFL.txt` | 4,370 |
| `client/public/licenses/Spectral-OFL.txt` | 4,392 |
| `client/public/assets/open-water-v3/WILDLIFE-CREDITS.md` | 1,880 |
| `client/public/assets/open-water-v3/YACHT-LOD-CREDITS.md` | 1,900 |
| `client/public/assets/open-water-v3/dakota.glb` | 288,000 |
| `client/public/assets/open-water-v3/reef-fish.glb` | 190,160 |
| `client/public/assets/open-water-v3/wildlife-manifest.json` | 1,050 |
| `client/public/assets/open-water-v3/yacht-lod-manifest.json` | 5,618 |
| `client/public/assets/open-water-v3/yacht-low.glb` | 2,027,248 |
| `client/public/assets/open-water-v4/ART-CREDITS.md` | 1,525 |
| `client/public/assets/open-water-v4/THIRD-PARTY-SWIMMING.txt` | 1,671 |
| `client/public/assets/open-water-v4/dory-high.glb` | 188,032 |
| `client/public/assets/open-water-v4/dory-low.glb` | 57,564 |
| `client/public/assets/open-water-v4/nemo-high.glb` | 187,748 |
| `client/public/assets/open-water-v4/nemo-low.glb` | 58,716 |
| `client/public/assets/open-water-v4/superyacht-high.glb` | 3,399,304 |
| `client/public/assets/open-water-v4/superyacht-low.glb` | 681,160 |
| `client/public/assets/open-water-v4/tender-high.glb` | 1,230,116 |
| `client/public/assets/open-water-v4/tender-low.glb` | 253,360 |
| `client/public/assets/open-water-v4/v4-asset-manifest.json` | 1,966 |
| `client/public/assets/open-water-v5/CREDITS.md` | 1,275 |
| `client/public/assets/open-water-v5/MOTION-LICENSE.md` | 1,100 |
| `client/public/assets/open-water-v5/descent-film.mp4` | 1,233,037 |
| `client/public/assets/open-water-v5/descent-mobile.mp4` | 446,312 |
| `client/public/assets/open-water-v5/descent-poster.svg` | 2,334 |
| `client/public/assets/open-water-v5/descent-poster.webp` | 38,608 |

The `assets` subsection lists all 24 files in `client/public/assets` (10,299,684 bytes), not all homepage imagery. Initial production-matching bundle: `docs/assets/index-Daboro3Z.js`, 260,060 raw bytes / 86,604 local gzip; CSS `docs/assets/index-YupM24Zb.css`, 118,056 / 24,387. Font total98,204 bytes. These are file-size measurements, not browser transfer or performance scores.

License/notice retention is required for any retained asset adaptation. Current source package is MIT; font notices are OFL; individual world notices above specify their own provenance. Exact licenses must be read before reusing a particular asset, not inferred from the package license.

## Planning constraints derived from these facts

Unify the Work anchor with Elda, update React/static parity together, preserve six case URLs and resume links, decouple reading navigation from voyage before archiving the world, and treat motion/audio as progressive enhancement. Changing font assets also touches preloads, notices and CSS. Changing external assets affects self-only CSP. Changing copy also touches metadata, social assets, static pages and resume. New implementation should begin from verified remote main, not the stale local main checkout.
