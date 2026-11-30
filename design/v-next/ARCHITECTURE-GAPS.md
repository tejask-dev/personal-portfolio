# Static-first migration: verified remaining source contracts

30 November 2026. Read-only verification against clean production-source checkout `/Users/tejasskaushik/Developer/portfolio-local/overhaul-20261103`, commit `25780189b7c69f5f78b00e994b813a59e15d30e8`. This resolves requested source gaps in `CLAUDE-ARCHITECTURE.md`. Architecture C is the manager's accepted direction: canonical static reading HTML, bounded enhancements, React retained for the ocean. No implementation/build/test/browser execution occurred.

## 1. Analytics allowlist: confirmed

`client/src/lib/analytics.ts` imports `inject`, `track` and `BeforeSendEvent` from `@vercel/analytics`, and `SITE_URL` from `siteMetadata.ts`.

Current `publicRoutes` contains exactly eight paths: `/`, `/resume`, and `/case-studies/elda`, `/case-studies/anticipy`, `/case-studies/stellar-learning`, `/case-studies/global-health-research`, `/case-studies/docubridge`, `/case-studies/soma-ai`. No `/open-water`, `/404`, PDF, or `.html` aliases are in it.

`redactAnalyticsEvent(event)` rejects unknown origins/paths and returns only `{type, url: SITE_URL + pathname}`. Query and hash are not retained. `portfolioLinkEvent(href, origin)` categorizes email, resume view/download, case opens, allowlisted external product/repo roots, and otherwise generic outbound links. The GitHub matcher reduces source URLs to repository roots. `startAnalytics()` injects production analytics; custom click tracking runs only if `VITE_ANALYTICS_CUSTOM_EVENTS === "true"`. Current main additionally gates it on PROD and `location.hostname === "tejasskaushik.com"`.

**Minimal migration:** reuse the module/filters from the new reading entry and archive entry under the same production-host guard. Add `/open-water` explicitly to the page allowlist. Internal archive clicks currently fall through to `null`; add an explicit fixed-category event only if the existing custom-event feature is retained/enabled. Do not enable it as an incidental redesign change. Verify native full-page navigation does not double-inject analytics. Keep preview/development silent.

## 2. Exact legacy descent IDs and links

Source: `features/scroll-dive/content.ts` plus `ScrollDive.tsx`.

| Chapter id | Existing section fragment | Existing runtime link fragment | Link destination |
|---|---|---|---|
| surface | `#dive-surface` | `#dive-link-surface` | `#current-work` |
| connections | `#dive-connections` | `#dive-link-connections` | `/case-studies/anticipy` |
| fieldwork | `#dive-fieldwork` | `#dive-link-fieldwork` | `#about` |
| depth | `#dive-depth` | `#dive-link-depth` | `#current-work` |

Container is `#descent`; masthead links `#voyage`; its navigation also links `#current-work`, `#work`, `#contact`. Existing `Home.tsx` `needsOcean(hash)` accepts `voyage`, `descent`, or **any** `dive-` prefix. `portfolioReturn.ts` recognizes `yacht-controls`, `open-work-index`, and `dive-link-connections` (the only chapter linking a case).

**Minimal migration:** list the ten known interactive fragments (`voyage`, `descent`, four chapter fragments, four link fragments) in the compatibility contract. Redirect them from `/` to `/open-water` plus unchanged hash if that is the chosen behavior, and make the archive wait until the target exists before aligning/focusing it. Avoid treating arbitrary `#dive-garbage` as a genuine destination. For no JS, put small anchor aliases for known legacy section fragments in the home archive row, with an ordinary archive link. Chapter links to professional content must become `/#current-work`, `/#about`, `/#work`, `/#contact` in the archive; otherwise they point to absent elements on the new document.

## 3. Twelve Anticipy accounts: present in data, not rendered

`components/portfolio-v4/content.ts` exports `contributions: Contribution[]` containing all C1–C12. Fields are `id`, `title`, `group`, `problem`, `part`, `decision`, `result`, `status`.

**Neither current renderer imports or maps this array.** `Flagship.tsx` → `AnticipyDeepDive()` and `staticHtml.ts` → `anticipyStaticHtml()` both show three `leadStories` plus five `alsoWork` bullets. The latter are summaries, not eight contribution accounts. The current `.pv4-contribution-index` is a five-item list titled “Also along the way.” It is not an expandable twelve-account index.

Consequently, the plan's “retain existing expandable index of twelve” should read **“restore explicit coverage of all twelve existing contribution records.”** Render a native `<details>` index from the array in the canonical template, one record per C1–C12, with the fields above. No JS is necessary. Test exact IDs/count/status coverage against the source array, not a count of incidental bullet points.

Two related omissions matter while porting: the current case renderer does not output `leadStories[].limit`, and the current deep-dive renderer does not output `anticipyNarrative.assistance` (although the data exports it and the general About copy mentions AI tools). Explicitly render the limits and AI/team credit in the new canonical case rather than assuming they appear because the strings exist. There is no per-account collaborator field; use the shared attribution context without inventing individual authorship.

The existing `anticipyStatus` ladder has three aggregate categories (connected apps, private AI, wearables), not a six-step device milestone widget. Preserve its actual evidence limits; any finer device ladder needs explicit supported milestone data.

## 4. Existing interactions that static-first must preserve

| Current component/data | Local state and behavior | Dependencies | Minimal bounded enhancement |
|---|---|---|---|
| `Flagship.tsx` / `ConnectorWalkthrough` | `step`; three selectable checkpoints (server response, browser journey, retry), five labeled nodes | React `useState`, lucide icons; shared file also imports Wouter and CSS | New signature controller can replace presentation, but keep retry/consent explanation in ordinary case copy or a secondary native detail. Source `connectorSteps` stays canonical. |
| `PrivateBriefWalkthrough` | Consent boolean; source/prepared/cancelled phase; citation index. Consent gates Prepare; revoking it clears; reset clears all; cancellation removes result; citations expose the matching invented note text | React `useState`, lucide; `illustrativeNote` and `illustrativeBrief` from content | `runtime/privateBrief.ts` enhancing a static section. Preserve consent/reset/cancel/citation behavior and visible illustration label. No network, model, mailbox or upload calls. |
| `PrivacyWalkthrough` | Page/payload view; synthetic `FAKE-SAMPLE-ONLY` becomes `[value withheld]`; explains model-input boundary | React `useState`; same content/style file | `runtime/privacyFigure.ts` or a very small shared case-demo module. Static document shows both labeled states; enhancement switches local view with keyboard-accessible buttons. |
| `DocuBridgeWorkbench.tsx` | Stage index; Revenue/Operations selection; prepared-answer flag. Sheet switch clears old answer; Reset restores Input/Revenue/no answer | React `useState` only; data module `docuBridgeWalkthrough.ts`; no Wouter/Three/Motion | `runtime/workbench.ts` enhances canonical HTML. Both sample datasets, source-linked stages and fixed answers remain available without JS. Preserve no-backend-call behavior. |

The existing static private-brief renderer already includes the sample note, every cited line, and cancellation explanation. Privacy static shows the withheld state only. Existing `workbenchStatic()` includes all five source-linked stages but only Revenue's example; Operations is currently runtime-only. Extend canonical static output to both examples before adding enhancement, so no-JS readers get equivalent material.

These components have no async service dependency. Moving their small state machines to DOM modules does not require React islands or a new state framework. Import **data**, not the monolithic `Flagship.tsx`, into reading code: importing that file pulls React/Wouter/lucide/CSS despite a small desired feature. Keeping React islands instead would require explicitly revising the accepted reading-runtime and ≤30 KB initial-JS contract.

## 5. Ocean archive: source-level navigation regression to prevent

`OpenWaterExperience.tsx` uses Wouter `useLocation()` and `navigate(href)` inside `read(href)` after pausing and storing `voyage.return*`. `ExpeditionPanels.tsx` prevents normal link navigation and calls that handler for case links. About buttons call `read("#about")`; other links use `#work` and `#about` on the current document.

**Simply cutting App down to an ocean-only route breaks case-link navigation:** Wouter would change URL inside the retained ocean app without a case renderer. The smallest adapter pauses the world then uses native document navigation for `/case-studies/*` and `/#about|work|contact`; preserve ordinary modified-click behavior. Internal `#descent`/`#voyage` links stay archive-local. Do not leave old professional hash handlers searching the archive DOM for absent elements.

Full document navigation changes in-memory voyage continuity. The architect already lists possible restart on Back. Decide/label that consciously; do not keep tests claiming exact saved voyage restoration unless verified under the chosen archive lifecycle. A native Back/bfcache return may preserve state in some cases, but this source audit does not establish that cross-browser behavior.

## 6. Tailwind, Motion and existing checks

- Fresh search found the only `motion` import in current client source at `features/scroll-dive/ScrollDive.tsx` (`useMotionValueEvent`, `useScroll` from `motion/react`). Keeping that feature behind the archive retains the dependency without adding it to reading modules.
- `postcss.config.js` includes Tailwind/autoprefixer and `tailwind.config.ts` scans old reading TSX paths. No `@tailwind`, `@apply`, or `@layer` directive was found in `client/src`. Current reading styles are authored CSS. Keep any toolchain removal separate from initial layout; no fresh build was run to certify removal.
- `portfolio-editorial-browser.mjs`, `portfolio-workbench-browser.mjs`, `portfolio-editorial-http.mjs` default `QA_URL` to port4175. `portfolio-editorial-navigation.mjs` defaults to4173. Always supply one explicit production-preview `QA_URL` when running the migrated suite.
- Editorial/navigation tests wait for `.static-portfolio` to detach (React replacement). That assertion must be replaced with stable canonical-DOM assertions; preserving it would hang a correct static-first page.
- Existing navigation tests reference `#read-elda-feature`, `#read-anticipy-feature`, `#read-docubridge`, `.eh-header`, `#open-ocean`, `#voyage`, and app-owned scroll/focus. Update hooks and document transitions while preserving the actual reachability/focus/return/no-eager-world requirements. Keeping `read-*` IDs costs little if desired; source-only use cannot prove no external fragment links exist.
- `portfolio-v4-public-output.mjs` currently asserts exactly three `.pv4-demo-label` illustration labels on Anticipy; this needs a semantic assertion if markup changes. Preserve the no-private-output checks.
- `portfolio-workbench-browser.mjs` tests Questions → Revenue answer (February150), switching to Operations clears it, Operations answer (March36), Reset to Revenue/no answer, no fetch/XHR service calls, no overflow, and axe across four viewports. These are concrete behaviors to retain, not just selector replacements.

## 7. Smallest implementation correction to architecture C

1. Make existing public data modules the input to one canonical template system; add explicit twelve-record rendering, limits and attribution.
2. Add bounded enhancement modules for connector/opening/audio **and** private brief, privacy, DocuBridge. The architecture's proposed six-module tree omits two existing Anticipy interactions; do not drop them silently.
3. Keep professional text/links stable; scope controller mutations to synthetic examples/controls. A blanket “no node anywhere under main replaced” MutationObserver assertion would reject legitimate worksheet rows/status text updates. Test identity/presence of authored professional content and section roots instead, plus semantic no-JS equivalence.
4. Introduce the archive navigation adapter and exact legacy-fragment map before deleting reading voyage coupling.
5. Reuse analytics guards/redaction and update allowlist for archive. Supply explicit `QA_URL` to all changed tests.

No tests passed or failed during this audit because none ran. These findings close source questions and identify migration acceptance conditions only.
