# Social links and portfolio evidence — 4 December 2026

Research only. No account settings, posts, production copy or deployment changed. The user authorized gathering metrics for display; root owns selection and implementation.

## Confirmed links

| Destination | Exact URL | Verification |
| --- | --- | --- |
| Instagram | https://www.instagram.com/tejass_kaushik007/ | Existing `client/src/data/profile.ts`; connected Metricool brand name and Instagram identity match. |
| LinkedIn | https://www.linkedin.com/in/tejasskaushik/ | Existing `profile.ts`; matching public LinkedIn search result and connected personal LinkedIn account in the same Metricool brand. |
| GitHub | https://github.com/tejask-dev | Existing `profile.ts`; current public profile repeats the same Instagram and LinkedIn handles. |

Suggested visible labels: **Instagram ↗** and **LinkedIn ↗**, with the handle available in accessible text. Their styling should remain identifiable as links without hover. These are the user's profiles, not the Tejas Thind reference site's profiles.

## Verified social figures

Read from the connected Metricool account on **2026-12-04**, matching `tejass_kaushik007`, timezone `America/Toronto`. This is provider-reported analytics, not an independent audience audit. No unrelated account was queried. Internal provider account identifiers are omitted from this public-safe receipt.

| Metric | Verified value | Period / as-of | Public-ready wording |
| --- | ---: | --- | --- |
| Instagram followers | **1,788** | Latest complete daily record: **3 Dec 2026** | “1,788 Instagram followers · 3 Dec 2026” |
| LinkedIn followers | **1,636** | Latest complete daily record: **3 Dec 2026** | “1,636 LinkedIn followers · 3 Dec 2026” |
| Instagram account views | **116,466** | **4 Nov–3 Dec 2026**, 30 completed days | **“116k+ Instagram views in 30 days”**, with the exact period beside/below it |
| LinkedIn account content impressions | **1,146** | **4 Nov–3 Dec 2026** | “1,146 LinkedIn impressions · 4 Nov–3 Dec 2026” (optional; not a primary portfolio claim) |
| Instagram account views in the longer checked interval | **196,588** | **29 Sep–3 Dec 2026**, 66 daily records | “196k+ Instagram views · 29 Sep–3 Dec 2026” (alternative to the 30-day claim, never a lifetime total) |
| LinkedIn account content impressions in the longer checked interval | **12,780** | **29 Sep–3 Dec 2026**, 66 daily records | “12.7k+ LinkedIn impressions · 29 Sep–3 Dec 2026” (optional) |

The most useful compact addition is the **116k+ Instagram views** claim beside a direct Instagram link. Keep exact date ranges visible; a static snapshot must not continue saying “last 30 days” indefinitely.

Account views include repeated displays/plays across feed posts, reels, stories and the profile. The account metric combines organic and paid data; paid contribution was not separated. Do not relabel it “people reached,” “unique viewers,” “organic views,” “Reel views,” or “followers.” Do not add Instagram and LinkedIn follower counts into a purported unique audience. Metricool's [account-metric definitions](https://help.metricool.com/instagram-account-metrics-breakdowns-and-charts-is1su) explain the period-level account figures and mixed organic/paid scope.

### Reproducible provider query

Tools: `getbrandsettings`, `getanalyticsavailablemetrics`, `getanalyticsdatabymetrics` from the connected Metricool plugin. Main interval: `2026-11-04T00:00:00-05:00` through `2026-12-03T23:59:59-05:00` on the matching connected account.

Relevant field IDs: `IGEV01` Instagram followers (LAST), `IGEV05` account views (SUM), `LIEV01` LinkedIn followers (LAST), `LIEV22` account content impressions (SUM). Rows arrived unsorted. Sort by returned `YYYYMMDD`, filter to the requested inclusive dates, use the last non-null follower record, and sum daily views/impressions. Each reported account-view/impression interval had all expected non-null daily records. LinkedIn included one extra `20261103` row; it was excluded. Followers were never summed.

A separate Dec 4-only follower query returned `0.0` for both networks. Those values conflict with the latest complete records and were **not** treated as genuine follower counts. The public LinkedIn search result displayed rounded “2K”; the dated exact Metricool value is used above. The source does not establish live, minute-by-minute counts.

The longer interval began `2026-09-29T00:00:00-04:00` and ended `2026-12-03T23:59:59-05:00`; DST offsets were respected. This is a checked interval, not proof of complete account history.

### Additional content metrics, lower priority

Metricool returned **81 reels** and **109 feed pieces including reels** published in the 30-day interval (`IGEV22`, `IGEV37`). Its reels fields returned **80,178 accumulated views** and **1,107 interactions** for the selected published content (`IGEV23`, `IGEV25`). These are not interchangeable with account views generated during those 30 days. [Metricool's Instagram guide](https://help.metricool.com/instagram-metrics-ght51) says Posts/Reels performance is accumulated from each item's publication through yesterday. Prefer the clearer account views claim above.

The reel list was checked only to validate examples, not to select creative work for the site. Top returned organic-view examples among reels published 29 Sep–3 Dec:

| Public reel | Publication date | Provider-reported accumulated views |
| --- | --- | ---: |
| https://www.instagram.com/reel/Dejsr9NJh9S/ | 16 Oct 2026 | 6,140 |
| https://www.instagram.com/reel/DemRhLhJQ_N/ | 17 Oct 2026 | 4,964 |
| https://www.instagram.com/reel/DflQeEUGVZP/ | 11 Nov 2026 | 4,463 |

Query fields: `IGRE01` date, `IGRE06` URL, `IGRE23` organic views. No claim about a reel's subject or suitability is made without watching it. Older `IGRE13`/`IGRE15` view fields are marked “Do not use” by the provider and were avoided.

## Project metrics and attribution

| Project | Supported figures | Evidence checked on 4 Dec 2026 | Safe wording / scope |
| --- | --- | --- | --- |
| Stellar Learning | **40,000+ learners; 80+ courses; 130+ volunteers** | [Current organization homepage](https://stellarlearning.app/) displays all three. Existing `profile.ts` and `caseStudyContent.ts` identify Tejass as former CTO. | “Former CTO of Stellar Learning, a platform with 40,000+ learners.” These are organization totals; not personally acquired users, monthly active learners, or a measured improvement caused by one person. |
| Youreka global-health paper | **34 countries; 2025 national first-place team paper; four authors** | The [organization's 2025 journal page](https://yourekacanada.org/youreka-journal-2025) links the [journal PDF](https://drive.google.com/file/d/1lTrTsLfvYSEkUlYoGWTSYcoekdeiJqu4/view). PDF page 4 was downloaded, text-extracted and visually inspected today: 2025 first-place winner banner, author list and 34-country abstract. Page 5 methods repeats the 34-country sample. | “Co-authored a national first-place research paper studying 34 countries.” Team award, not a sole-author award; observational country-level study, not clinical outcome or causal proof. |
| ACS can-drive app | **27,000+ cans collected; app built in five days** | Current local `notesContent.ts` and `profile.ts`; the [public GitHub profile](https://github.com/tejask-dev) repeats the campaign's 27,000+ total. The [app repository](https://github.com/tejask-dev/ACS_CanDrive-WebApp) confirms a public code artifact. Independent campaign result/receipt was not found in this pass. Five-day duration remains owner-reported local copy. | “Built the app used by a school campaign that collected 27,000+ cans.” Attribute cans to the campaign. Do not say the app independently collected them. |
| Soma AI | **300+ people tried it; closed in 2026** | Existing `caseStudyContent.ts` explicitly says team reported. Public profile confirms project existence, not the numeric trial count. | “Our team reported 300+ people tried Soma AI before we closed it in 2026.” Historical trials, not active users, customers or health impact. Keep in case detail rather than prominent unqualified proof. |
| Stan Launchpad | **2026 participation; two-week program** | Existing `profile.ts`; [public LinkedIn profile](https://www.linkedin.com/in/tejasskaushik/) contains the user's posts describing the two-week participation. | Participation is supported. No acceptance rate, cohort selectivity or business result was established. “Stan Launchpad, 2026” is sufficient. |

Youreka PDF provenance: downloaded from the exact Drive ID linked by the organization, 19,319,395 bytes, SHA-256 `cfe223a45c2ba4493352185dde261415a10d92f899ecc7b562f32892e5f91c15`. Temporary evidence: `/tmp/portfolio-social-20261204/youreka-2025.pdf`, `youreka-pages4-7.txt`, `youreka-page4.png`. The separate [2024–25 winner page](https://yourekacanada.org/1st-place-202425) currently says “Coming soon”; use the journal as the substantive source. Preserve the published author spelling rather than silently editing the paper. No need to expose the full author list on the homepage.

## Unknowns and exclusions

- No verified customer, revenue, retention, shipped-device, reliability, time-saved or health-outcome metric for **Elda, Anticipy or June** was established. Keep development status and concrete contributions instead.
- No newly verified usage/adoption figure for **DocuBridge/ModelMind, MoleculeAI, PromMatch, RelayPass or Open Water**. RelayPass remains a hackathon prototype with simulated services.
- No verified standalone personal 3MT award certificate/date in this pass. LinkedIn contains a claim, but dates across older awards/publication entries conflict; do not add a new award/date based on that profile alone.
- The public GitHub biography still describes an older role/product focus. Use the current owner-approved portfolio role (COO, Anticipation Labs) rather than importing its stale job title. No external profile was edited.
- Lifetime Instagram views, deduplicated cross-platform audience, unique 30-day reach, organic-only account views and social-to-product conversions remain unknown.
- Tejas Thind's reference-site figures are unrelated and must not be copied into this portfolio.

## Suggested concise copy

> I share what I'm building on Instagram and LinkedIn. My Instagram received 116k+ views from 4 November to 3 December 2026.

Alternatively use the social labels with small dated follower counts, but avoid crowding the page with both a follower dashboard and all project totals. Existing proof worth keeping: **40k+ Stellar learners**, **27k+ campaign cans**, **34 countries studied**, **national first-place team paper**. Link each number to its project or source and retain its attribution.
