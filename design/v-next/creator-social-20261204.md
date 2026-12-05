# Creator links and native dashboard snapshot — 4 December 2026

The owner asked for recognizable social icons, a creator paragraph in the
introduction, and figures read from the actual Instagram professional dashboard
and LinkedIn analytics. This is a local portfolio update, not publication.

## Verified source and scope

Codex inspected the signed-in browser UI on 4 December 2026. Only the owner's
profile and account-level analytics were used. No account settings, posts,
messages or recruitment records were changed. These are platform-reported
figures, not independently audited audience counts.

| Platform | Metric | Native UI value | Reporting window |
| --- | --- | ---: | --- |
| Instagram | Views | 267,935 | Last 90 days, as checked 4 Dec 2026; the native info dialog explicitly excludes today's date |
| Instagram | Total followers | 1,789 | Current dashboard/profile, checked 4 Dec 2026 |
| Instagram | Viewers | 55,592 | Same 90-day dashboard; estimated Meta accounts; not used in the portfolio |
| Instagram | Interactions | 7,747 | Same 90-day dashboard; not used in the portfolio |
| LinkedIn | Impressions | 13,850 | 6 Sep–4 Dec 2026, 90 daily chart points, UTC |
| LinkedIn | Followers | 1,640 | Current profile, checked 4 Dec 2026 |
| LinkedIn | Members reached | 4,064 | Same 90-day dashboard; not used in the portfolio |

Instagram: [owner profile](https://www.instagram.com/tejass_kaushik007/) and
[native insights](https://www.instagram.com/accounts/insights/?timeframe=90).
LinkedIn: [owner profile](https://www.linkedin.com/in/tejasskaushik/) and
[creator analytics](https://www.linkedin.com/analytics/creator/content/).
Analytics links require account access; the shipped page links to the public
profiles only.

Instagram defines views as times content was played or displayed, including
reels, posts, stories, videos, live videos and ads. Repeated displays count;
views are not unique people or an organic-only metric. LinkedIn impressions
are kept separate from members reached. Never add the two platforms' totals
into a unique audience, or relabel these windows as lifetime totals.

The Instagram dropdown initially changed its label and URL while retaining
the old 30-day figures. Reloading the 90-day URL produced the settled totals
above. The superseded 30-day snapshot was 130,590 views and 3,122 interactions.
The native Instagram UI did not expose explicit calendar endpoints, so the
portfolio keeps the observed 90-day/excludes-today wording and check date.

This replaces the homepage's older Metricool snapshots documented in
`reference-rebuild-SOCIAL-EVIDENCE.md`. Different windows/providers and later
follower observations must not be silently blended.

## Implementation

- Added the owner's requested aspiring-content-creator identity to the intro,
  with inline Instagram and LinkedIn links. Public posts support the brief
  startup-story/building description; no inferred sponsorship or conversion.
- Reused the static SVG helper with Instagram, LinkedIn and GitHub paths from
  the already installed `lucide-react` 0.453.0. Existing ISC/Feather MIT license
  notices remain at `public/licenses/lucide.txt`; no new dependency.
- Visible platform names remain, SVGs are decorative, and `vn-icon` is retained
  so icons follow the existing pixel-to-text reveal. The existing reveal
  automatically includes the fourth paragraph; its controller is unchanged.
- Removed the duplicate social row from the intro and placed GitHub beside the
  work/contact actions. Social marks also appear in About and shared contact
  links on all six reading cases. The action row wraps on narrow phones.
- About carries two compact metric rows and their exact window limitations.
  No embedded social SDK, live counter, additional tracking or remote icon font.

Verification and visual review are recorded in `design/REVIEW.md`.
