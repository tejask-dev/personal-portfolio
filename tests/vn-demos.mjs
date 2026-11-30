import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { demoHtml } from '../client/src/vn/demos.ts';
import { illustrativeBrief, illustrativeNote } from '../client/src/components/portfolio-v4/content.ts';
import { docuBridgeStages, illustrativeWorksheets } from '../client/src/data/docuBridgeWalkthrough.ts';

const briefHtml = demoHtml('private');
assert.ok(briefHtml.includes(illustrativeNote));
for (const line of illustrativeBrief) assert.ok(briefHtml.includes(line.source));
assert.match(briefHtml, /data-demo-controls hidden/);
const privacyHtml = demoHtml('privacy');
assert.match(privacyHtml, /FAKE-SAMPLE-ONLY/);
assert.match(privacyHtml, /\[value withheld\]/);
const workbookHtml = demoHtml('workbench');
for (const sample of Object.values(illustrativeWorksheets)) assert.ok(workbookHtml.includes(sample.answer));
for (const stage of docuBridgeStages) assert.ok(workbookHtml.includes(`#${stage.lines}`));
assert.equal((workbookHtml.match(/data-stage-panel=/g) || []).length, 5);
assert.equal((workbookHtml.match(/data-worksheet=/g) || []).length, 2);
console.log('PASS canonical demo markup: source citations, five source-linked stages, both worksheets and privacy states');

const base = process.env.QA_URL;
if (!base) {
  console.log('Browser verification skipped: set QA_URL to the new production preview. Static assertions only.');
  process.exit(0);
}
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const context = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (['xhr','fetch'].includes(request.resourceType()) && !new URL(request.url()).pathname.startsWith('/_vercel/insights/')) requests.push(request.url());
  });
  await page.goto(`${base}/case-studies/anticipy`);
  const brief = page.locator('[data-demo="private"]');
  await brief.locator('[data-demo-controls]').waitFor({state:'visible'});
  const consent = brief.getByRole('checkbox');
  const prepare = brief.getByRole('button',{name:'Prepare example',exact:true});
  const output = brief.locator('[data-brief-output]');
  assert.equal(await prepare.isDisabled(), true);
  assert.equal(await output.isVisible(), false);
  await consent.focus();
  await page.keyboard.press('Space');
  await prepare.click();
  assert.equal(await output.isVisible(), true);
  assert.match(await brief.locator('[data-spending]').innerText(), /No model was called and no real spend occurred/);
  await brief.getByRole('button',{name:'Source 2',exact:true}).click();
  assert.equal(await brief.locator('[data-source="1"]').innerText(), 'Mira owns the draft.');
  assert.equal(await brief.locator('[data-source="1"]').isVisible(), true);
  await consent.uncheck();
  assert.equal(await output.isVisible(), false);
  assert.equal(await prepare.isDisabled(), true);
  await consent.check();
  await prepare.click();
  assert.equal(await brief.locator('[data-source="1"]').isVisible(), false);
  await brief.getByRole('button',{name:'Cancel and clear result',exact:true}).click();
  assert.equal(await output.isVisible(), false);
  assert.equal(await prepare.evaluate(element => element === document.activeElement), true);
  await prepare.click();
  await brief.getByRole('button',{name:'Delete prepared example',exact:true}).click();
  assert.equal(await consent.isChecked(), false);
  assert.equal(await output.isVisible(), false);
  assert.equal(await consent.evaluate(element => element === document.activeElement), true);
  await consent.check();
  await prepare.click();
  await brief.getByRole('button',{name:'Reset walkthrough',exact:true}).click();
  assert.equal(await consent.isChecked(), false);
  assert.equal(await output.isVisible(), false);

  const privacy = page.locator('[data-demo="privacy"]');
  assert.equal(await privacy.locator('[data-privacy-panel="page"]').isVisible(), true);
  await privacy.getByRole('button',{name:'The outgoing information',exact:true}).click();
  assert.equal(await privacy.locator('[data-privacy-panel="page"]').isVisible(), false);
  assert.equal(await privacy.locator('[data-privacy-panel="payload"]').isVisible(), true);
  assert.doesNotMatch(await privacy.locator('[data-privacy-panel="payload"]').innerText(), /FAKE-SAMPLE-ONLY/);
  await privacy.getByRole('button',{name:'The sample page',exact:true}).click();
  assert.equal(await privacy.locator('[data-privacy-panel="page"]').isVisible(), true);

  await page.goto(`${base}/case-studies/docubridge`);
  const workbench = page.locator('[data-demo="workbench"]');
  await workbench.locator('[data-stage="3"]').click();
  await workbench.getByRole('button',{name:'Which month has the highest revenue?',exact:true}).click();
  assert.match(await workbench.locator('[data-answer]').innerText(), /February: 150/);
  await workbench.getByLabel('Invented workbook').selectOption('Operations');
  assert.doesNotMatch(await workbench.locator('[data-answer]').innerText(), /February: 150/);
  assert.equal(await workbench.locator('[data-worksheet="Revenue"]').isVisible(), false);
  await workbench.getByRole('button',{name:'Which month has the most resolved tickets?',exact:true}).click();
  assert.match(await workbench.locator('[data-answer]').innerText(), /March: 36/);
  await workbench.getByRole('button',{name:'Reset walkthrough',exact:true}).click();
  assert.equal(await workbench.getByLabel('Invented workbook').inputValue(), 'Revenue');
  assert.equal(await workbench.locator('[data-stage="0"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await workbench.locator('[data-question-controls]').isVisible(), false);
  assert.doesNotMatch(await workbench.locator('[data-answer]').textContent(), /March: 36/);

  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: no page overflow`);
    const axe = await new AxeBuilder({page}).include('[data-demo="workbench"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    assert.deepEqual(axe.violations.map(issue => ({id:issue.id,nodes:issue.nodes.map(node => node.target)})), [], `${width}: workbench accessibility`);
  }
  await page.goto(`${base}/case-studies/anticipy`);
  const axe = await new AxeBuilder({page}).include('[data-demo]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  assert.deepEqual(axe.violations.map(issue => ({id:issue.id,nodes:issue.nodes.map(node => node.target)})), [], 'Anticipy demos accessibility');
  assert.deepEqual(requests, [], 'No demo fetch/XHR or company-service calls');
  assert.deepEqual(errors, [], 'No browser exceptions');

  const noJs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const staticPage = await noJs.newPage();
  await staticPage.goto(`${base}/case-studies/anticipy`);
  assert.equal(await staticPage.locator('[data-demo="private"] [data-brief-output]').isVisible(), true);
  assert.equal(await staticPage.locator('[data-privacy-panel="page"]').isVisible(), true);
  assert.equal(await staticPage.locator('[data-privacy-panel="payload"]').isVisible(), true);
  assert.equal(await staticPage.locator('[data-demo-controls]:visible').count(), 0);
  await staticPage.goto(`${base}/case-studies/docubridge`);
  assert.equal(await staticPage.locator('[data-stage-panel]:visible').count(), 5);
  assert.equal(await staticPage.locator('[data-worksheet]:visible').count(), 2);
  assert.match(await staticPage.locator('[data-demo="workbench"]').innerText(), /February: 150/);
  assert.match(await staticPage.locator('[data-demo="workbench"]').innerText(), /March: 36/);
  console.log('PASS browser demos: consent, citations, cancellation, deletion, reset, privacy boundary, worksheet state, no service calls, no-JS parity, responsive axe');
} finally {
  await browser.close();
}
