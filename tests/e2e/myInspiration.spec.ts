import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

const PICTURE = path.resolve('public/inspiration/jp-office-7845465.webp');

async function start(page: Page, section?: '男装' | '女装') {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  if (section) {
    await page.getByRole('button', { name: section, exact: true }).first().click();
  }
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
}

test('men filter never shows women photos, on the list or inside a style', async ({ page }) => {
  const registry = JSON.parse(readFileSync('src/data/inspirationRegistry.json', 'utf8')) as { file: string; shownAs: string }[];
  const expectMenswear = async (selector: string) => {
    const srcs = await page.locator(selector).evaluateAll((els) => els.map((e) => e.getAttribute('src') ?? ''));
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) expect(['men', 'mixed'], src).toContain(registry.find((r) => src.endsWith(path.basename(r.file)))?.shownAs);
  };
  await start(page);
  await page.goto('/inspiration/');
  await page.getByRole('button', { name: '男装', exact: true }).click();
  await expect(page.getByTestId('style-harajuku').getByRole('link')).toHaveAttribute('href', /s=men/);
  await expectMenswear('[data-testid^="style-"] img');
  await page.getByTestId('style-harajuku').getByRole('link').click();
  await expect(page).toHaveURL(/id=harajuku&s=men/);
  await expect(page.getByTestId('style-photos').locator('img').first()).toBeVisible();
  await expectMenswear('[data-testid="style-photos"] img');
});

test('My inspiration: add a picture to a style, then remove it', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/style/?id=jp-office');
  const panel = page.getByTestId('my-inspo');
  await expect(panel).toContainText('还没有加图片');
  await page.getByTestId('my-inspo-file').setInputFiles(PICTURE);
  // Saved by choosing it; there is no second button to forget.
  await expect(panel.getByRole('status')).toHaveText('存好了，在「我的灵感」里。');
  await page.getByTestId('my-inspo-link').fill('看这个 https://pin.it/1hW6CHqPe');
  await page.getByTestId('my-inspo-save-link').click();
  const item = page.getByTestId('my-inspo-item');
  await expect(item).toHaveCount(1);
  await expect(item.locator('img')).toHaveAttribute('src', /^blob:/);
  await expect(item.getByRole('link', { name: /来源/ })).toHaveAttribute('href', 'https://pin.it/1hW6CHqPe');
  await page.reload();
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(1);
  await expect(page.getByTestId('style-photos').getByTestId('own-image')).toHaveCount(1);
  // It is also on the home screen and on the inspiration page.
  await page.goto('/');
  await page.getByTestId('inspiration-strip').getByTestId('own-image').click();
  await expect(page).toHaveURL(/\/inspiration\/#mine$/);
  await expect(page.getByTestId('my-inspo-item').getByRole('link', { name: '日系上班' })).toBeVisible();
  // Removing asks once more.
  await page.getByTestId('my-inspo-remove').click();
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(1);
  await page.getByTestId('my-inspo-remove').click();
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(0);
});

test('My inspiration: large photos and photos without a type are kept; unreadable ones say so', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/');
  const panel = page.getByTestId('my-inspo');
  const picture = readFileSync(PICTURE);
  const file = page.getByTestId('my-inspo-file');
  await file.setInputFiles({ name: 'big.webp', mimeType: 'image/webp', buffer: Buffer.concat([picture, Buffer.alloc(9_000_000)]) });
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(1);
  await file.setInputFiles({ name: 'photo', mimeType: '', buffer: picture });
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(2);
  await file.setInputFiles({ name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.alloc(2000, 7) });
  await expect(panel.getByRole('alert')).toContainText('没有存到');
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(2);
  await page.reload();
  await expect(page.getByTestId('my-inspo-item').getByTestId('own-image')).toHaveCount(2);
  for (const w of await page.getByTestId('own-image').evaluateAll((els) => els.map((e) => (e as HTMLImageElement).naturalWidth))) expect(w).toBeGreaterThan(0);
});

test('AI picture reader (Agnes mocked): sends the picture only on tap, links pieces to shops', async ({ page }) => {
  const bodies: string[] = [];
  await page.route('https://apihub.agnes-ai.com/**', async (route) => {
    const body = route.request().postData() ?? '';
    bodies.push(body);
    expect(route.request().headers().authorization).toBe('Bearer TEST-AGNES');
    const content = body.includes('Reply exactly')
      ? '{"ok": true}'
      : '{"style":"jp-office","section":"women","pieces":[{"catalog":"blazer","colour":"black","fit":"regular"},{"catalog":"wideTrousers","colour":"beige","fit":"relaxed"}]}';
    await route.fulfill({ json: { choices: [{ message: { content } }] } });
  });
  await start(page);

  await page.goto('/inspiration/analyze/');
  await expect(page.getByTestId('analyze-disclosure')).toContainText('要先设定 AI');
  await page.goto('/me/ai/');
  await page.getByText('Agnes AI', { exact: true }).click();
  await page.getByTestId('ai-key').fill('TEST-AGNES');
  await page.getByTestId('ai-test').click();
  await expect(page.getByTestId('ai-status')).toHaveText('连接成功。');

  await page.goto('/inspiration/');
  await page.getByTestId('analyze-cta').click();
  await expect(page.getByTestId('analyze-disclosure')).toContainText('Agnes AI');
  await expect(page.getByTestId('analyze-run')).toBeDisabled();
  await page.getByTestId('analyze-file').setInputFiles(PICTURE);
  await expect(page.getByTestId('analyze-preview')).toBeVisible();
  const before = bodies.length;
  await page.getByTestId('analyze-run').click();
  await expect(page.getByTestId('analyze-style')).toHaveText('日系上班 · 女装');
  expect(bodies.length).toBe(before + 1);
  expect(bodies.at(-1)).toContain('data:image/');
  expect(bodies.at(-1)).toContain('never the person');
  const result = page.getByTestId('analyze-result');
  await expect(result.getByTestId('look-piece')).toHaveCount(2);
  await expect(result.getByTestId('look-link-uniqlo').first()).toHaveAttribute('href', /uniqlo/);
  await page.getByTestId('analyze-save').click();
  await page.getByRole('link', { name: /看这个风格/ }).click();
  await expect(page.getByTestId('my-inspo-item')).toHaveCount(1);

  // From a saved picture straight to the reader.
  await page.getByTestId('my-inspo-analyze').click();
  await expect(page.getByTestId('analyze-preview')).toBeVisible();
});

test('AI settings: find available models and pick one (Agnes mocked)', async ({ page }) => {
  await page.route('https://apihub.agnes-ai.com/v1/models', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer TEST-AGNES');
    return route.fulfill({ json: { data: [{ id: 'agnes-2.5-flash' }, { id: 'agnes-2.0-flash' }, { id: 'agnes-1.5-flash' }] } });
  });
  await start(page);
  await page.goto('/me/ai/');
  await page.getByText('Agnes AI', { exact: true }).click();
  await page.getByTestId('ai-find-models').click();
  await expect(page.getByTestId('ai-models-error')).toContainText('还没设定好 AI');
  await page.getByTestId('ai-key').fill('TEST-AGNES');
  await page.getByTestId('ai-find-models').click();
  await expect(page.getByTestId('ai-model-option')).toHaveCount(3);
  await page.getByTestId('ai-models-search').fill('2.0');
  await expect(page.getByTestId('ai-model-option')).toHaveCount(1);
  await page.getByTestId('ai-model-option').click();
  await expect(page.getByTestId('ai-model')).toHaveValue('agnes-2.0-flash');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByTestId('ai-status')).toHaveText('已保存。');
  await page.reload();
  await expect(page.getByTestId('ai-model')).toHaveValue('agnes-2.0-flash');
});
