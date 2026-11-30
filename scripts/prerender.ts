import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readingRoutes, renderDocument } from '../client/src/vn/templates.ts';

const argument = process.argv.indexOf('--out-dir');
if (argument >= 0 && !process.argv[argument + 1]) throw new Error('--out-dir needs a directory');
const output = argument >= 0 ? path.resolve(process.argv[argument + 1]) : fileURLToPath(new URL('../docs', import.meta.url));
const template = await readFile(path.join(output, 'index.html'), 'utf8');
if (!template.includes('<!--vn-content-->')) throw new Error('Build template is missing the canonical content marker. Run Vite first.');
const base = template.match(/<script[^>]+src="([^"?]*?)vn-early\.js"/)?.[1] ?? '/';
if (base !== '/') {
  const resumePath = path.join(output, 'resume.html');
  const resume = await readFile(resumePath, 'utf8');
  await writeFile(resumePath, resume.replaceAll('href="/#about"', `href="${base}#about"`).replaceAll('href="/Tejass-Kaushik-Resume.pdf"', `href="${base}Tejass-Kaushik-Resume.pdf"`));
}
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
