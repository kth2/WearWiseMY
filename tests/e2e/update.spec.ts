import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';

test.use({ locale: 'zh-CN' });

// Its own copy of the built app, so publishing a "new version" doesn't disturb the other tests.
const PORT = 4174;
const URL = `http://localhost:${PORT}`;
let dir: string;
let server: ChildProcess;

test.beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'wearwise-'));
  cpSync('out', path.join(dir, 'out'), { recursive: true });
  server = spawn(process.execPath, [path.resolve('scripts/serve.mjs')], { cwd: dir, env: { ...process.env, PORT: String(PORT) } });
  await expect.poll(() => fetch(URL).then((r) => r.ok, () => false)).toBe(true);
});

test.afterAll(() => {
  server.kill();
  rmSync(dir, { recursive: true, force: true });
});

function publish(from: string, to: string) {
  const edit = (f: string, change: (s: string) => string) => writeFileSync(path.join(dir, 'out', f), change(readFileSync(path.join(dir, 'out', f), 'utf8')));
  edit('index.html', (s) => s.replace(`<title>${from}</title>`, `<title>${to}</title>`));
  edit('sw.js', (s) => s.replace(/const CACHE = '[^']+'/, `const CACHE = 'wearwise-${to.replace(/\W/g, '')}'`));
}

test('opens from the phone, then offers a new version and switches when tapped', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('dialog').getByRole('button').click();
  await page.getByRole('link', { name: '先逛逛' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.getByTestId('update-bar')).toHaveCount(0);

  publish('WearWise MY', 'New version');
  await page.reload();
  // The saved version opens first; the new one downloads behind it.
  await expect(page).toHaveTitle('WearWise MY');
  await expect(page.getByTestId('update-bar')).toContainText('有新版本了');
  await page.getByTestId('update-now').click();
  await expect(page).toHaveTitle('New version');
  await expect(page.getByTestId('update-bar')).toHaveCount(0);
  expect(await page.evaluate(() => caches.keys())).toContain('wearwise-Newversion');
  expect((await page.evaluate(() => caches.keys())).filter((k) => !k.includes('photos'))).toHaveLength(1);
});
