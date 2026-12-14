// Bench v2 (Gandalf, 14 Dec 2026): signed in, the account chip shows the chosen profile picture, also after the page is
// loaded again and the choice comes from the cloud save. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved } from './emu.js';

test.beforeEach(async ({ request }) => { await wipe(request); });

test('The chip shows the picture of the cloud save after a fresh load', async ({ browser }) => {
  const open = [];
  const page = await join(browser, open, 'coert@test.nl', 'Coert');
  const chip = page.locator('.dash-top .who .avatar');
  await expect(chip).toHaveText('CO');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex = Object.assign({}, p.flex, { own: { 'pic-water': 1 }, wear: { pic: 'pic-water' } }); }));
  await saved(page);
  await page.reload();
  await expect(chip.locator('img')).toHaveAttribute('src', 'img/pics/water.webp', { timeout: 20000 });
  await expect.poll(() => chip.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  if (process.env.SHOT_DIR) await page.locator('.dash-top .who').screenshot({ path: process.env.SHOT_DIR + '/chip-cloud.png' });
  expect(page.errors).toEqual([]);
  await Promise.all(open.map((c) => c.close()));
});
