import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'zh-CN' });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button').click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole('link', { name: '先逛逛' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今天要去哪？');
}

async function quickAdd(page: Page, item: string, colour: string, expected: string) {
  await page.getByTestId('basics').getByRole('button', { name: item, exact: true }).click();
  await page.getByTestId('main-colour').getByRole('button', { name: colour, exact: true }).click();
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.getByTestId('added')).toHaveText(`${expected}放进衣橱了。还有别的吗？`);
}

test('quick add, wardrobe list and stats, wear log, edit and delete', async ({ page }) => {
  await start(page);
  await page.getByRole('navigation').getByRole('link', { name: '我的衣橱' }).click();
  await expect(page.getByText(/衣橱还是空的/)).toBeVisible();
  await page.getByTestId('add-item').click();

  // Category + colour only, three times.
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.locator('form [role=alert]')).toHaveText('先选一下是哪一种。');
  await quickAdd(page, 'T恤', '白', '白色T恤');
  await quickAdd(page, '直筒牛仔裤', '蓝', '蓝色直筒牛仔裤');
  await quickAdd(page, '休闲鞋', '白', '白色休闲鞋');

  // One from the full list with optional details.
  await page.getByText('看全部种类').click();
  await page.getByRole('button', { name: '手链', exact: true }).click();
  await page.getByTestId('main-colour').getByRole('button', { name: '灰', exact: true }).click();
  await page.getByRole('button', { name: '再写详细一点（选填）' }).click();
  await page.getByTestId('more').getByRole('button', { name: '银色' }).click();
  await page.getByTestId('price').fill('200');
  await page.getByRole('button', { name: '加入衣橱' }).first().click();
  await expect(page.getByTestId('added')).toContainText('灰色手链');

  await page.getByRole('link', { name: '返回' }).click();
  await expect(page.getByTestId('wardrobe-item')).toHaveCount(4);
  await expect(page.getByText('共 4 件')).toBeVisible();
  await expect(page.getByTestId('slot-top')).toContainText('白色T恤');

  // Item page: wear log and cost per wear.
  await page.getByTestId('wardrobe-item').filter({ hasText: '灰色手链' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('灰色手链');
  await expect(page.getByTestId('item-details')).toContainText('银色');
  await page.getByRole('button', { name: '今天穿了' }).click();
  await expect(page.getByTestId('wear-summary')).toContainText('穿过 1 次');
  await expect(page.getByTestId('wear-summary')).toContainText('每次 RM200');

  // Edit, then delete with confirmation.
  await page.getByRole('link', { name: '修改' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('修改');
  await page.getByTestId('main-colour').getByRole('button', { name: '棕', exact: true }).click();
  await page.getByRole('button', { name: '保存' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('棕色手链');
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
  await quickAdd(page, 'T恤', '白', '白色T恤');
  await quickAdd(page, '直筒牛仔裤', '蓝', '蓝色直筒牛仔裤');
  await quickAdd(page, '休闲鞋', '白', '白色休闲鞋');

  await page.getByRole('navigation').getByRole('link', { name: '今天' }).click();
  const outfit = page.getByTestId('outfit');
  await expect(outfit).toHaveCount(1);
  await expect(outfit).toContainText('白色T恤');
  await expect(outfit).toContainText('蓝色直筒牛仔裤');
  await expect(outfit.getByTestId('score')).toContainText('搭配规则符合');
  await expect(outfit.getByTestId('dims')).toHaveText('这次看了：颜色、场合；还没有资料所以没看：合身、比例、天气');
  await expect(outfit.getByTestId('rules')).toContainText('上浅下深');

  // Optional weather (mocked Open-Meteo): now counted.
  await page.getByTestId('use-weather').click();
  await expect(page.getByTestId('weather')).toHaveText('现在 31°C，没下雨');
  await expect(outfit.getByTestId('dims')).toHaveText('这次看了：颜色、场合、天气；还没有资料所以没看：合身、比例');

  await outfit.getByRole('button', { name: '今天就穿这套' }).click();
  await expect(outfit.getByRole('status')).toHaveText('好，已经帮你记下今天穿了这套。');
  await outfit.getByRole('button', { name: '喜欢', exact: true }).click();
  await expect(outfit.getByRole('status')).toHaveText('记住了，你喜欢这套。');

  // Wedding: not enough, list only what is missing with links to shopping.
  await page.getByTestId('occasions').getByRole('button', { name: '婚宴' }).click();
  await expect(page.getByTestId('missing')).toBeVisible();
  await expect(page.getByTestId('need-collaredTop')).toContainText('一件有领上衣');
  await expect(page.getByTestId('need-leatherShoes')).toContainText('一双深色皮鞋');
  await expect(page.getByTestId('need-longBottom')).toHaveCount(0);
  await expect(page.getByTestId('suggest-oxfordShirt')).toHaveAttribute('href', /\/shop\//);

  // Wear log shows on the wardrobe.
  await page.getByRole('navigation').getByRole('link', { name: '我的衣橱' }).click();
  await expect(page.getByTestId('wardrobe-item').filter({ hasText: '白色T恤' })).toContainText('穿过 1 次');
});

test('weather failure is shown, not made up', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 3.139, longitude: 101.687 });
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ status: 500, body: 'x' }));
  await start(page);
  await page.goto('/wardrobe/add/');
  await quickAdd(page, 'T恤', '白', '白色T恤');
  await page.goto('/');
  await page.getByTestId('use-weather').click();
  await expect(page.getByTestId('weather-failed')).toHaveText('现在查不到天气，这次先不管天气。');
  await expect(page.getByTestId('weather')).toHaveCount(0);
});

test('own photo: a big one is made smaller, an unreadable one is refused, an old unreadable one shows the example', async ({ page }) => {
  await start(page);
  await page.goto('/wardrobe/add/');
  // A 3000×2000 picture, like one from a phone camera.
  const big = await page.evaluate(async () => {
    const c = new OffscreenCanvas(3000, 2000);
    const g = c.getContext('2d')!;
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `hsl(${(i * 47) % 360} 70% 50%)`;
      g.fillRect((i * 131) % 3000, (i * 77) % 2000, 60, 60);
    }
    return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 })).arrayBuffer())];
  });
  await page.getByTestId('photo').setInputFiles({ name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.alloc(2000, 7) });
  await expect(page.getByRole('alert').filter({ hasText: 'HEIC' })).toBeVisible();
  await expect(page.getByTestId('photo-preview')).toHaveCount(0);
  await page.getByTestId('photo').setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(big) });
  await expect(page.getByTestId('photo-preview')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'HEIC' })).toHaveCount(0);
  await quickAdd(page, 'T恤', '白', '白色T恤');
  await page.getByRole('link', { name: '返回' }).click();
  const photo = page.getByTestId('wardrobe-item').locator('[data-photo="own"] img');
  await expect.poll(() => photo.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(1200);

  // One saved by an earlier version in a format the browser can't show.
  await page.evaluate(
    () =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open('wearwise-my');
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('photos', 'readwrite');
          const store = tx.objectStore('photos');
          const all = store.getAll();
          all.onsuccess = () => store.put({ ...all.result[0], blob: new Blob([new Uint8Array(500)], { type: 'image/heic' }) });
          tx.oncomplete = () => {
            open.result.close();
            done();
          };
        };
      }),
  );
  await page.reload();
  await expect(page.getByTestId('wardrobe-item').locator('[data-photo="example"] img')).toBeVisible();
  await page.getByTestId('wardrobe-item').click();
  await expect(page.getByText('这张照片的格式打不开，先用示意照片代替。')).toBeVisible();
});
