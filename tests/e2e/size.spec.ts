import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function setup(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByTestId('section-choice').getByRole('button', { name: '男装' }).click();
  await page.getByText('直接填年龄').click();
  await page.getByRole('spinbutton').fill('40');
  await page.getByRole('button', { name: '保存并继续' }).click();
  await page.getByTestId('measure-chest').fill('96');
  await page.getByTestId('measure-waist').fill('82');
  await page.getByTestId('measure-footLength').fill('26');
  await page.getByRole('button', { name: '保存并继续' }).click();
  // Steps 3-5 skipped.
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: '跳过，以后再填' }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日穿搭');
}

async function fillRow(page: Page, i: number, label: string, values: Record<string, string>) {
  await page.getByTestId(`label-${i}`).fill(label);
  for (const [dim, v] of Object.entries(values)) await page.getByTestId(`v-${i}-${dim}`).fill(v);
}

test('top: flat chart, verdicts, best size, reference garment', async ({ page }) => {
  await setup(page);
  await page.goto('/shop/size/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('尺码检查');
  await page.getByText('上衣', { exact: true }).click();
  await fillRow(page, 0, 'S', { chest: '50', length: '68' });
  await fillRow(page, 1, 'M', { chest: '53', length: '70' });
  await fillRow(page, 2, 'L', { chest: '55', length: '72' });

  // Flat vs circumference must be chosen.
  await page.getByRole('button', { name: '检查' }).click();
  await expect(page.locator('[role=alert]', { hasText: '请先选平铺还是周长' })).toBeVisible();
  await page.getByText('平铺（衣服平放量一边）').click();
  await page.getByRole('button', { name: '检查' }).click();

  const results = page.getByTestId('size-result');
  await expect(results).toHaveCount(3);
  await expect(results.nth(0).getByTestId('verdict')).toHaveText('偏紧');
  await expect(results.nth(1).getByTestId('verdict')).toHaveText('合身');
  await expect(results.nth(2).getByTestId('verdict')).toHaveText('合身');
  await expect(page.getByTestId('best')).toHaveText('最合适：L');
  await expect(results.nth(1)).toContainText('衣服 106 cm');
  await expect(results.nth(1)).toContainText('要和参考衣服比较');

  // Save a reference top, then lengths are judged too.
  await page.getByRole('link', { name: '填写参考衣服' }).click();
  const ref = page.getByTestId('ref-top');
  await ref.getByTestId('ref-top-chest').fill('108');
  await ref.getByTestId('ref-top-length').fill('70');
  await ref.getByRole('button', { name: '保存' }).click();
  await expect(ref.getByRole('status')).toHaveText('已保存');

  await page.goto('/shop/size/?kind=top');
  await expect(page.getByText('最合身的上衣：已填：胸围、衣长/裤长')).toBeVisible();
  await fillRow(page, 0, 'M', { chest: '53', length: '70' });
  await fillRow(page, 1, 'L', { chest: '55', length: '74' });
  await page.getByText('平铺（衣服平放量一边）').click();
  await page.getByRole('button', { name: '检查' }).click();
  await expect(page.getByText('这次比较使用了你的参考衣服。')).toBeVisible();
  await expect(results.nth(0).getByTestId('verdict')).toHaveText('合身');
  await expect(results.nth(1).getByTestId('verdict')).toHaveText('偏松');
  await expect(page.getByTestId('best')).toHaveText('最合适：M');
});

test('shoes use foot length; item card links to size check', async ({ page }) => {
  await setup(page);
  await page.goto('/shop/size/?kind=shoes');
  await fillRow(page, 0, '41', { footLength: '25.5' });
  await fillRow(page, 1, '42', { footLength: '26.5' });
  await fillRow(page, 2, '43', { footLength: '27.5' });
  await page.getByRole('button', { name: '检查' }).click();
  const results = page.getByTestId('size-result');
  await expect(results.nth(0).getByTestId('verdict')).toHaveText('偏紧');
  await expect(results.nth(1).getByTestId('verdict')).toHaveText('合身');
  await expect(results.nth(2).getByTestId('verdict')).toHaveText('偏松');
  await expect(page.getByTestId('best')).toHaveText('最合适：42');

  await page.goto('/shop/');
  const chino = page.getByTestId('item-chino');
  await chino.getByRole('button', { name: '展开' }).click();
  await chino.getByTestId('check-size').click();
  await expect(page).toHaveURL(/\/shop\/size\/\?kind=bottom$/);
  await expect(page.getByTestId('v-0-waist')).toBeVisible();
});
