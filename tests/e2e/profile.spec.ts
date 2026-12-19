import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function acceptNotice(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
}

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

test('five-step onboarding with a skipped step, then profile shows the answers', async ({ page }) => {
  await acceptNotice(page);

  // 1 Age: under 18 is explained and not saved.
  await expect(page.getByText('第 1 / 5 步')).toBeVisible();
  await page.getByTestId('section-choice').getByRole('button', { name: '男装' }).click();
  await page.getByText('直接填年龄').click();
  await page.getByRole("spinbutton").fill('17');
  await page.getByRole('button', { name: '保存并继续' }).click();
  await expect(page.locator('form [role=alert]')).toContainText('18 岁以上');
  await page.getByText('出生日期', { exact: true }).first().click();
  await page.locator('input[type="date"]').fill('1988-03-10');
  await page.getByRole('button', { name: '保存并继续' }).click();

  // 2 Measurements: an unreasonable value is rejected, then fixed.
  await expect(page.getByText('第 2 / 5 步')).toBeVisible();
  await page.getByTestId('measure-height').fill('300');
  await page.getByRole('button', { name: '保存并继续' }).click();
  await expect(page.locator('form [role=alert]')).toContainText('身高');
  await page.getByTestId('measure-height').fill('172');
  await page.getByTestId('measure-waist').fill('86');
  await page.getByRole('button', { name: '保存并继续' }).click();

  // 3 Fit: skipped.
  await expect(page.getByText('第 3 / 5 步')).toBeVisible();
  await page.getByRole('button', { name: '跳过，以后再填' }).click();

  // 4 Style and colours: choose two styles and reorder.
  await expect(page.getByText('第 4 / 5 步')).toBeVisible();
  await page.getByRole('button', { name: '日常休闲' }).click();
  await page.getByRole('button', { name: '韩系' }).click();
  await page.getByRole('button', { name: '上移 韩系' }).click();
  await expect(page.getByTestId('style-order').locator('li').first()).toContainText('韩系');
  await page.getByRole('group', { name: '海军蓝' }).getByRole('button', { name: '喜欢', exact: true }).click();
  await page.getByRole('button', { name: '保存并继续' }).click();

  // 5 Occasions and budget.
  await expect(page.getByText('第 5 / 5 步')).toBeVisible();
  await page.getByRole('button', { name: '上班' }).click();
  await page.getByTestId('budget-min').fill('50');
  await page.getByTestId('budget-max').fill('150');
  await page.getByRole('button', { name: '完成' }).click();

  await expect(h1(page)).toHaveText('今日穿搭');
  await expect(page.getByTestId('setup-card')).toHaveCount(0);

  await page.goto('/me/profile/');
  await expect(page.getByTestId('age-value')).toContainText('岁 · 年龄段 35-44');
  await expect(page.getByTestId('latest-height')).toContainText('172 cm');
  await expect(page.getByTestId('latest-chest')).toContainText('未填');
  await expect(page.getByTestId('profile-fit')).toContainText('牛仔裤 标准');
  await expect(page.getByTestId('profile-style')).toContainText('韩系 › 日常休闲');
  await expect(page.getByTestId('profile-style')).toContainText('喜欢 海军蓝');
  await expect(page.getByTestId('profile-occasions')).toContainText('每件 RM50–150');
  await expect(page.getByTestId('section-value')).toHaveText('男装');
});

test('onboarding resumes where it was left', async ({ page }) => {
  await acceptNotice(page);
  await page.getByRole('button', { name: '跳过，以后再填' }).click();
  await expect(page.getByText('第 2 / 5 步')).toBeVisible();
  await page.getByRole('link', { name: '稍后再填' }).click();
  await expect(page.getByTestId('setup-card')).toContainText('继续填写个人资料');
  await page.getByRole('link', { name: '继续填写个人资料' }).click();
  await expect(page.getByText('第 2 / 5 步')).toBeVisible();
});

test('edit age and measurements; history and inches', async ({ page }) => {
  await acceptNotice(page);
  await page.getByRole('link', { name: '稍后再填' }).click();

  await page.goto('/me/profile/age/');
  await page.getByText('直接填年龄').click();
  await page.getByRole("spinbutton").fill('40');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('age-value')).toContainText('40 岁');
  await expect(page.getByTestId('profile-age')).toContainText('手动填写');

  // Switching to a date of birth replaces the manual age.
  await page.goto('/me/profile/age/');
  await page.getByText('出生日期', { exact: true }).first().click();
  await page.locator('input[type="date"]').fill('1996-01-15');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('profile-age')).toContainText('按出生日期 1996-01-15 计算');

  await page.goto('/me/profile/measurements/');
  await page.getByTestId('measure-waist').fill('88');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('latest-waist')).toContainText('88 cm');
  await page.goto('/me/profile/measurements/');
  await page.getByTestId('measure-waist').fill('85');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('latest-waist')).toContainText('85 cm');

  await page.goto('/me/profile/measurements/');
  const history = page.getByTestId('measurement-history');
  await expect(history.locator('li')).toHaveCount(2);
  await history.locator('li').nth(1).getByRole('button', { name: '删除' }).click();
  await expect(history.locator('li')).toHaveCount(1);
  await expect(history.locator('li').first()).toContainText('85 cm');

  // Inches.
  await page.goto('/me/');
  await page.getByText('英寸 in').click();
  await expect(page.getByRole('radio', { name: '英寸 in' })).toBeChecked();
  await page.goto('/me/profile/');
  await expect(page.getByTestId('latest-waist')).toContainText('33.5 in');
  await page.goto('/me/profile/measurements/');
  await page.getByTestId('measure-waist').fill('34');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('latest-waist')).toContainText('34 in');
});

test('body and hair choices are optional and saved', async ({ page }) => {
  await acceptNotice(page);
  await page.getByRole('link', { name: '稍后再填' }).click();
  await page.goto('/me/profile/body/');
  await page.getByTestId('hair-density').getByRole('button', { name: '头顶头发较少' }).click();
  await page.getByTestId('hair-density').getByRole('button', { name: '发际线后移' }).click();
  await page.getByTestId('body-silhouette').getByRole('button', { name: '不确定' }).click();
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('profile-body')).toContainText('已选 2 项');
  await page.goto('/me/profile/body/');
  await expect(page.getByTestId('hair-density').getByRole('button', { name: '头顶头发较少' })).toHaveAttribute('aria-pressed', 'true');
});

test('profile is readable offline in English', async ({ page, context }) => {
  await acceptNotice(page);
  await page.getByRole('link', { name: '稍后再填' }).click();
  await page.goto('/me/profile/measurements/');
  await page.getByTestId('measure-height').fill('170');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByTestId('latest-height')).toContainText('170 cm');
  await page.goto('/me/');
  await page.getByText('English', { exact: true }).click();
  await expect(h1(page)).toHaveText('Me');
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready) !== null);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('/me/profile/');
  await expect(h1(page)).toHaveText('Profile');
  await expect(page.getByTestId('latest-height')).toContainText('170 cm');
  await context.setOffline(false);
});
