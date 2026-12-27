// Bench v2: the save has a hard size limit, so the Shop and Pack opening stop before it (Gandalf, 14 Dec 2026).
// The limit is lowered here; the auto opener's own stop: auto-open.spec.js.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs save-full
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const FULL = 'Save almost full: sell some cards';

async function player(page, packs = {}) {
  await page.goto(URL);
  await page.evaluate((pk) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 5000; p.packs = pk; });
  }, packs);
}
/* Room for n more packs of five cards. */
const room = (page, n) => page.evaluate((k) => { const S = window.MosjesStore; S.saveMax = S.saveSize() + k * 5 * 150 + 100; }, n);
const buy = (page, n) => page.evaluate((k) => window.MosjesStore.buy('obby-crew', k), n);
const me = (page) => page.evaluate(() => { const p = window.MosjesSave.me(); return { coins: p.coins, packs: p.packs['obby-crew'] || 0 }; });

test('you cannot buy more packs than the save has room for', async ({ page }) => {
  await player(page, { 'obby-crew': 2 });
  await room(page, 7);   // 2 are waiting, so 5 more
  expect((await buy(page, 6)).error).toBe('Your save only has room for 5 more.');
  expect(await me(page)).toEqual({ coins: 5000, packs: 2 });
  expect((await buy(page, 5)).ok).toBe(true);
  expect((await buy(page, 1)).error).toBe('Your unopened packs need the last space: sell some cards');
  expect(await me(page)).toEqual({ coins: 3750, packs: 7 });
});

test('the Shop says why, under the pack', async ({ page }) => {
  await player(page);
  await room(page, 0);
  await page.evaluate(() => { location.hash = '#store'; });
  await page.locator('[data-pack="obby-crew"] [data-do=buy]').click();
  await page.locator('[data-c=yes]').click();
  await expect(page.locator('[data-pack="obby-crew"] .err')).toHaveText(FULL);
  expect((await me(page)).coins).toBe(5000);
});

test('a full save keeps the pack shut, by button, drag or key', async ({ page }, info) => {
  await player(page, { 'obby-crew': 3 });
  await room(page, 0);
  await page.evaluate(() => { location.hash = '#packs'; });
  await expect(page.locator('.rip-status')).toHaveText(FULL);
  await expect(page.locator('.ripgo')).toHaveCount(0);
  const box = await page.locator('.rip-pack').boundingBox();
  await page.mouse.move(box.x + 5, box.y + box.height * 0.1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width, box.y + box.height * 0.1, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await expect(page.locator('.rip-pack.ripped')).toHaveCount(0);
  expect((await me(page)).packs).toBe(3);
  await page.screenshot({ path: info.outputPath('full.png') });
  await page.getByRole('button', { name: 'To collection' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'collection');
});
