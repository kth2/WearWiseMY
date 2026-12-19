// Renders the app icons with the installed Chrome. Run: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';

const html = (size, pad) => `<html><body style="margin:0">
<div style="width:${size}px;height:${size}px;background:#1c1a17;display:flex;align-items:center;justify-content:center">
<div style="width:${size - pad * 2}px;height:${size - pad * 2}px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f5f1ea;font-family:Georgia,serif">
<div style="font-size:${(size - pad * 2) * 0.5}px;line-height:1">W</div>
<div style="width:${(size - pad * 2) * 0.3}px;height:${Math.max(2, size / 64)}px;background:#a8322a;margin-top:${size / 40}px"></div>
</div></div></body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-192', 192, 16], ['icon-512', 512, 40], ['icon-maskable-512', 512, 110]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html(size, pad));
  await page.screenshot({ path: `public/icons/${name}.png` });
}
await browser.close();
