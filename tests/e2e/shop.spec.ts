import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN', permissions: ['clipboard-read', 'clipboard-write'] });

async function setup(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByTestId('section-choice').getByRole('button', { name: '男装' }).click();
  await expect(page.getByTestId('look-choice')).toBeVisible();
  await page.getByRole('link', { name: '先逛逛' }).click();
  await page.goto('/me/profile/age/');
  await page.getByText('直接填年龄').click();
  await page.getByRole('spinbutton').fill('40');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('age-value')).toBeVisible();
  // Waist only.
  await page.goto('/me/profile/measurements/');
  await page.getByTestId('measure-waist').fill('82');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('latest-waist')).toContainText('82 cm');
  // Avoid navy.
  await page.goto('/me/profile/style/');
  await page.getByRole('group', { name: '海军蓝' }).getByRole('button', { name: '不喜欢' }).click();
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('profile-style')).toContainText('海军蓝');
  await page.goto('/me/profile/occasions/');
  await page.getByRole('button', { name: '上班' }).click();
  await page.getByTestId('budget-min').fill('60');
  await page.getByTestId('budget-max').fill('120');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('profile-occasions')).toContainText('RM60–120');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
}

test('basic wardrobe list with reasons, sizes and search links', async ({ page }) => {
  await setup(page);
  await page.getByRole('navigation').getByRole('link', { name: '购物' }).click();
  await page.getByText('这份清单怎么来的').click();
  await expect(page.getByTestId('template')).toContainText('男装 · 35-44、45-54 岁 · 日常、上班');
  const items = page.locator('ol > li[data-testid^="item-"]');
  await expect(items).toHaveCount(12);
  // Disliked navy is gone everywhere.
  await expect(page.locator('[data-testid="colour"]', { hasText: '海军蓝' })).toHaveCount(0);

  const chino = page.getByTestId('item-chino');
  await expect(chino.getByTestId('size-hints')).toContainText('衣服腰围 83–86 cm');
  await expect(page.getByTestId('budget')).toHaveText('你的预算是一件 RM60–120。');
  // The missing chest size is asked for once, not repeated on every shirt.
  await expect(page.getByTestId('size-prompt')).toBeVisible();
  await expect(page.getByTestId('item-oxford').getByTestId('size-hints')).toHaveCount(0);

  await chino.getByRole('button', { name: /找店买/ }).click();
  const taobao = chino.getByTestId('link-taobao');
  await expect(taobao).toHaveAttribute('href', /^https:\/\/s\.taobao\.com\/search\?q=%E7%94%B7%20/);
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('href', 'https://shopee.com.my/search?keyword=men%20straight%20chino%20khaki%20stretch%20cotton');
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('target', '_blank');
  await expect(chino.getByTestId('category-uniqlo')).toHaveAttribute('href', 'https://www.uniqlo.com/my/en/men/bottoms');
  await expect(chino.getByTestId('store-padini')).toHaveAttribute('href', 'https://www.lazada.com.my/shop/padini');

  // Broaden search, twice.
  await chino.getByText('搜出来不对？调整关键词').click();
  await chino.getByRole('button', { name: '搜宽一点' }).click();
  await expect(chino.getByTestId('tier')).toContainText('一般');
  await expect(chino.getByTestId('link-shopee')).toHaveAttribute('href', 'https://shopee.com.my/search?keyword=men%20straight%20chino%20khaki');
  await chino.getByRole('button', { name: '结果不对' }).click();
  await expect(chino.getByTestId('tier')).toContainText('宽松');
  await expect(chino.getByRole('status')).toContainText('记下了');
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
  await jeans.getByRole('button', { name: /找店买/ }).click();
  await jeans.getByRole('button', { name: '加入购物清单' }).click();
  await expect(jeans.getByRole('button', { name: '已在购物清单' })).toBeDisabled();
  await expect(page.getByTestId('open-list')).toContainText('购物清单（1）');

  await page.getByTestId('open-list').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('购物清单');
  const row = page.getByTestId('list-item');
  await row.getByTestId('target-price').fill('89');
  await row.getByTestId('target-price').blur();
  await row.getByRole('button', { name: '买到了' }).click();
  await row.getByTestId('paid').fill('79.90');
  await row.getByTestId('platform').selectOption('Shopee');
  await row.getByRole('button', { name: '确认已买' }).click();
  await expect(row).toContainText('已放进衣橱');

  await page.goto('/shop/');
  await expect(page.getByTestId('item-jeans').getByTestId('owned')).toHaveText('已经有了');
});
