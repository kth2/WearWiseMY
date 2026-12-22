import { expect, test } from '@playwright/test';

test.use({
  locale: 'zh-CN',
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
});

test('on Android, Taobao links open the Taobao app with the website as fallback; other shops unchanged', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await page.getByRole('link', { name: '先逛逛' }).click();
  await page.goto('/inspiration/style/?id=tokyo-street&s=women');
  await page.getByTestId('shop-the-look').getByTestId('look-open').nth(1).click();
  const taobao = page.getByTestId('shop-the-look').getByTestId('look-link-taobao').first();
  await expect(taobao).toHaveAttribute('href', /^intent:\/\/s\.taobao\.com\?q=.+#Intent;scheme=taobao;package=com\.taobao\.taobao;S\.browser_fallback_url=https%3A%2F%2Fs\.taobao\.com%2Fsearch%3Fq%3D.+;end$/);
  await expect(page.getByTestId('shop-the-look').getByTestId('look-link-pinduoduo').first()).toHaveAttribute('href', /^intent:\/\/com\.xunmeng\.pinduoduo\/search_result\.html\?search_key=.+#Intent;scheme=pinduoduo;package=com\.xunmeng\.pinduoduo;/);
  await expect(page.getByTestId('shop-the-look').getByTestId('look-link-shopee').first()).toHaveAttribute('href', /^https:\/\/shopee\.com\.my\/search/);
});
