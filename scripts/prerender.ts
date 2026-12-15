import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withResumeBase } from './resume-base.ts';
import { readingRoutes, renderDocument } from '../client/src/vn/templates.ts';

const argument = process.argv.indexOf('--out-dir');
if (argument >= 0 && !process.argv[argument + 1]) throw new Error('--out-dir needs a directory');
const output = argument >= 0 ? path.resolve(process.argv[argument + 1]) : fileURLToPath(new URL('../docs', import.meta.url));
const template = await readFile(path.join(output, 'index.html'), 'utf8');
if (!template.includes('<!--vn-content-->')) throw new Error('Build template is missing the canonical content marker. Run Vite first.');
const base = template.match(/\bdata-public-base="([^"]+)"/)?.[1];
if (!base) throw new Error('Missing static site base in the Vite build.');
// Keep the résumé independent of the main app, including its standalone PDF.
const resumePath = path.join(output, 'resume.html');
const resume = await readFile(resumePath, 'utf8');
const art = (await readdir(path.join(output, 'assets'))).find(file => /^resume-art-[\w-]+\.js$/.test(file));
if (!art || !resume.includes('/src/vn/resume-art.ts')) throw new Error('Missing résumé art entry');
await writeFile(resumePath, withResumeBase(resume.replace('/src/vn/resume-art.ts', '/assets/' + art), base));
for (const route of [...readingRoutes, '/404']) {
  const html = renderDocument(template, route, base);
  if (route === '/') await writeFile(path.join(output, 'index.html'), html);
  else if (route === '/404') await writeFile(path.join(output, '404.html'), html);
  else {
    const directory = path.join(output, route.slice(1));
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.html'), html);
    await writeFile(path.join(output, route.slice(1) + '.html'), html);
  }
}
console.log(`Rendered ${readingRoutes.length} canonical reading routes plus a real 404. No React replacement.`);
