import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
}

async function allLoaded(page: Page, selector: string) {
  await expect
    .poll(() => page.locator(selector).evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
}

test('home strip shows real photos that open their style', async ({ page }) => {
  await start(page);
  const imgs = page.getByTestId('inspiration-strip').locator('img');
  await expect(imgs).toHaveCount(6);
  for (const src of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('src') ?? ''))) expect(src).toMatch(/\/inspiration\/.+\.webp$/);
  await allLoaded(page, '[data-testid="inspiration-strip"] img');
  await page.getByTestId('inspiration-strip').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/inspiration\/style\/\?id=cool-blue$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('清爽海蓝');
});

test('after choosing menswear, every photo on the home screen shows menswear', async ({ page }) => {
  const registry = JSON.parse(readFileSync('src/data/inspirationRegistry.json', 'utf8')) as { file: string; shownAs: string }[];
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await page.getByTestId('section-choice').getByRole('button', { name: '男装' }).click();
  await expect(page.getByTestId('look-choice')).toBeVisible();
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page.getByTestId('inspiration-strip').locator('img')).toHaveCount(6);
  for (let i = 0; i < 12; i++) {
    const srcs = await page.locator('main img[src*="/inspiration/"]').evaluateAll((els) => els.map((e) => e.getAttribute('src') ?? ''));
    expect(srcs.length).toBeGreaterThanOrEqual(5);
    for (const src of srcs) {
      const photo = registry.find((r) => src.endsWith(r.file.split('/').pop()!));
      expect(['men', 'mixed'], src).toContain(photo?.shownAs);
    }
    await page.getByTestId('today-look-next').click();
  }
});

test('inspiration page groups styles by region and filters', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('穿搭灵感');
  for (const r of ['trend', 'jp', 'kr', 'cntw', 'sea', 'general']) await expect(page.getByTestId(`region-${r}`)).toBeVisible();
  await page.getByRole('button', { name: '韩国', exact: true }).click();
  await expect(page.getByTestId('region-kr')).toBeVisible();
  await expect(page.getByTestId('region-jp')).toHaveCount(0);
  await expect(page.getByTestId('region-kr').getByRole('listitem')).toHaveCount(5);
  await page.getByRole('button', { name: '男装', exact: true }).click();
  await expect(page.getByRole('button', { name: '男装', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('style-kr-office').getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('韩系通勤');
  await expect(page.getByTestId('photo-credit').first()).toContainText('Pexels');
  await allLoaded(page, '[data-testid="style-photos"] img');
});

test('credits list every photo with licence and source', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/');
  await page.getByTestId('credits-link').click();
  const items = page.getByTestId('credits-list').getByRole('listitem');
  await expect(items).toHaveCount(262);
  await expect(items.first()).toContainText('Pexels License');
  await expect(items.first().getByRole('link', { name: '原图页面' })).toHaveAttribute('href', /^https:\/\/www\.pexels\.com\/photo\//);
});

test('Pinterest: search link, saved pin, embed only after a tap and only online', async ({ page, context }) => {
  let scriptRequests = 0;
  await context.route('https://assets.pinterest.com/js/pinit.js', (route) => {
    scriptRequests += 1;
    return route.fulfill({
      contentType: 'application/javascript',
      body: 'window.PinUtils = { build: function (el) { (el || document).querySelectorAll("a[data-pin-do]").forEach(function (a) { a.setAttribute("data-built", "yes"); }); } };',
    });
  });
  await start(page);
  await page.goto('/inspiration/style/?id=cn-heritage');
  const search = page.getByTestId('pinterest-search');
  await expect(search).toHaveAttribute('href', 'https://www.pinterest.com/search/pins/?q=modern%20chinese%20style%20outfit%20new%20chinese%20style');
  await expect(search).toHaveAttribute('target', '_blank');
  await page.getByRole('button', { name: '女装', exact: true }).first().click();
  await expect(search).toHaveAttribute('href', /q=women%20modern/);

  const input = page.getByLabel(/贴上 Pinterest/);
  await input.fill('Check out this Pin on Pinterest! https://pin.it/abc');
  await page.getByRole('button', { name: '加入', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('短网址');
  const short = page.getByTestId('pinterest-link');
  await expect(short).toHaveCount(1);
  await expect(short.getByRole('link')).toHaveAttribute('href', 'https://pin.it/abc');
  await expect(short.getByRole('button', { name: /显示 Pinterest 内容/ })).toHaveCount(0);
  await short.getByRole('button', { name: '移除' }).click();
  await expect(short).toHaveCount(0);
  await input.fill('https://www.pinterest.com/pin/cheongsam--123456789/');
  await page.getByRole('button', { name: '加入', exact: true }).click();
  await expect(page.getByTestId('pinterest-link')).toHaveCount(1);
  await expect(page.getByTestId('pinterest-link').getByRole('link')).toHaveAttribute('href', 'https://www.pinterest.com/pin/123456789/');

  // Nothing is loaded from Pinterest until the user asks.
  await expect(page.getByTestId('pinterest-embed')).toHaveCount(0);
  expect(scriptRequests).toBe(0);
  await page.getByRole('button', { name: /显示 Pinterest 内容/ }).click();
  await expect(page.getByTestId('pinterest-embed').locator('a[data-pin-do="embedPin"]')).toHaveAttribute('data-built', 'yes');
  expect(scriptRequests).toBe(1);

  // Offline: the saved link stays, the embed controls are hidden.
  await page.reload();
  await context.setOffline(true);
  await expect(page.getByTestId('pinterest-offline')).toBeVisible();
  await expect(page.getByRole('button', { name: /显示 Pinterest 内容/ })).toHaveCount(0);
  await expect(page.getByTestId('pinterest-link')).toHaveCount(1);
  await context.setOffline(false);
});

test('photos that cannot load fall back to the local image', async ({ page, context }) => {
  await start(page);
  await context.route('**/inspiration/**/*.webp', (route) => route.abort());
  await page.goto('/inspiration/style/?id=sporty');
  await expect(page.locator('[data-testid="style-photos"] img[data-fallback="true"]')).toHaveCount(4);
  await expect(page.locator('[data-testid="style-photos"] img').first()).toHaveAttribute('src', /\/fallback\/general\.svg$/);
});

test('home photos still show offline after the first visit', async ({ page, context }) => {
  await start(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('/');
  await allLoaded(page, '[data-testid="inspiration-strip"] img');
  await expect(page.locator('[data-testid="inspiration-strip"] img[data-fallback="true"]')).toHaveCount(0);
  await context.setOffline(false);
});

test('a trending style says where the idea is from and links to Xiaohongshu and magazines, without loading them', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost') && /^https?:/.test(r.url())) outside.push(r.url());
  });
  await start(page); // the first-visit notice would cover the buttons
  await page.goto('/inspiration/style/?id=city-boy&s=men');
  await expect(page.getByTestId('trend-source').getByRole('link')).toHaveAttribute('href', 'https://popeyemagazine.jp/');
  await expect(page.getByTestId('xhs-search')).toHaveAttribute('href', /xiaohongshu\.com|xhsdiscover/);
  const magazines = page.getByTestId('magazines').getByRole('link');
  await expect(magazines).toHaveText(['GQ Taiwan', "Men's Folio", 'Hypebeast', 'POPEYE']);
  await page.getByRole('button', { name: '女装', exact: true }).first().click();
  await expect(magazines.first()).toHaveText('Vogue Taiwan');
  expect(outside).toEqual([]);
});

test('shaved-head styles: menswear only, with tips and pieces to buy', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/');
  await page.getByRole('button', { name: '女装', exact: true }).click();
  await expect(page.getByRole('button', { name: '光头型男' })).toHaveCount(0);
  await page.getByRole('button', { name: '男装', exact: true }).click();
  await page.getByRole('button', { name: '光头型男' }).click();
  await expect(page.getByTestId('region-shaved').getByRole('listitem')).toHaveCount(3);
  await page.getByTestId('style-bald-smart').getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('光头 · 西装');
  await expect(page.getByRole('button', { name: '女装', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('look-piece')).toHaveCount(6);
  await expect(page.getByTestId('style-tips').getByRole('listitem')).toHaveCount(5);
});

test('lists use the small photos, and coming back from a style keeps the filter and the place', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/');
  await page.getByRole('button', { name: '男装', exact: true }).click();
  await page.getByRole('button', { name: '日本', exact: true }).click();
  const card = page.getByTestId('style-jp-office');
  await expect(card.locator('img')).toHaveAttribute('src', /\/inspiration\/sm\/jp-office-\d+\.webp$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('日系上班');
  await page.getByRole('link', { name: '返回' }).click();
  await expect(page.getByRole('button', { name: '日本', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '男装', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('region-kr')).toHaveCount(0);
  await expect(card).toBeInViewport();
});
