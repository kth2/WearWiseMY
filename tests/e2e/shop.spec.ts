import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN', permissions: ['clipboard-read', 'clipboard-write'] });

async function setup(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  // Step 1: menswear + age 40.
  await page.getByTestId('section-choice').getByRole('button', { name: '男装' }).click();
  await page.getByText('直接填年龄').click();
  await page.getByRole('spinbutton').fill('40');
  await page.getByRole('button', { name: '保存并继续' }).click();
  // Step 2: waist only.
  await page.getByTestId('measure-waist').fill('82');
  await page.getByRole('button', { name: '保存并继续' }).click();
  await page.getByRole('button', { name: '跳过，以后再填' }).click();
  // Step 4: avoid navy.
  await expect(page.getByText('第 4 / 5 步')).toBeVisible();
  await page.getByRole('group', { name: '海军蓝' }).getByRole('button', { name: '不喜欢' }).click();
  await page.getByRole('button', { name: '保存并继续' }).click();
  await page.getByRole('button', { name: '上班' }).click();
  await page.getByTestId('budget-min').fill('60');
  await page.getByTestId('budget-max').fill('120');
  await page.getByRole('button', { name: '完成' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日穿搭');
}

test('basic wardrobe list with reasons, sizes and search links', async ({ page }) => {
  await setup(page);
  await page.getByRole('navigation').getByRole('link', { name: '购物' }).click();
  await expect(page.getByTestId('template')).toContainText('男装 · 35-44、45-54 岁 · 日常、上班');
  const items = page.locator('ol > li[data-testid^="item-"]');
  await expect(items).toHaveCount(12);
  // Disliked navy is gone everywhere.
  await expect(page.locator('[data-testid="colour"]', { hasText: '海军蓝' })).toHaveCount(0);

  const chino = page.getByTestId('item-chino');
  await expect(chino.getByTestId('size-hints')).toContainText('衣服腰围 83–86 cm');
  await expect(chino.getByTestId('size-hints')).toContainText('每件 RM60–120');
  await expect(page.getByTestId('item-oxford').getByTestId('size-hints')).toContainText('数据不足');

  await chino.getByRole('button', { name: '展开' }).click();
  const taobao = chino.getByTestId('link-taobao');
  await expect(taobao).toHaveAttribute('href', /^https:\/\/s\.taobao\.com\/search\?q=%E7%94%B7%20/);
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('href', 'https://shopee.com.my/search?keyword=men%20straight%20chino%20khaki%20stretch%20cotton');
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('target', '_blank');
  await expect(chino.getByTestId('category-uniqlo')).toHaveAttribute('href', 'https://www.uniqlo.com/my/en/men/bottoms');
  await expect(chino.getByTestId('store-padini')).toHaveAttribute('href', 'https://www.lazada.com.my/shop/padini');

  // Broaden search, twice.
  await chino.getByRole('button', { name: '放宽搜索' }).click();
  await expect(chino.getByTestId('tier')).toContainText('一般');
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('href', 'https://shopee.com.my/search?keyword=men%20straight%20chino%20khaki');
  await chino.getByRole('button', { name: '结果不对' }).click();
  await expect(chino.getByTestId('tier')).toContainText('宽松');
  await expect(chino.getByRole('status')).toContainText('已记下');
  await expect(chino.getByTestId('link-lazada')).toHaveAttribute('href', 'https://www.lazada.com.my/catalog/?q=men%20straight%20chino');

  // Edit keywords.
  await chino.getByTestId('kw-en').fill('men chino pants beige');
  await chino.getByTestId('kw-en').blur();
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('href', 'https://shopee.com.my/search?keyword=men%20chino%20pants%20beige');

  // Copy spec.
  await chino.getByRole('button', { name: '复制购物规格' }).click();
  await expect(chino.getByRole('status')).toContainText('已复制');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('衣服腰围 83–86 cm');
  expect(copied).toContain('men chino pants beige');
  expect(copied).not.toMatch(/出生/);

  // Nearby store map links.
  await expect(page.getByTestId('stores').getByRole('link', { name: 'Google Maps' }).first()).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=UNIQLO%20near%20me');
});

test('shopping list: add, set target price, mark bought, then the list says already have it', async ({ page }) => {
  await setup(page);
  await page.goto('/shop/');
  const jeans = page.getByTestId('item-jeans');
  await jeans.getByRole('button', { name: '展开' }).click();
  await jeans.getByRole('button', { name: '加入购物清单' }).click();
  await expect(jeans.getByRole('button', { name: '已在购物清单' })).toBeDisabled();
  await expect(page.getByTestId('open-list')).toContainText('购物清单（1）');

  await page.getByTestId('open-list').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('购物清单');
  const row = page.getByTestId('list-item');
  await row.getByTestId('target-price').fill('89');
  await row.getByTestId('target-price').blur();
  await row.getByRole('button', { name: '标记已买' }).click();
  await row.getByTestId('paid').fill('79.90');
  await row.getByTestId('platform').selectOption('Shopee');
  await row.getByRole('button', { name: '确认已买' }).click();
  await expect(row).toContainText('已加入我的衣橱');

  await page.goto('/shop/');
  await expect(page.getByTestId('item-jeans').getByTestId('owned')).toHaveText('我已经有，不用买');
});
