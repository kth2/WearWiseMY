import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '稍后再填' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日穿搭');
}

async function quickAdd(page: Page, item: string, colour: string, expected: string) {
  await page.getByTestId('basics').getByRole('button', { name: item, exact: true }).click();
  await page.getByTestId('main-colour').getByRole('button', { name: colour, exact: true }).click();
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.getByTestId('added')).toHaveText(`已加入：${expected}。可以继续添加下一件。`);
}

test('quick add, wardrobe list and stats, wear log, edit and delete', async ({ page }) => {
  await start(page);
  await page.getByRole('navigation').getByRole('link', { name: '我的衣橱' }).click();
  await expect(page.getByText('衣橱还是空的')).toBeVisible();
  await page.getByTestId('add-item').click();

  // Category + colour only, three times.
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.locator('form [role=alert]')).toHaveText('请先选是什么。');
  await quickAdd(page, '纯色T恤', '白', '白纯色T恤');
  await quickAdd(page, '直筒牛仔裤', '蓝', '蓝直筒牛仔裤');
  await quickAdd(page, '白色休闲鞋', '白', '白休闲鞋');

  // One from the full list with optional details.
  await page.getByText('全部品类').click();
  await page.getByRole('button', { name: '手链', exact: true }).click();
  await page.getByTestId('main-colour').getByRole('button', { name: '灰', exact: true }).click();
  await page.getByRole('button', { name: '更多资料（选填）' }).click();
  await page.getByTestId('more').getByRole('button', { name: '银色' }).click();
  await page.getByTestId('price').fill('200');
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.getByTestId('added')).toContainText('灰手链');

  await page.getByRole('link', { name: '返回' }).click();
  await expect(page.getByTestId('wardrobe-item')).toHaveCount(4);
  await expect(page.getByTestId('stats')).toContainText('共 4 件');
  await expect(page.getByTestId('slot-top')).toContainText('白纯色T恤');

  // Item page: wear log and cost per wear.
  await page.getByTestId('wardrobe-item').filter({ hasText: '灰手链' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('灰手链');
  await expect(page.getByTestId('item-details')).toContainText('银色');
  await page.getByRole('button', { name: '今天穿了' }).click();
  await expect(page.getByTestId('wear-summary')).toContainText('穿过 1 次');
  await expect(page.getByTestId('wear-summary')).toContainText('每次 RM200');

  // Edit, then delete with confirmation.
  await page.getByRole('link', { name: '修改' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('修改');
  await page.getByTestId('main-colour').getByRole('button', { name: '棕', exact: true }).click();
  await page.getByRole('button', { name: '保存' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('棕手链');
  await page.getByRole('button', { name: '删除这件' }).click();
  await page.getByRole('button', { name: '删除', exact: true }).click();
  await expect(page).toHaveURL(/\/wardrobe\/$/);
  await expect(page.getByTestId('wardrobe-item')).toHaveCount(3);
});

test('daily outfits from own clothes, weather, wear today and occasion gaps', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 3.139, longitude: 101.687 });
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({ json: { current: { temperature_2m: 31.4, precipitation: 0 } } }),
  );
  await start(page);
  await expect(page.getByTestId('outfits-empty')).toBeVisible();
  await page.getByTestId('outfits-empty').getByRole('link', { name: '添加衣服' }).click();
  await quickAdd(page, '纯色T恤', '白', '白纯色T恤');
  await quickAdd(page, '直筒牛仔裤', '蓝', '蓝直筒牛仔裤');
  await quickAdd(page, '白色休闲鞋', '白', '白休闲鞋');

  await page.getByRole('navigation').getByRole('link', { name: '今天' }).click();
  const outfit = page.getByTestId('outfit');
  await expect(outfit).toHaveCount(1);
  await expect(outfit).toContainText('白纯色T恤');
  await expect(outfit).toContainText('蓝直筒牛仔裤');
  await expect(outfit.getByTestId('score')).toContainText('规则匹配度');
  await expect(outfit.getByTestId('dims')).toHaveText('按这些算：颜色、场合；缺资料没算：合身、比例、天气');
  await expect(outfit.getByTestId('rules')).toContainText('上浅下深');

  // Optional weather (mocked Open-Meteo): now counted.
  await page.getByTestId('use-weather').click();
  await expect(page.getByTestId('weather')).toHaveText('现在 31°C，没下雨');
  await expect(outfit.getByTestId('dims')).toHaveText('按这些算：颜色、场合、天气；缺资料没算：合身、比例');

  await outfit.getByRole('button', { name: '今天穿了' }).click();
  await expect(outfit.getByRole('status')).toHaveText('已记进穿着记录。');
  await outfit.getByRole('button', { name: '喜欢', exact: true }).click();
  await expect(outfit.getByRole('status')).toHaveText('收到，已记下。');

  // Wedding: not enough, list only what is missing with links to shopping.
  await page.getByTestId('occasions').getByRole('button', { name: '婚宴' }).click();
  await expect(page.getByTestId('missing')).toBeVisible();
  await expect(page.getByTestId('need-collaredTop')).toContainText('一件有领上衣');
  await expect(page.getByTestId('need-leatherShoes')).toContainText('一双深色皮鞋');
  await expect(page.getByTestId('need-longBottom')).toHaveCount(0);
  await expect(page.getByTestId('suggest-oxfordShirt')).toHaveAttribute('href', /\/shop\//);

  // Wear log shows on the wardrobe.
  await page.getByRole('navigation').getByRole('link', { name: '我的衣橱' }).click();
  await expect(page.getByTestId('wardrobe-item').filter({ hasText: '白纯色T恤' })).toContainText('穿过 1 次');
});

test('weather failure is shown, not made up', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 3.139, longitude: 101.687 });
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ status: 500, body: 'x' }));
  await start(page);
  await page.goto('/wardrobe/add/');
  await quickAdd(page, '纯色T恤', '白', '白纯色T恤');
  await page.goto('/');
  await page.getByTestId('use-weather').click();
  await expect(page.getByTestId('weather-failed')).toHaveText('拿不到天气，这次不考虑天气。');
  await expect(page.getByTestId('weather')).toHaveCount(0);
});
