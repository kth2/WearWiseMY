import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await page.getByRole('link', { name: '稍后再填' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日穿搭');
}

test('without AI: rule recommendations, three looks with shop links', async ({ page }) => {
  await start(page);
  await page.getByTestId('recommend-link').click();
  await expect(page.getByTestId('recommend-no-ai')).toBeVisible();
  await page.getByRole('button', { name: '上班', exact: true }).click();
  await page.getByTestId('recommend-run').click();
  await expect(page.getByTestId('recommend-source')).toContainText('按规则推荐');
  const looks = page.getByTestId('recommend-look');
  await expect(looks).toHaveCount(3);
  await expect(looks.first().getByTestId('look-piece').first()).toBeVisible();
  await expect(looks.first().getByTestId('look-link-uniqlo').first()).toHaveAttribute('href', /uniqlo/);
});

test('with AI (Agnes mocked): sends only the profile choices, shows AI looks', async ({ page }) => {
  const bodies: string[] = [];
  await page.route('https://apihub.agnes-ai.com/**', async (route) => {
    const body = route.request().postData() ?? '';
    bodies.push(body);
    const content = body.includes('Reply exactly')
      ? '{"ok": true}'
      : JSON.stringify({
          looks: [
            { style: 'kr-office', section: 'women', title: '冷气房通勤', why: '薄西装外套在冷气房刚好。', pieces: [{ catalog: 'blouse', colour: 'white', fit: 'regular' }, { catalog: 'trousers', colour: 'navy' }, { catalog: 'blazer', colour: 'beige' }] },
            { style: 'jp-office', section: 'women', title: '日系上班', why: '简单。', pieces: [{ catalog: 'cardigan', colour: 'grey' }, { catalog: 'trousers', colour: 'black' }] },
          ],
        });
    await route.fulfill({ json: { choices: [{ message: { content } }] } });
  });
  await start(page);
  await page.goto('/me/ai/');
  await page.getByText('Agnes AI', { exact: true }).click();
  await page.getByTestId('ai-key').fill('TEST-AGNES');
  await page.getByTestId('ai-test').click();
  await expect(page.getByTestId('ai-status')).toHaveText('连接成功。');

  await page.goto('/recommend/');
  await expect(page.getByTestId('recommend-disclosure')).toContainText('Agnes AI');
  await page.getByRole('button', { name: '看会发送什么' }).click();
  await expect(page.getByTestId('recommend-facts')).toContainText('"occasion": "daily"');
  await page.getByTestId('recommend-note').fill('公司冷气很冷');
  await page.getByTestId('recommend-run').click();
  await expect(page.getByTestId('recommend-source')).toContainText('由 AI');
  const looks = page.getByTestId('recommend-look');
  await expect(looks).toHaveCount(2);
  await expect(looks.first()).toContainText('冷气房通勤');
  await expect(looks.first()).toContainText('薄西装外套在冷气房刚好。');
  await expect(looks.first().getByTestId('look-piece')).toHaveCount(3);
  const sent = bodies.at(-1)!;
  expect(sent).toContain('公司冷气很冷');
  expect(sent).not.toMatch(/dateOfBirth|bodySelfDescribed/);
});
