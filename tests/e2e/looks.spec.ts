import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
}

test("today's look links straight to the shops", async ({ page }) => {
  await start(page);
  const card = page.getByTestId('today-look');
  await expect(card).toBeVisible();
  const first = await page.getByTestId('today-look-style').textContent();
  await page.getByTestId('today-look-next').click();
  await expect(page.getByTestId('today-look-style')).not.toHaveText(first ?? '');
  // Every shop is reachable from here, for each piece.
  const shops = page.getByTestId('today-shops');
  for (const id of ['uniqlo', 'shopee', 'lazada', 'taobao', 'pinduoduo', 'temu', 'padini', 'hm']) await expect(shops.getByTestId(`look-link-${id}`)).toBeVisible();
  await expect(shops.getByTestId('shops-clothes')).toContainText('服装店');
  await expect(shops.getByTestId('shops-market')).toContainText('网购平台');
  await card.getByTestId('today-piece').nth(1).click();
  await expect(card.getByTestId('today-piece').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await shops.getByTestId('look-add').click();
  await expect(shops.getByTestId('in-list')).toBeVisible();
  await page.getByTestId('today-look-shop').click();
  await expect(page).toHaveURL(/\/inspiration\/style\/\?id=[a-z-]+&s=(women|men)#shop$/);
  const shop = page.getByTestId('shop-the-look');
  await expect(shop).toBeVisible();
  expect(await shop.getByTestId('look-piece').count()).toBeGreaterThanOrEqual(3);
});

test('shop the Japanese look at UNIQLO and add a piece to the list', async ({ page }) => {
  await start(page);
  await page.goto('/inspiration/style/?id=jp-minimal&s=men');
  const shop = page.getByTestId('shop-the-look');
  await expect(shop.getByRole('button', { name: '男装', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const piece = shop.getByTestId('look-piece').first();
  await expect(piece).toContainText('T恤');
  const uniqlo = piece.getByTestId('look-link-uniqlo');
  await expect(uniqlo).toHaveAttribute('href', 'https://www.uniqlo.com/my/en/search?q=men%20relaxed%20fit%20plain%20crew%20neck%20t-shirt%20black');
  await expect(uniqlo).toHaveAttribute('target', '_blank');
  await expect(piece.getByTestId('look-link-shopee')).toHaveAttribute('href', /japanese%20style/);
  await expect(piece.getByTestId('look-link-brandsoutlet')).toHaveAttribute('href', 'https://www.padini.com/brands/brands-outlet/shopby/men-round_neck-relax_fit.html');
  await expect(piece.getByTestId('look-link-decathlon')).toHaveAttribute('href', 'https://www.decathlon.my/search?query=men%20t-shirt%20black');
  await piece.getByTestId('look-add').click();
  await expect(piece.getByTestId('in-list')).toBeVisible();
  await shop.getByRole('link', { name: '打开购物清单' }).click();
  await expect(page).toHaveURL(/\/shop\/list\/$/);
  await expect(page.getByText('T恤').first()).toBeVisible();

  await page.goto('/inspiration/style/?id=jp-minimal');
  await page.getByTestId('shop-the-look').getByRole('button', { name: '女装', exact: true }).click();
  await expect(page.getByTestId('shop-the-look').getByTestId('look-piece').first()).toContainText('T恤');
  await expect(page.getByTestId('shop-the-look').getByTestId('look-piece').first().getByTestId('look-link-uniqlo')).toHaveAttribute('href', /q=women/);
});
