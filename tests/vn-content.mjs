/** Canonical source checks. Built output and real browser behavior have separate suites. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { renderDocument, renderPage, readingRoutes, legacyOceanHashes } from '../client/src/vn/templates.ts';
import { caseStudyContent } from '../client/src/data/caseStudyContent.ts';
import { leadStories, contributions, anticipyNarrative } from '../client/src/components/portfolio-v4/content.ts';
import { profile } from '../client/src/data/profile.ts';
import { socialMetadata } from '../client/src/lib/socialMetadata.ts';
import { SITE_URL } from '../client/src/lib/siteMetadata.ts';

const template = await readFile(new URL('../client/index.html', import.meta.url), 'utf8');
const esc = text => text.replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
const ids = html => [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
for (const base of ['/', '/portfolio/']) {
  const home = renderDocument(template.replaceAll('%BASE_URL%', base), '/', base);
  const homeIds = new Set(ids(home));
  for (const route of readingRoutes) {
    const html = renderDocument(template.replaceAll('%BASE_URL%', base), route, base);
    const page = renderPage(route, base);
    assert.equal(page.known, true, route);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${route}: one primary heading`);
    assert.equal((html.match(/<main\b/g) || []).length, 1, `${route}: one reading landmark`);
    assert.equal(ids(html).length, new Set(ids(html)).size, `${route}: unique IDs`);
    assert.ok(html.includes(`<title>${esc(page.title)}</title>`));
    assert.ok(html.includes(`<meta name="description" content="${esc(page.description)}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${route}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}${route}">`));
    assert.ok(html.includes(`<meta property="og:image" content="${socialMetadata(route).image}">`));
    assert.doesNotMatch(html, /<!--vn-(?:content|schema)-->/, `${route}: no unresolved canonical marker`);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const person = schema['@graph'].find(item => item['@type'] === 'Person');
    assert.equal(person.name, profile.name);
    assert.equal(person.email, `mailto:${profile.email}`);
    assert.equal(person.jobTitle, 'Chief Operating Officer');
    assert.deepEqual(person.sameAs, [profile.socials.github, profile.socials.linkedin]);
    for (const item of ['Work','About','Résumé','Contact']) assert.match(html, new RegExp(`>${item}</a>`), `${route}: ${item} navigation`);
    const localIds = new Set(ids(html));
    for (const [, target] of html.matchAll(/href="([^"]*)"/g)) {
      if (target.startsWith('#')) assert.ok(localIds.has(target.slice(1)), `${route}: dangling local link ${target}`);
      else if (target.startsWith(`${base}#`)) assert.ok(homeIds.has(target.slice(base.length + 1)), `${route}: dangling home link ${target}`);
    }
    for (const controls of html.matchAll(/<div class="motion-controls"([^>]*)>/g)) assert.match(controls[1], /\bhidden\b/, `${route}: no inert motion controls without JS`);
    assert.doesNotMatch(html, /id="root"/, `${route}: no React reading replacement root`);
  }
  for (const study of caseStudyContent) assert.ok(home.includes(`href="${base}case-studies/${study.slug}"`), `${study.slug}: direct case link`);
  for (const fragment of legacyOceanHashes) assert.ok(homeIds.has(fragment), `${fragment}: no-JS legacy archive anchor`);
  assert.match(home, /I develop software for hardware–software integration/);
  assert.match(home, /Fellowship coming soon/);
  const elda = renderPage('/case-studies/elda', base).body;
  assert.match(elda, /software for (?:the )?hardware–software integration/);
  assert.match(elda, /Product in development/);
  const anticipy = renderPage('/case-studies/anticipy', base).body;
  assert.ok(anticipy.includes(esc(anticipyNarrative.assistance)));
  assert.equal((anticipy.match(/<details id="contribution-C\d+"/g) || []).length, 12);
  for (const story of leadStories) for (const field of ['role','status','outcome','limit']) assert.ok(anticipy.includes(esc(story[field])), `${story.id}: ${field}`);
  for (const contribution of contributions) {
    const record = anticipy.match(new RegExp(`<details id="contribution-${contribution.id}">([\\s\\S]*?)</details>`))?.[1];
    assert.ok(record);
    for (const field of ['title','problem','part','decision','result','status']) assert.ok(record.includes(esc(contribution[field])), `${contribution.id}: ${field}`);
  }
  assert.equal((anticipy.match(/data-demo="private"/g) || []).length, 1);
  assert.equal((anticipy.match(/data-demo="privacy"/g) || []).length, 1);
  assert.equal((renderPage('/case-studies/docubridge', base).body.match(/data-demo="workbench"/g) || []).length, 1);
  const archive = renderPage('/open-water', base).body;
  assert.match(archive, /id="launch-ocean" type="button" hidden/);
  assert.match(archive, /id="ocean-root"><\/div>/);
  assert.match(archive, /Art and source credits/);
  const missing = renderDocument(template.replaceAll('%BASE_URL%', base), '/does-not-exist', base);
  assert.match(missing, /<meta name="robots" content="noindex, follow">/);
  assert.match(missing, /This page could not be found/);
}
const early = await readFile(new URL('../client/public/vn-early.js', import.meta.url), 'utf8');
for (const base of ['/', '/portfolio/']) {
  for (const [pathname, hash, blocked, expected] of [[base, '', false, true], [`${base}index.html`, '#top', false, true], [`${base}case-studies/elda`, '', false, false], [base, '#work', false, false], [base, '', true, false]]) {
    const document = { currentScript: { src: `https://example.com${base}vn-early.js` }, documentElement: { dataset: {} }, addEventListener() {}, referrer: '' };
    runInNewContext(early, { document, URL, location: { pathname, hash, origin: 'https://example.com' }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { if (blocked) throw Error('Storage blocked'); }, setItem() {} }, addEventListener() {} });
    assert.equal(document.documentElement.dataset.opening === 'eligible', expected, `opening eligibility: ${pathname}${hash}, blocked=${blocked}`);
  }
}
console.log('PASS canonical source: six cases, twelve contribution accounts, attribution and limits, metadata, unique IDs, working anchors, both base paths, static demos, archive gate, opening eligibility and 404');
