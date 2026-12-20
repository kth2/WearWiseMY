import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '稍后再填' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日穿搭');
}

async function addItem(page: Page, item: string, colour: string) {
  await page.goto('/wardrobe/add/');
  await page.getByTestId('basics').getByRole('button', { name: item, exact: true }).click();
  await page.getByTestId('main-colour').getByRole('button', { name: colour, exact: true }).click();
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.getByTestId('added')).toBeVisible();
}

const gemini = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });

test('export, delete everything, import back; the key is never exported', async ({ page }) => {
  await start(page);
  await addItem(page, '纯色T恤', '白');
  await page.goto('/me/ai/');
  await page.getByTestId('ai-key').fill('MY-SECRET-KEY');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('ai-status')).toHaveText('已保存。');

  await page.goto('/me/privacy/');
  const downloadP = page.waitForEvent('download');
  await page.getByTestId('export').click();
  const download = await downloadP;
  expect(download.suggestedFilename()).toMatch(/^wearwise-my-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const text = readFileSync(file, 'utf8');
  expect(text).toContain('"wardrobeItems"');
  expect(text).not.toContain('MY-SECRET-KEY');

  // Delete all, with a second confirmation.
  await page.getByTestId('delete-all').click();
  await expect(page.getByTestId('delete-confirm')).toContainText('无法恢复');
  await page.getByRole('button', { name: '确定删除' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.goto('/wardrobe/');
  await expect(page.getByText('衣橱还是空的')).toBeVisible();

  // Import the file back.
  await page.goto('/me/privacy/');
  await page.getByTestId('import-file').setInputFiles(file);
  await expect(page.getByTestId('import-confirm')).toContainText('导入后，现在的资料会被取代');
  await page.getByRole('button', { name: '导入', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('已导入。');
  await page.goto('/wardrobe/');
  await expect(page.getByTestId('wardrobe-item')).toHaveText(/白纯色T恤/);
});

test('import refuses a file that is not ours', async ({ page }) => {
  await start(page);
  await page.goto('/me/privacy/');
  await page.getByTestId('import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByRole('status')).toHaveText('这不是 WearWise MY 导出的文件。');
  await expect(page.getByTestId('import-confirm')).toHaveCount(0);
});

test('without AI, Ask uses keyword rules and the rule engine', async ({ page }) => {
  await start(page);
  await addItem(page, '纯色T恤', '白');
  await page.goto('/');
  await page.getByTestId('ask-link').click();
  await expect(page.getByTestId('ask-no-ai')).toBeVisible();
  await page.getByTestId('ask-input').fill('朋友婚宴穿什么？');
  await page.getByRole('button', { name: '问', exact: true }).click();
  const a = page.getByTestId('answer');
  await expect(a.getByTestId('answer-intent')).toHaveText('按关键词判断场合：婚宴');
  await expect(a.getByTestId('answer-rules')).toContainText('只缺');
  await expect(a.getByTestId('answer-reply')).toHaveCount(0);
});

test('with Gemini (mocked): test connection, AI intent and explanation; bad answers fall back', async ({ page }) => {
  let call = 0;
  const bodies: string[] = [];
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const body = route.request().postData() ?? '';
    bodies.push(body);
    expect(route.request().headers()['x-goog-api-key']).toBe('TEST-KEY');
    call++;
    const text = body.includes('Reply exactly') ? '{"ok": true}' : body.includes('pick the one occasion') ? (body.includes('周末') ? '{"occasion":"daily","aircon":false}' : '{"occasion":"work","aircon":true}') : call > 4 ? 'not json' : '{"reply":"白T恤配蓝牛仔裤，简单又凉快。"}';
    await route.fulfill({ json: gemini(text) });
  });
  await start(page);
  await addItem(page, '纯色T恤', '白');
  await addItem(page, '直筒牛仔裤', '蓝');
  await addItem(page, '白色休闲鞋', '白');

  await page.goto('/me/ai/');
  await page.getByTestId('ai-key').fill('TEST-KEY');
  await page.getByTestId('ai-test').click();
  await expect(page.getByTestId('ai-status')).toHaveText('连接成功。');

  await page.goto('/ask/');
  await expect(page.getByTestId('ask-no-ai')).toHaveCount(0);
  await page.getByTestId('ask-input').fill('下周五公司晚宴穿什么');
  await page.getByRole('button', { name: '问', exact: true }).click();
  const first = page.getByTestId('answer').first();
  await expect(first.getByTestId('answer-intent')).toHaveText('AI 判断场合：上班，在冷气房');
  await expect(first.getByTestId('answer-reply')).toHaveText('白T恤配蓝牛仔裤，简单又凉快。');
  await expect(first).toContainText('这次发给 AI 的');
  // Nothing personal is sent.
  for (const b of bodies) expect(b).not.toMatch(/胸围|腰围|出生|dateOfBirth/);

  // Second question: explanation comes back malformed -> rule result only.
  await page.getByTestId('ask-input').fill('周末穿什么');
  await page.getByRole('button', { name: '问', exact: true }).click();
  const second = page.getByTestId('answer').first();
  await expect(second.getByTestId('answer-error')).toContainText('AI 的回复格式不对');
  await expect(second.getByTestId('answer-reply')).toHaveCount(0);
  await expect(second.getByTestId('answer-rules')).toContainText('白纯色T恤');
});

test('wardrobe and profile open offline after the first visit', async ({ page, context }) => {
  await start(page);
  await addItem(page, '纯色T恤', '白');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('/wardrobe/');
  await expect(page.getByTestId('wardrobe-item')).toHaveText(/白纯色T恤/);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '今天穿什么' })).toBeVisible();
  await page.goto('/me/privacy/');
  await expect(page.getByTestId('data-controls')).toBeVisible();
  await context.setOffline(false);
});
