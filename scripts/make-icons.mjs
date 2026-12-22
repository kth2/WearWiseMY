// Renders the app icons with the installed Chrome. Run: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';

const html = (size, pad) => `<html><body style="margin:0">
<div style="width:${size}px;height:${size}px;background:#1f5c46;display:flex;align-items:center;justify-content:center">
<svg viewBox="0 0 24 24" width="${size - pad * 2}" height="${size - pad * 2}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M10 6.6a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9v1.2l7.6 5a1 1 0 0 1-.6 1.8H5a1 1 0 0 1-.6-1.8l7.6-5"/></svg>
</div></body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-192', 192, 30], ['icon-512', 512, 80], ['icon-maskable-512', 512, 130]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html(size, pad));
  await page.screenshot({ path: `public/icons/${name}.png` });
}
await browser.close();
