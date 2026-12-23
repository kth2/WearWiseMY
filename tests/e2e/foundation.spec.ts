import { expect, test, type Page } from '@playwright/test';

async function startAsGuest(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button').click();
  await expect(dialog).toBeHidden();
  // Onboarding starts after the notice; leave it for later.
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page).toHaveURL(/\/$/);
}

test.use({ locale: 'zh-CN' });

test('first launch shows the privacy notice, then guest mode works', async ({ page }) => {
  await startAsGuest(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
  await expect(page.getByTestId('inspiration-strip').locator('img')).toHaveCount(6);
  // Notice stays dismissed after reload.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test("shows the date of the phone, not of the day the app was built", async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-10T08:30:00'));
  await startAsGuest(page);
  await expect(page.getByTestId('today-date')).toHaveText('早上好，2月10日星期三');
});

test('bottom navigation reaches all four sections', async ({ page }) => {
  await startAsGuest(page);
  const nav = page.getByRole('navigation');
  for (const [label, heading] of [['我的衣橱', '我的衣橱'], ['购物', '购物'], ['我的资料', '我的资料'], ['今天', '今天要去哪？']] as const) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
  }
  await page.getByRole('link', { name: '看全部' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('穿搭灵感');
});

test('language and units switch and are remembered', async ({ page }) => {
  await startAsGuest(page);
  await page.goto('/me/');
  await page.getByText('English', { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Me');
  await page.getByText('Inches (in)').click();
  // The radio reflects the saved profile, so wait for the write before reloading.
  await expect(page.getByRole('radio', { name: 'Inches (in)' })).toBeChecked();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Me');
  await expect(page.getByRole('radio', { name: 'Inches (in)' })).toBeChecked();
  await page.getByRole('navigation').getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where are you off to?');
});

test('privacy page explains local storage', async ({ page }) => {
  await startAsGuest(page);
  await page.goto('/me/privacy/');
  await expect(page.getByText('IndexedDB')).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await startAsGuest(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('/wardrobe/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('我的衣橱');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
  await context.setOffline(false);
});

test('no horizontal scroll at phone width', async ({ page }) => {
  await startAsGuest(page);
  for (const path of ['/', '/wardrobe/', '/shop/', '/me/', '/inspiration/', '/me/privacy/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
