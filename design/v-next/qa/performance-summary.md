# Local reading-page performance

Measured 2026-11-30T22:40:09.699Z against http://127.0.0.1:4187. Browser 158.0.8127.88; Apple M5 Pro; Darwin 27.2.0 arm64.

## Payload

All numbers are bytes. Estimates gzip HTML/CSS/JS/SVG at level 9 and retain existing WOFF2/JPEG/WebP bytes. Above-fold image checks use 1440 × 900. Total includes every initially requested resource, including favicon and any below-fold image actually loaded. Actual encoded bodies come from Chrome resource/navigation timing; response fingerprints and per-asset encoding are in [performance.json](./performance.json). Provider compression is unmeasured. Localhost deliberately skips production-only analytics: totals exclude its dynamic application chunk and the Vercel insights provider script. These are not exact deployed totals.

| Route | JS estimate | CSS estimate | Fonts | Above-fold image | HTML estimate | Total estimate | Actual encoded bodies | Budgets |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| / | 7042 | 4115 | 35972 | 53951 | 4868 | 106189 | 106288 | Pass |
| /case-studies/elda | 7042 | 4115 | 35972 | 53951 | 3071 | 104392 | 104487 | Pass |
| /case-studies/anticipy | 7042 | 4115 | 35972 | 33372 | 6545 | 87287 | 87384 | Pass |
| /case-studies/stellar-learning | 7042 | 4115 | 35972 | 41714 | 3063 | 92147 | 92243 | Pass |
| /case-studies/global-health-research | 7042 | 4115 | 35972 | 808 | 3270 | 51448 | 51548 | Pass |
| /case-studies/docubridge | 7042 | 4115 | 35972 | 29242 | 4261 | 80873 | 80969 | Pass |
| /case-studies/soma-ai | 7042 | 4115 | 35972 | 19668 | 2856 | 69894 | 69988 | Pass |
| /open-water | 7042 | 4115 | 35972 | 40056 | 2685 | 90111 | 90207 | Pass |
| /resume | 0 | 0 | 0 | 0 | 3693 | 3693 | 8057 | Pass |

Budget: JS 30,000; CSS 20,000; fonts 70,000; above-fold images 60,000; HTML 12,000; total 200,000. No Three/world/GLB/video/archive/Spectral asset appeared before an explicit archive launch in the tested routes.

## Navigation observations

Playwright + Chrome DevTools Protocol; not a Lighthouse run. Chromium cold contexts, no cache, mobile viewport 390x844, scale 3, touch, 4x CPU slowdown, 150ms applied latency and 1.6Mbps applied download. 5 lab navigation observations; no physical-device or field evidence.

| Metric | Median | Range | Target |
|---|---:|---:|---:|
| lcpMs | 656 | 644–748 | 2000 |
| cls | 0 | 0–0 | 0.02 |
| blockingMs | 0 | 0–0 | 100 |
| fcpMs | 656 | 644–748 | Observed only |

All timings are milliseconds. Blocking is the sum of max(long-task duration − 50 ms, 0) after FCP during the observation window. This is **not a formal Lighthouse TBT measurement**; TTI was not computed. These 5 navigation runs cover the home page, not interaction responsiveness or every case study.

## Motion and audio

The entire minified motion module including synthesized audio is 5999 B, 2759 B gzip. It is below the 4,000 B motion allocation. Audio construction/playback requires a gesture, but the synthesis code is not a separate lazy chunk. This is an explicit architecture exception, not evidence of lazy audio-code loading.

## Base-path regression

Not rerun for the final CSS-only navigation sizing change. The earlier isolated base build passed all 11 checks at 2026-11-30T22:36:32.544Z; preserved separately in [performance-base.json](./performance-base.json).

## Limits and reproduction

Use `QA_URL=http://127.0.0.1:4187 node tests/vn-performance.mjs`. The prefix preview is an isolated build outside the repo output directory. No dependencies were added.

The brief requests a Lighthouse mobile preset; Lighthouse was not installed and no dependency was added. CDP applied network/CPU throttling is useful local evidence, not the missing Lighthouse run. These results do not establish field p75 LCP/INP/CLS, physical iPhone/Android behavior, thermal behavior, assistive technology results, or Vercel deployment behavior. Human comprehension testing and device validation remain separate gates.
