/** Author the 1200×630 sharing images and touch icon with the portfolio's
 * own lettering, shoreline and stamp plates. Requires the local Chrome preview toolchain. */
import assert from 'node:assert/strict';
import { readFile, mkdir, copyFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { socialCards } from '../client/src/lib/socialMetadata.ts';
import { caseStudyContent } from '../client/src/data/caseStudyContent.ts';
import { stampFor } from '../client/src/vn/life/stamps.ts';
import { signet, postmark } from '../client/src/vn/shore-art.ts';

const escape = value => value.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const asset = name => new URL('../client/public/' + name, import.meta.url);
const data = async (path, mime) => `data:${mime};base64,${(await readFile(asset(path))).toString('base64')}`;
const sans = await data('fonts/PortfolioSans-400.woff2', 'font/woff2');
const serif = await data('fonts/GoudyBookletter1911.woff2', 'font/woff2');
const lettering = await data('fonts/Postmark.woff2', 'font/woff2');
const shore = await data('portfolio/shore-dusk.avif', 'image/avif');
await mkdir(asset('social/'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const [slug, card] of Object.entries(socialCards)) {
    const home = slug === 'home', journal = slug === 'life';
    if (process.argv.includes('--life') && !journal) continue;
    const index = caseStudyContent.findIndex(s => s.slug === slug);
    const plate = home || journal ? null : await data(`portfolio/stamp-${caseStudyContent[index].imageAsset}-plate.avif`, 'image/avif');
    const title = home ? '<em>Tejass</em> Kaushik.' : escape(card.title).replace(/\n/g, '<br>');
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
      @font-face {font-family:Text; src:url("${sans}")}
      @font-face {font-family:Display; src:url("${serif}")}
      @font-face {font-family:Postmark; src:url("${lettering}")}
      * {box-sizing:border-box}
      body {margin:0;color:#fff8ec;font-family:Text,sans-serif;background:#071523}
      main {position:relative;display:flex;align-items:center;isolation:isolate;height:630px;padding:0 72px}
      .scene {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
      main::after {content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#05152bdb 5%,#05203b9e 47%, #06182a66 57%,transparent 73%),linear-gradient(#04162a66,transparent 35% 70%,#05152bca)}
      .project::after {background:linear-gradient(90deg,#061424 10%,#091b31f7 46%,#0b2747cd 78%,#0b2242c9)}
      header,footer {position:absolute;inset:40px 72px auto;display:flex;gap:22px;align-items:center;font-size:21px}
      footer {top:auto;bottom:44px;color:#dce5ed}
      .monogram {font:57px/1 Postmark}
      em {font:1.04em/1 Postmark;letter-spacing:0}
      .monogram span,em {color:#ffcf94}
      small {display:flex;gap:18px;align-items:center;text-transform:uppercase;font:16px/1.4 Menlo,monospace;letter-spacing:2px;color:#ffdcad}
      small::before {content:'';width:40px;height:1px;background:currentColor}
      h1 {margin:10px 0 42px;font:108px/1.1 Display;letter-spacing:-.035em}
      .project h1 {margin-bottom:26px;font-size:88px;line-height:1}
      p {margin:0;font-size:32px;letter-spacing:-.02em}
      aside {margin-top:12px;font-size:24px;color:#e0e9f3}
      figure {position:absolute;right:80px;width:306px;aspect-ratio:1;transform:rotate(-5deg);margin:0;filter:drop-shadow(0 18px 28px #030d2294)}
      .paper {padding:18px;display:block;background:#f7efdb;mask:
        radial-gradient(circle at 50% 0,transparent 18%,#000 22%) 0 0 / 6.25% 6.25% repeat-x,
        radial-gradient(circle at 50% 100%,transparent 18%,#000 22%) 0 100% / 6.25% 6.25% repeat-x,
        radial-gradient(circle at 0 50%,transparent 18%,#000 22%) 0 0 / 6.25% 6.25% repeat-y,
        radial-gradient(circle at 100% 50%,transparent 18%,#000 22%) 100% 0 / 6.25% 6.25% repeat-y,
        linear-gradient(black 0 0) center / 91% 91% no-repeat}
      .paper img {width:100%;display:block}
      .postmark {position:absolute;top:80%;right:58%;width:78%;color:#ffe3b2;opacity:.82;transform:rotate(-10deg);font-family:Menlo,monospace;filter:drop-shadow(0 1px 3px #03142a)}
      .stamps span { width:82%; position:absolute; inset:0 10% auto auto; transform:rotate(-12deg) translate(-24%, -21%); }
      .stamps span + span { transform:rotate(16deg) translate(13%, 23%);filter:drop-shadow(0 7px 9px #06152666) }
      .stamps svg { display:block }
    </style>
    <main class="${home ? 'home' : 'project'}"><img class="scene" src="${shore}" alt="">
      <header>${signet}${home || journal ? '' : '<span>Tejass Kaushik</span>'}</header>
      <section><small>${escape(card.label)}</small><h1>${title}</h1>
        <p>${escape(card.note)}</p><aside>${card.proof.map(escape).join(' &nbsp;·&nbsp; ')}</aside>
      </section>
      ${plate ? `<figure><span class="paper"><img alt="" src="${plate}"></span>${postmark(index)}</figure>` : ''}
      ${journal ? `<figure class="stamps"><span class="paper">${stampFor('Goa')}</span><span class="paper">${stampFor('New York City')}</span></figure>` : ''}
      <footer>tejasskaushik.com</footer>
    </main></html>`);
    const fits = await page.evaluate(async () => {
      await Promise.all([document.fonts.ready, ...[...document.images].map(img => img.decode())]);
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const copy = box('section');
      return copy.top > box('header').bottom + 16 && copy.bottom < box('footer').top - 16 &&
        copy.right < (document.querySelector('figure') ? box('figure').left - 30 : 835);
    });
    assert.ok(fits, `${slug} social artwork overflows`);
    await page.screenshot({ path: asset(`social/${slug}.png`).pathname });
  }
  if (!process.argv.includes('--life')) {
    await copyFile(asset('social/home.png'), asset('og-image.png'));
    await page.setViewportSize({width:256, height:256});
    await page.setContent(`<body style="background:#071523;margin:0"><img width="256" height="256" src="${await data('favicon.svg','image/svg+xml')}">`);
    await page.screenshot({ path: asset('favicon.png').pathname });
  }
  console.log('Generated coastal sharing artwork.');
} finally { await browser.close(); }
