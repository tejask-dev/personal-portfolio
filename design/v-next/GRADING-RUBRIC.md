# Grading and rejection rules

Written by Codex before reviewing the team's final proposal. This is a design/implementation brief, not a scored finished website.

## Score the built experience with this rubric

| Category | Weight | What earns the points | Evidence required |
|---|---:|---|---|
| Professional clarity | 20 | Identity/current role understood in 10 seconds; Elda, personal contribution and Contact easy to locate; no navigation lesson | Five unfamiliar visitors, timed task notes, desktop/mobile |
| Originality that belongs to Tejass | 20 | A recognizable compositional device and meaningful project interaction; no borrowed personal identity; actual decisions/artifacts supply character | Remove name/logo and compare to references; review real artifacts and rationale |
| Typography and composition | 15 | Excellent real-text line breaks, rhythm, readable cases, consistent optical alignment, strong still image | Actual 320/390/768/1440/1920 views, 200–400% zoom, font-failure view |
| Motion and sound craft | 15 | Clear cause/effect, deliberate staging, fast interruption, one focal action at a time; opening sound is intentional and optional | 60fps capture plus frame timing, keyboard/touch/repeat/skip/hidden-tab/audio-rejection tests; listened sound on speakers/headphones |
| Content integrity | 10 | Specific personal contributions, team/AI credit, honest evidence levels/status, functioning work links | Claim/source matrix plus static/runtime/resume/metadata parity scan |
| Accessibility | 10 | Same content and controls without hover, sound, motion or JavaScript; good focus/targets/contrast | Automated scan plus keyboard/screen-reader/touch/manual reduced-motion tests |
| Performance and resilience | 10 | Immediate readable HTML; no heavy scene on landing; stable fonts/layout; broken optional assets do not break work access | Cold load and repeated interaction traces on named hardware/network, route/failure checks |

**Ship target: at least 85/100, no category below 70% of its points, and all gates below pass.** This is a proposed internal quality bar, not an external ranking, guarantee of originality, or claim about admissions outcomes.

## Gates that points cannot compensate for

- Incorrect or invented personal achievement, current status or attribution.
- Work navigation bypasses Elda, dead case/resume/contact links, or lost published route without a compatibility decision.
- A loader, mode selector, audio prompt or animation blocks Work/Contact.
- Mandatory hover, drag, precision pointer, sound, WebGL, or timed action.
- Audible autoplay without a sound-specific gesture; no immediately reachable stop control.
- Main prose hidden when JavaScript, animation or font loading fails.
- Text contrast below applicable WCAG AA, keyboard trap, lost focus, inaccessible interactive state.
- Broken static/runtime parity or substantial mount flash.
- Initial load imports/fetches ocean/Three assets without explicit archive activation.
- Unlicensed asset use, private evidence in output, or weakened CSP to imitate a reference.

## What can be graded at planning time

Grade each requirement as **specified**, **missing**, or **conflicting**. Do not score unbuilt visual quality.

1. One selected direction and two rejected alternatives with reasons.
2. Specific connection between the signature device and Tejass's work.
3. Desktop/mobile layouts, including the actual first viewport.
4. Type roles, exact weights/sizes/leading, fallback and licensing.
5. Color roles, contrast and states.
6. Opening timeline and early-exit behavior.
7. Audio gesture, cues, mute, failure and cleanup.
8. Interaction grammar: trigger, response, interruption, touch/keyboard equivalent.
9. Normal scrolling and direct professional navigation.
10. Case structure and two concrete project-story examples.
11. All six existing case paths, resume and compatibility treatment.
12. Public claim provenance, source status and attribution preservation.
13. Static/runtime markup strategy.
14. Existing-stack implementation and file ownership.
15. Motion preference policy from first paint.
16. Font/media/error/no-JS recovery.
17. Explicit performance budgets and measurements.
18. Scoped asset production/license checklist.
19. Milestones with dependencies and acceptance tests.
20. Independent critique and documented revisions.
21. Native Claude models/agents/skills honestly recorded.
22. Known limitations and remaining content/assets identified.

A specification can pass all 22 and still produce an ordinary website. The first implementation gate is therefore one **real-content, desktop-and-mobile visual slice**, reviewed in static, animated and reduced-motion forms before wider buildout.

## Independent review method

Reviewer receives the drafts and this rubric. They must name at least three ways the concept could fail, identify any reference dependence, attempt to trace a 30-second visitor route, inspect touch and silent behavior, and flag contradictory numbers or rules. An untestable promise is a gap. Lead records accepted fixes, rejected suggestions with reasons, and remaining implementation gates.

Human check after implementation: ask five people unfamiliar with the project (a mix of builders and hiring/admissions readers) to describe what Tejass does, open his current work, identify one personal contribution and reach Contact. At least four should complete each clarity task without explanation. This is formative usability evidence only; five people is not a statistical conversion study.
