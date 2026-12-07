// Gandalf (7 Dec 2026): "visit the website at 13:37 to click on BUY PACK for FREE", one a day.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('13:37 Dutch time (server clock): one free booster, gone at 13:38', async ({ page }) => {
  // The game reads the server's Date header: fake it. 12:37:50 UTC = 13:37:50 in Amsterdam in December.
  let server = 'Mon, 07 Dec 2026 12:37:50 GMT';
  await page.route(/index\.html\?t=/, (route) => route.fulfill({ status: 200, headers: { date: server } }));
  const banner = page.locator('#screen .lucky button');
  const packs = () => page.evaluate(() => window.MosjesSave.me().packs['obby-crew'] || 0);

  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect(banner).toContainText('BUY PACK for FREE');
  await page.screenshot({ path: test.info().outputPath('lucky.png') });
  const before = await packs();
  await banner.evaluate((b) => { b.click(); b.click(); });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  expect(await packs()).toBe(before + 1);

  // Same day, same minute: claimed, so no banner again.
  await page.goto(URL + '#dashboard');
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(banner).toHaveCount(0);

  // The next day it is back while the page is open, and leaves by itself at 13:38.
  server = 'Tue, 08 Dec 2026 12:37:55 GMT';
  await page.reload();
  await expect(banner).toBeVisible();
  await expect(banner).toHaveCount(0, { timeout: 12000 });
});
