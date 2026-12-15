# Tejass Kaushik

A portfolio of selected work, with an optional Open Water experience. The reading pages remain usable without JavaScript or WebGL. Canonical HTML is rendered from shared TypeScript content with Vite. Small local controllers provide optional motion, sound and illustrative walkthroughs; React, Three.js and React Three Fiber load only when the ocean is explicitly launched.

## Develop and check

Node 22.6+ and npm are required.

```sh
npm ci
npm run dev
npm run check
npm test
npm run test:reading
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

`npm run build` writes the generated site to `docs/`. `npm run build:github` supports the `/personal-portfolio/` base path. Neither command publishes. The canonical site is [tejasskaushik.com](https://tejasskaushik.com).

Controller and interaction checks live in `tests/`. Run `npm run test:reading` for the new content/metadata/resume contract, then `QA_URL=http://127.0.0.1:4173 npm run test:reading:browser` against a built preview. The `vn-*` browser suites supersede React-era replacement/chooser selectors; legacy controller and V4 simulation suites remain relevant. For a production preview, run the relevant browser checks with `QA_URL=http://127.0.0.1:4173`; the package scripts include static routes, touch layouts, accessibility, optional graphics and performance coverage. Cross-engine checks require installed Playwright browsers. Emulation does not establish physical-device performance.

## The shoreline

The first visit opens a skippable terminal. `/?intro=replay` opens it on demand. The light follows the visitor’s device clock. Picking a painting pins it for the tab and **Auto** resumes local time. No location permission is needed. The ASCII button produces a print of the current scene. Use Run or Return to enter, or choose Skip intro. Scrolling leaves the dialog in place. Escape focuses Skip. Sound starts with the entrance gesture and can be muted for the tab. Move across the water to hear it without turning on ASCII.

The [GitHub section](https://tejasskaushik.com/#github) has a pixel drawing and separate dated activity calendars. The site ships with a public snapshot from [@tejask-dev](https://github.com/tejask-dev). When this section comes into view on the production domain, a same-origin Vercel function checks for a newer calendar. The static snapshot works on other hosts and when GitHub is unavailable. `npm run update:github` refreshes it manually without credentials. Inspect the dated changes before committing. Builds have no GitHub API dependency.

For a built preview, run the clock, calendar, interaction and image checks with

```sh
QA_URL=http://127.0.0.1:4173 npm run test:shore
QA_URL=http://127.0.0.1:4173 node tests/vn-shore-contrast.mjs
```

The [art and interaction notes](design/v-next/shore-art.md) describe how the matching skies, stamps, type, motion and contribution counts work.

## Content and code

`test:reading:performance` measures local payloads and throttled Chromium timings; `test:reading:audio` meters the actual synthesized cues using installed FFmpeg. Both accept `QA_URL` for the built preview. These are lab measurements, not field performance or physical speaker/headphone checks.

- `client/src/data/profile.ts`: identity and contact details.
- `client/src/data/selectedWork.ts`, `projects.ts`, `caseStudyContent.ts`: work selection, evidence, attribution and case-study content.
- `client/src/components/portfolio-v4/`: Anticipation Labs feature, Elda and Anticipy shared content, and Anticipy case-study presentation.
- `client/src/vn/templates.ts`: canonical home, six cases, archive landing and 404 HTML; also used by development.
- `client/src/vn/main.ts`, `motion.ts`, `demos.ts`: bounded progressive enhancements.
- `client/src/vn/archive.tsx`: explicit-launch adapter for the preserved ocean.
- `scripts/prerender.ts`: generates the static documents and metadata from the same renderer.
- `client/src/features/open-water/`: the optional world, navigation, controllers and rendering.
- `client/src/features/scroll-dive/`: the separate decorative descent.
- The main styles live in `client/src/vn/site.css` with `shore.css`, `reading.css`, `github.css` and `entry.css`. The archive retains its own ocean identity.

Keep individual contributions distinct from team outcomes, and historical claims distinct from current product behavior. Public artifacts and their provenance live in `client/public/portfolio/`.

## Credits

The site ships notices for [V4 art](client/public/assets/open-water-v4/ART-CREDITS.md), [fish swimming](client/public/assets/open-water-v4/THIRD-PARTY-SWIMMING.txt), [wildlife](client/public/assets/open-water-v3/WILDLIFE-CREDITS.md), [scroll descent](client/public/assets/open-water-v5/CREDITS.md) and [product imagery](client/public/portfolio/ARTIFACTS.md).

The greeting and headings use Barry Schwartz’s [Goudy Bookletter 1911](https://github.com/google/fonts/tree/main/ofl/goudybookletter1911) ([license](client/public/fonts/GoudyBookletter1911-OFL.txt)). The name and initials use [Postmark](scripts/build-postmark.py), original lettering drawn for these two words. Run `uv run scripts/build-postmark.py` only when editing the letterforms. The site serves the finished font locally and keeps the greeting selectable during normal reading. Body and archive text use local subsets of [Aspekta](client/public/licenses/Aspekta-OFL.txt) and [Spectral](client/public/licenses/Spectral-OFL.txt). The modified Aspekta subset uses the internal family name “Portfolio Sans” and retains the original copyright and license.

V4 vessels and named companions are original editable geometry authored with Claude Desktop and integrated by Codex. The historical V3 yacht adapts **motoryacht 35** by **angelo raffaele catalano**, CC BY 4.0. Wildlife adapts **Quaternius Animated Fish**, CC0, with a rebuilt Dakota rig and loop. Fish swimming adapts the MIT-licensed **0s0ka/sea** implementation. The architecture, habitats, octopus, instruments and fallback illustrations were authored for Open Water. Source notices and adaptation details remain beside the assets and in the website credits.
