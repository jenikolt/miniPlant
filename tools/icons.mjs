// MINIPLANT — renders assets/icons/icon.svg to the PNG sizes of the manifest and iOS.
// Usage: node tools/icons.mjs   (needs installed Chrome, or CHROME_PATH)
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'icons');
const svg = await readFile(path.join(DIR, 'icon.svg'), 'utf8');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg);
  await page.screenshot({ path: path.join(DIR, name + '.png') });
  await page.close();
}
await browser.close();
