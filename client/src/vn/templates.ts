import { caseStudyContent, type CaseStudyContent } from '../data/caseStudyContent.ts';
import { profile, moleculeProject } from '../data/profile.ts';
import { moreProjects } from '../components/editorial/notesContent.ts';
import { eldaWebsite, anticipationLabsWebsite, anticipyWebsite, anticipyNarrative, contributions, leadStories, anticipyStatus, connectorSteps } from '../components/portfolio-v4/content.ts';
import { socialMetadata } from '../lib/socialMetadata.ts';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL } from '../lib/siteMetadata.ts';
import { demoHtml } from './demos.ts';
import { icon } from './icons.ts';
import { invitation, life } from './life/story.ts';
import { githubBlock } from './github-signature.ts';
import { shoreline, signet, stamp } from './shore-art.ts';

export const legacyOceanHashes = ['voyage', 'descent', 'dive-surface', 'dive-connections', 'dive-fieldwork', 'dive-depth', 'dive-link-surface', 'dive-link-connections', 'dive-link-fieldwork', 'dive-link-depth'];
export const readingRoutes = ['/', '/life', '/open-water', ...caseStudyContent.map(s => `/case-studies/${s.slug}`)];
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const paras = (p: readonly string[]) => p.map(s => `<p>${esc(s)}</p>`).join('');
const href = (url: string, base: string) => url.startsWith('/') ? base + url.slice(1) : url;
const link = (url: string, label: string, base = '/') => `<a href="${esc(href(url, base))}"${url.startsWith('https:') ? ' target="_blank" rel="noreferrer"' : ''}>${esc(label)}${url.startsWith('https:') ? ' ' + icon('arrow-up-right') : ''}</a>`;
const socialLink = (platform: keyof typeof profile.socials) => `<a class="social-link" href="${esc(profile.socials[platform])}" target="_blank" rel="noreferrer">${icon(platform, 'vn-icon social-mark')} ${ { instagram: 'Instagram', linkedin: 'LinkedIn', github: 'GitHub' }[platform]} ${icon('arrow-up-right')}</a>`;
const caseLink = (slug: string, label: string, base: string, id = `read-${slug}`) => `<a class="case-link" id="${id}" href="${base}case-studies/${slug}">${esc(label)} ${icon('arrow-up-right')}</a>`;
const nav = (base: string, home: boolean) => `<a class="skip-link" href="#main">Skip to content</a><header class="vn-header vn-shell"><a class="wordmark" href="${base}" aria-label="Tejass Kaushik, home">${signet}</a><nav class="site-nav" aria-label="Primary"><a href="${home ? '' : base}#work">Work</a><a href="${home ? '' : base}#about">About</a><a href="${base}resume">Résumé</a><a href="${home ? '' : base}#contact">Contact</a></nav><button class="sound-toggle" type="button" data-sound-toggle aria-pressed="false" hidden>${icon('sound')}<span>Sound off</span></button></header>`;
const footer = (base: string) => `<footer class="site-footer vn-shell"><span>Tejass Kaushik</span><a href="${base}open-water">Open Water archive</a><button type="button" class="entry-replay" data-replay-entry hidden>Replay opening</button><a href="#top">Back to top ${icon('arrow-up')}</a></footer>`;
const controls = (opening: boolean) => `<div class="motion-slot"><div class="motion-controls" data-motion-controls hidden><button type="button" data-play="silent">${opening ? 'Replay opening' : 'Play the decisions'}</button><button type="button" data-play="sound">${opening ? 'Replay opening' : 'Play the decisions'} · with sound</button><button type="button" data-stop disabled>Stop</button></div><p class="motion-status" role="status" aria-live="polite"></p></div>`;

function signature() {
  return `<div class="signature" data-motion="decisions"><p class="status">Illustration · synthetic data. Navigation repair deployed.</p>${controls(false)}<div class="journeys" role="group" aria-label="Connection journey before and after the navigation repair">
    <div class="lane" data-lane="server"><span>Server</span><span class="track" aria-hidden="true"><span class="path-dot"></span></span><span>Success in both journeys</span></div>
    <div class="lane" data-lane="before"><span>Phone · before</span><span class="track pending" aria-hidden="true"><span class="path-dot"></span></span><span>Stuck at consent</span></div>
    <div class="lane" data-lane="after"><span>Phone · after</span><span class="track" aria-hidden="true"><span class="path-dot"></span></span><span>Provider sign-in reached</span></div></div>
    <p class="status">My contribution</p><ol class="decision-list"><li data-decision><span class="decision-mark" aria-hidden="true"></span><strong>01</strong>Prioritized the broken connection journey.</li><li data-decision><span class="decision-mark" aria-hidden="true"></span><strong>02</strong>Supplied observations from the phone.</li><li data-decision><span class="decision-mark" aria-hidden="true"></span><strong>03</strong>Required a complete browser test before release.</li></ol>
    <p class="credit">Implementation, investigation and review used Claude and Codex, building on the team’s existing foundations.</p></div>`;
}
function contact(base: string, film = false) {
  const playback = film ? '<button type="button" data-film-toggle hidden>Play film</button>' : '';
  return `<section class="contact" id="contact" aria-labelledby="contact-title"><p class="section-label">Contact</p><h2 id="contact-title">What are you building?</h2><p>${esc(profile.contact)}</p><div class="email-line"><a class="contact-email" href="mailto:${profile.email}">${profile.email} ${icon('arrow-up-right')}</a><button type="button" data-copy-email aria-label="Copy email address" title="Copy email address" hidden>${icon('copy')}${icon('check')}</button><span role="status" class="copy-status"></span></div><div class="contact-links">${socialLink('linkedin')} ${socialLink('instagram')} ${socialLink('github')} ${link(`${base}resume`, 'Résumé')} <a href="${base}Tejass-Kaushik-Resume.pdf" download>Download PDF</a></div><p class="status">${esc(profile.location)}</p>${playback}</section>`;
}
const imageFiles = { elda: 'elda-bracelet-concept.avif', anticipy: 'anticipy-desktop.webp', stellar: 'stellar-current.webp', research: 'research-evidence.svg', docubridge: 'docubridge.webp', soma: 'soma.webp' };
function artifact(study: CaseStudyContent, base: string) {
  const dimensions: Record<string, [number, number]> = { elda: [712, 368], anticipy: [1440, 960], stellar: [1440, 1000], research: [1200, 800], docubridge: [1791, 805], soma: [1230, 564] };
  const [w, h] = dimensions[study.imageAsset];
  return `<figure class="case-artifact ${study.imageAsset === 'elda' ? 'case-artifact--concept' : ''}"><img src="${base}portfolio/${imageFiles[study.imageAsset]}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(study.imageAlt)}"><figcaption>${esc(study.slug === 'elda' ? 'Concept image. Product in development. Anticipation Labs.' : study.imageCaption)} ${study.artifactSource ? link(study.artifactSource.href, study.artifactSource.label, base) : ''}</figcaption></figure>`;
}
const homeDescriptions: Record<string, string> = {
  elda: 'Software for a screenless bracelet, from the app to the hardware.',
  anticipy: 'Connected apps, private AI workflows, and prototype testing.',
  'stellar-learning': 'IB question generation and practice, plus improvements to AP lessons.',
  'global-health-research': 'Research, writing, and analysis in R for a study across 34 countries.',
  docubridge: 'A Python, Flask, and Pandas backend for spreadsheet analysis.',
  'soma-ai': 'Backend conversation paths and model integration for health education.',
};
function projectRow(study: CaseStudyContent, i: number, base: string) {
  const id = study.slug === 'elda' ? 'current-work' : `project-${study.slug}`;
  const linkId = study.slug === 'elda' ? 'read-elda-feature' : study.slug === 'anticipy' ? 'read-anticipy-feature' : `read-${study.slug}`;
  const status = study.slug === 'elda' ? 'In development · Anticipation Labs' : study.slug === 'anticipy' ? 'Earlier product · Paused prototype · Fellowship coming soon' : `${study.role} · ${study.status}`;
  const figures = study.slug === 'stellar-learning' ? '40,000+ learners · 80+ courses · 130+ volunteers — Stellar’s reported platform totals.'
    : study.slug === 'global-health-research' ? '34 countries studied · 1st nationally as a team.'
    : study.slug === 'soma-ai' ? '300+ people tried it — team-reported, before the project closed.' : '';
  return `<article class="project-row" id="${id}">${stamp(base, study.imageAsset, i)}<div class="project-copy"><h3>${esc(study.title)}</h3><p>${esc(homeDescriptions[study.slug])}</p><small>${esc(status)}</small>${figures ? `<p class="project-evidence">${esc(figures)}</p>` : ''}</div><a class="project-open" id="${linkId}" href="${base}case-studies/${study.slug}" aria-label="Read the ${esc(study.title)} case">${icon('arrow-up-right')}</a></article>`;
}
function home(base: string) {
  const smaller = moreProjects.filter(p => !['docubridge', 'soma-ai', 'open-water'].includes(p.id));
  return `${nav(base, true)}
  <main class="home-page" id="main">
    <div class="shoreline">${shoreline(base)}
      <section class="opening vn-shell" aria-label="Introduction">
        <p class="eyebrow">Tejass Kaushik <span aria-hidden="true">/</span> Ontario, Canada</p>
        <h1 class="identity" tabindex="-1">Hey, I’m <em>Tejass.</em></h1>
        <div class="intro-copy">
          <p>I’m COO at ${link(anticipationLabsWebsite, 'Anticipation Labs')}. We’re building ${link(eldaWebsite, 'Elda')}, a screenless bracelet in development for older adults.</p>
          <p>I develop software for hardware–software integration. I also visit care homes, talk to older adults and caregivers, and test what we build.</p>
          <p>I was CTO at ${caseLink('stellar-learning', 'Stellar Learning', base, 'intro-stellar')}. I study Computer Science at Western with Ivey AEO.</p>
          <p>I’m also an aspiring content creator. I share startup stories on ${socialLink('instagram')} and what I’m building on ${socialLink('linkedin')}.</p>
        </div>
        <div class="intro-links"><a href="#work">Explore my work ${icon('arrow-down')}</a><a href="mailto:${profile.email}">Say hello ${icon('arrow-up-right')}</a>${socialLink('github')}</div>
      </section>
    </div>
    <div class="vn-shell reading">
  <section id="work" class="work-section" aria-labelledby="work-heading"><div class="section-heading"><h2 id="work-heading">Selected work</h2><span>Software, hardware & a little research</span></div>${caseStudyContent.map((study, i) => projectRow(study, i, base)).join('')}</section>
  <details class="more-work"><summary>A few things I built along the way <span aria-hidden="true">+</span></summary><div class="smaller-work"><article><h3>${link(moleculeProject.href, moleculeProject.title)}</h3><p>${esc(moleculeProject.description)}</p><p class="status">${link(moleculeProject.sourceHref, 'View code')}</p></article>${smaller.map(p => `<article><h3>${link(p.href, p.title, base)}</h3><p>${esc(p.body)}</p><p class="status">${esc(p.stage)}</p></article>`).join('')}</div></details>
  ${githubBlock()}
  <section class="about" id="about" aria-labelledby="about-title"><div><p class="section-label">About</p><h2 id="about-title">A little about me.</h2><p>${esc(profile.about[1])}</p><p>${esc(profile.about[2])}</p><p>I love boats, so I built an ocean for an earlier version of this site. You can still drive the yacht, dive at two reefs and meet Dakota, a dolphin who identifies as a shark.</p><div class="social-evidence" id="creator-stats"><h3>Where I post</h3><p>${socialLink('instagram')} <strong>267,935</strong> views · <strong>1,789</strong> followers</p><p>${socialLink('linkedin')} <strong>13,850</strong> impressions · <strong>1,640</strong> followers</p><details class="stat-note"><summary>90-day stats · checked 4 December 2026</summary><p>Instagram’s 90-day window excludes 4 December. LinkedIn covers 6 September to 4 December. Both count repeat displays, and Instagram includes ads. Follower counts are as of 4 December.</p></details></div><div id="ocean">${legacyOceanHashes.map(id => `<span id="${id}"></span>`).join('')}</div></div><div class="about-keepsake"><figure><span class="portrait-image"><img src="${base}portfolio/portrait-tejass.jpeg" width="420" height="336" loading="lazy" decoding="async" alt="Tejass behind his sticker-covered laptop, photographed in black and white."></span><figcaption>Tejass, behind the stickers.</figcaption></figure>${invitation(base)}</div></section>
  <a class="ocean-invite" href="${base}open-water">
    <img src="${base}portfolio/open-water-poster.webp" width="1600" height="900" alt="" loading="lazy" decoding="async">
    <span><small>From the archive</small>Open Water</span><span>Take the helm ${icon('arrow-up-right')}</span>
  </a>
  ${contact(base, true)}</div></main>${footer(base)}`;
}
function anticipyCase(base: string) {
  return `<section id="context"><h2>A wearable has to follow through.</h2><p>${esc(anticipyNarrative.context)}</p></section><section id="contribution"><h2>My contribution.</h2><div class="part-notes"><p>${esc(anticipyNarrative.personal)}</p></div><p>${esc(anticipyNarrative.assistance)}</p><p>${esc(anticipyNarrative.team)}</p></section>
  ${leadStories.map((s, i) => `<section id="${s.id}"><p class="section-label">${s.number} / ${s.category}</p><h2>${esc(s.title)}</h2><p>${esc(s.intro)}</p>${i === 0 ? `<p>${esc(s.role)}</p>${signature()}` : `<div class="part-notes"><strong>My contribution</strong><p>${esc(s.role)}</p></div>`}<h3>The decision</h3><p>${esc(s.decision)}</p>${i === 0 ? `<details><summary>Consent and retry behavior</summary>${connectorSteps.map(step => `<h4>${esc(step.label)}</h4><p>${esc(step.body)}</p>`).join('')}</details>` : demoHtml(i === 1 ? 'private' : 'privacy', base)}<h3>Result · ${esc(s.status)}</h3><p>${esc(s.outcome)}${i === 0 ? ' The later Gmail task is my own reported test.' : ''}</p><p class="credit">${esc(s.limit)}</p></section>`).join('')}
  <section id="outcome"><h2>Different kinds of evidence.</h2><p>${esc(anticipyNarrative.statusSummary)}</p><dl class="case-facts">${anticipyStatus.map(s => `<div><dt>${esc(s.title)}</dt><dd>${esc(s.result)}</dd></div>`).join('')}</dl><p>${esc(anticipyNarrative.evidence)}</p></section>
  <section class="contribution-index" id="contribution-index"><h2>All twelve contributions.</h2><p>The details below separate my role, the decision and what was actually checked. Claude and Codex contributed implementation, investigation and review on the team’s existing foundations.</p>${contributions.map(c => `<details id="contribution-${c.id}"><summary><span>${c.id} / ${esc(c.title)}</span><span class="status">${esc(c.status)}</span></summary><dl><dt>Problem</dt><dd>${esc(c.problem)}</dd><dt>My contribution</dt><dd class="part-notes">${esc(c.part)}</dd><dt>Decision</dt><dd>${esc(c.decision)}</dd><dt>Result</dt><dd>${esc(c.result)}</dd></dl></details>`).join('')}</section>
  <section id="fellowship"><h2>Fellowship coming soon.</h2><p>I helped prepare the recruiting website and application flow. It has not been fully published.</p></section>
  <section id="lesson"><h2>What I learned.</h2><p>${esc(anticipyNarrative.personalLesson)}</p><p>${esc(anticipyNarrative.company)} Investor introductions are my own reported contribution, not a funding claim.</p></section>`;
}
function casePage(study: CaseStudyContent, base: string) {
  const index = caseStudyContent.indexOf(study);
  const next = caseStudyContent[(index + 1) % caseStudyContent.length];
  const content = study.slug === 'anticipy' ? anticipyCase(base) : `<section id="context"><h2>${esc(study.sections[0].heading)}</h2>${paras(study.sections[0].body)}</section><section id="contribution"><h2>My contribution.</h2><div class="part-notes"><ul>${study.contributions.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div><p class="credit">${esc(study.teamContext)}</p>${study.slug === 'global-health-research' ? '<p>I used AI tools to help with research and to learn R while working through the analysis.</p>' : ''}</section><section id="decision"><p class="section-label">${esc(study.decision.label)}</p><h2>${esc(study.decision.title)}</h2>${paras(study.decision.body)}${study.slug === 'docubridge' ? demoHtml('workbench', base) : ''}${study.decision.source ? `<p>${link(study.decision.source, 'Explore this work', base)}</p>` : ''}</section><section id="outcome">${study.sections.slice(1).map(s => `<h2>${esc(s.heading)}</h2>${paras(s.body)}`).join('')}${study.metrics.length ? `<dl class="case-facts">${study.metrics.map(m => `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join('')}</dl>` : ''}${study.evidenceNote ? `<p class="credit">${esc(study.evidenceNote)}</p>` : ''}</section>${study.lesson ? `<section id="lesson"><h2>What I’d change.</h2><p>${esc(study.lesson)}</p></section>` : ''}`;
  return `${nav(base, false)}<main class="vn-shell reading case-page" id="main"><header class="case-header"><a href="${base}#work">← All projects</a>
    <div class="case-cover"><div><p class="section-label">${esc(study.kicker.replace(/^\d+ \/ /, ''))} · ${esc(study.status)}</p><h1>${esc(study.title)}</h1><p class="case-intro">${esc(study.thesis)}</p></div>${stamp(base, study.imageAsset, index, true)}</div><dl class="case-facts"><div><dt>My role</dt><dd>${esc(study.role)}</dd></div><div><dt>Period</dt><dd>${esc(study.period)}</dd></div><div><dt>Focus</dt><dd>${esc(study.stack.join(' / '))}</dd></div></dl><p class="case-summary">${esc(study.summary)}</p></header>${artifact(study, base)}<div class="case-layout"><aside class="case-index"><p>In this case</p><nav aria-label="On this page"><a href="#context">Context</a><a href="#contribution">My contribution</a><a href="#${study.slug === 'anticipy' ? 'connector-journey' : 'decision'}">Decisions</a><a href="#outcome">Result</a>${study.lesson ? '<a href="#lesson">What I learned</a>' : ''}<a href="#sources">Sources</a></nav></aside><article class="case-prose">${content}<section id="sources"><h2>Explore the project.</h2><ul class="source-list">${study.links.map(l => `<li>${link(l.href, l.label, base)}${l.note ? `<p>${esc(l.note)}</p>` : ''}</li>`).join('')}</ul></section></article></div><nav class="next-case" aria-label="More work"><a href="${base}#work">← All projects</a>${caseLink(next.slug, `Next · ${next.title}`, base)}</nav>${contact(base)}</main>${footer(base)}`;
}
function archive(base: string) {
  return `${nav(base, false)}<main class="vn-shell reading" id="main"><header class="case-header archive-intro"><p class="section-label">Optional / An earlier portfolio experiment</p><h1>Open Water.</h1><p class="case-intro">I love boats. So I built an ocean.</p><p>${esc(profile.ocean)}</p><p class="status">The world loads only when you launch it. Leaving for a case study may restart your voyage when you return.</p></header><figure class="archive-poster"><img src="${base}portfolio/open-water-poster.webp" width="1600" height="900" alt="A white superyacht on turquoise water, with islands and a lighthouse on the horizon." loading="lazy"><figcaption>Superyacht, reefs, races and a very confident dolphin.</figcaption></figure><div class="archive-controls"><button id="launch-ocean" type="button" hidden>Launch Open Water</button><p id="archive-status" role="status" aria-live="polite">The field guide below works without JavaScript or WebGL.</p><a href="${base}#work">Return to the work</a></div><div id="ocean-root"></div><details class="field-guide" open><summary>The field guide</summary><p>Captain the yacht or launch the tender for races and ramps. Dive into Crown Reef or Driftwall and swim through Blue Cathedral and Lantern Grotto. Meet Dakota, try swimming as a fish, or follow the scenic scroll dive.</p><p>The world, instruments and challenges are fictional. Motion, sound and activities are optional. Keep reading any project without playing.</p><nav aria-label="Field guide projects"><ul>${caseStudyContent.map(s => `<li>${link(`/case-studies/${s.slug}`, s.title, base)} — ${esc(s.role)} · ${esc(s.status)}</li>`).join('')}</ul></nav></details><details class="field-guide"><summary>Art and source credits</summary><p>The yacht, tender, Nemo, Dory, reefs and caves are original Open Water art created with Codex and Claude assistance. Wildlife uses adapted Quaternius Animated Fish meshes, licensed CC0.</p><ul><li>${link('https://quaternius.com/packs/animatedfish.html', 'Quaternius Animated Fish')}</li><li>${link(`${base}assets/open-water-v3/WILDLIFE-CREDITS.md`, 'Wildlife adaptation notes')}</li><li>${link(`${base}assets/open-water-v3/YACHT-LOD-CREDITS.md`, 'Earlier yacht asset attribution')}</li><li>${link(`${base}assets/open-water-v5/CREDITS.md`, 'Scenic descent film and license')}</li></ul><p>Underwater film by JUN HO LEE via Pexels, edited with Higgsfield Katana. Scroll animation uses Motion.</p></details></main>${footer(base)}`;
}
export function renderPage(route: string, base = '/') {
  const study = caseStudyContent.find(s => route === `/case-studies/${s.slug}`);
  const known = readingRoutes.includes(route);
  const title = route === '/' ? DEFAULT_TITLE : route === '/life' ? 'Off the clock — Tejass Kaushik' : route === '/open-water' ? 'Open Water — Tejass Kaushik' : study ? `${study.title} | Tejass Kaushik` : 'Page not found | Tejass Kaushik';
  const description = route === '/life' || study ? socialMetadata(route).description : route === '/open-water' ? 'Open Water, an optional yacht and underwater exploration project by Tejass Kaushik.' : DEFAULT_DESCRIPTION;
  const body = route === '/' ? home(base) : route === '/life' ? nav(base, false) + life(base) + footer(base) : route === '/open-water' ? archive(base) : study ? casePage(study, base) : `${nav(base, false)}<main class="vn-shell case-header" id="main"><p class="section-label">404</p><h1>This page could not be found.</h1><p>The work is still here.</p><a href="${base}#work">See the work →</a></main>${footer(base)}`;
  return { body, title, description, route: known ? route : '/404', known };
}
export function renderDocument(template: string, route: string, base = '/') {
  const page = renderPage(route, base);
  const social = socialMetadata(route);
  const canonical = SITE_URL + page.route;
  const values: Record<string, string> = { description: page.description, 'og:title': page.title, 'twitter:title': page.title, 'og:description': page.description, 'twitter:description': page.description, 'og:url': canonical, 'og:type': route.startsWith('/case-studies/') ? 'article' : 'website', 'og:image': social.image, 'twitter:image': social.image, 'og:image:alt': social.alt, 'twitter:image:alt': social.alt, robots: page.known ? 'index, follow' : 'noindex, follow' };
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(page.title)}</title>`).replace('<!--vn-content-->', page.body).replace(/(<link rel="canonical" href=")[^"]+/, `$1${canonical}`);
  if (route === '/life') html = html.replace('</head>', `<link rel="stylesheet" href="${base}portfolio/life/style.css">
<link rel="preload" as="fetch" crossorigin media="(scripting: enabled)" href="${base}portfolio/life/land.bin"></head>`);
  for (const [name, value] of Object.entries(values)) html = html.replace(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*`), `$1${esc(value)}`);
  const json = { '@context': 'https://schema.org', '@graph': [{ '@type': 'Person', '@id': SITE_URL + '/#person', name: profile.name, url: SITE_URL + '/', jobTitle: 'Chief Operating Officer', email: `mailto:${profile.email}`, address: { '@type': 'PostalAddress', addressRegion: 'Ontario', addressCountry: 'CA' }, affiliation: { '@type': 'CollegeOrUniversity', name: 'Western University' }, worksFor: { '@type': 'Organization', name: 'Anticipation Labs' }, sameAs: [profile.socials.github, profile.socials.linkedin] }, { '@type': route === '/' ? 'ProfilePage' : 'WebPage', '@id': canonical, url: canonical, name: page.title, description: page.description, mainEntity: { '@id': SITE_URL + '/#person' } }] };
  return html.replace('<!--vn-schema-->', `<script type="application/ld+json">${JSON.stringify(json).replace(/</g, '\\u003c')}</script>`);
}
