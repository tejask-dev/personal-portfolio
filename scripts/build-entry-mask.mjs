import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Bake Paper's edge texture once; visitors never run the image solver.
const base = process.env.QA_URL || 'http://127.0.0.1:4186';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw new Error('Use the local Vite development server');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(base + '/?motion=static');
  const data = await page.evaluate(async moduleUrl => {
    const { toProcessedLiquidMetal } = await import(moduleUrl);
    const source = await fetch('/portfolio/entry-liquid-shape.svg').then(r => r.text());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const image = new Image();
    image.src = 'data:image/svg+xml,' + encodeURIComponent(source);
    await image.decode();
    canvas.getContext('2d').drawImage(image, 0, 0, 512, 512);
    const { pngBlob } = await toProcessedLiquidMetal(canvas.toDataURL());
    return await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(pngBlob); });
  }, '/@fs' + path.resolve('node_modules/@paper-design/shaders/dist/index.js'));
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  await writeFile('client/public/portfolio/entry-liquid-mask.png', bytes);
  console.log('Baked original liquid shape:', bytes.length, 'bytes');
} finally { await browser.close(); }
