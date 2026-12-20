// Bench v2 (7 Dec 2026): the 2-minute undo on a phone. The resale wait is off (Gandalf, 7 Dec: sell what you buy at once);
// the countdown tests below switch it on, so it still works if it is ever wanted again.
// Run: BENCH_PORT=5663 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs resale-wait
// Screenshot: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const MIN = 60e3;

async function seeded(page, waitMinutes = 0) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((wait) => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld;
    if (wait) window.MosjesMarketConfig.resaleWaitMinutes = wait;
    S.reset(); W.reset(); S.create('Coert');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 20000; p.slabs = []; });
    W.tick();
    W.load().stock.push({ id: 'shop1', cardId: 'michelle-iron-tuk', grade: 9, finish: 'holo', holo: true, scores: C.scoresFor(9, Math.random), cert: 90002, at: 1, inAt: 1 });
    W.save();
  }, waitMinutes);
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const go = (page, r) => page.evaluate((x) => { location.hash = x; }, r);
const jump = (page, ms) => page.evaluate((x) => window.MarketService.dev.jump(x), ms);
async function buy(page) {
  // 20 Dec: no shelf row on the board; a Market slab is bought on its card's own page.
  const cardId = await page.evaluate(async () => (await window.MarketService.getStock()).stock.find((x) => x.id === 'shop1').cardId);
  await page.evaluate((id) => window.MosjesMarketScreens.open(id), cardId);
  await page.locator('#screen [data-stock="shop1"]').dispatchEvent('click');
  await page.locator('.mk-confirm [data-c=yes]').click();
}

test('buy → Undo in the toast gives the full price back', async ({ page }) => {
  const errors = await seeded(page);
  await buy(page);
  const toast = page.locator('.bh-toast');
  await expect(toast).toContainText('Bought');
  await expect(toast.locator('[data-undo]')).toContainText(/Undo · [12]:\d\d/);
  await toast.locator('[data-undo]').click();
  await expect(page.locator('.bh-toast')).toContainText('You got');
  const p = await me(page);
  expect(p.coins).toBe(20000);
  expect(p.slabs).toHaveLength(0);
  expect(await page.evaluate(async () => (await window.MarketService.getStock()).stock.some((x) => x.id === 'shop1'))).toBe(true);   // back in the Market
  expect(errors).toEqual([]);
});

test('a bought slab can be sold at once: no countdown, no count of sales left', async ({ page }) => {
  const errors = await seeded(page);
  await buy(page);
  await go(page, 'slabs');
  const tile = page.locator('#screen .slab-grid .slab-tile');
  await expect(tile).toHaveCount(1);
  await expect(page.locator('#screen [data-wait]')).toHaveCount(0);
  await tile.click();
  const sell = page.locator('#screen [data-do=sell]');
  await expect(sell).toBeEnabled();
  await expect(sell).toHaveText(/^Sell for [\d.]+$/);
  await sell.click();
  await expect(page.locator('#screen [data-do=quick]')).toBeEnabled();
  await expect(page.locator('#screen [data-quick-left]')).toHaveCount(0);
  await page.locator('#screen [data-do=quick]').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('#screen .mk-done')).toContainText('you got');
  expect((await me(page)).slabs).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('the countdown on the tile and the Sell button, live: no reload when the hour is over', async ({ page }) => {
  const errors = await seeded(page, 60);
  await buy(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/resale-toast-phone.png' });
  await go(page, 'slabs');
  const tile = page.locator('#screen .slab-grid .slab-tile');
  await expect(tile.locator('[data-wait]')).toHaveText('Can sell in 60 min');
  await expect(page.locator('#screen .slab-grid [data-undo]')).toBeVisible();
  if (SHOTS) { await page.locator('.bh-toast [data-do=bh-close]').click(); await page.locator('#screen .slab-grid [data-undo]').evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: SHOTS + '/resale-vault-phone.png' }); }
  await tile.click();
  const sell = page.locator('#screen [data-do=sell]');
  await expect(sell).toBeDisabled();
  await expect(sell).toHaveText('Can sell in 60 min');
  await expect(page.locator('#screen .detail-actions [data-undo]')).toContainText('Undo');
  if (SHOTS) { await page.locator('#screen .detail-actions').scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/resale-wait-phone.png' }); }
  await jump(page, 18 * MIN);
  await expect(sell).toHaveText('Can sell in 42 min');
  await expect(page.locator('#screen .detail-actions [data-undo]')).toHaveCount(0);   // 2 minutes are long over
  await jump(page, 43 * MIN);
  await expect(sell).toBeEnabled();
  await expect(sell).toHaveText('Sell this slab');
  await sell.click();
  await expect(page.locator('#screen [data-do=quick]')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('the Sell sheet of a waiting slab opens up by itself, and the Collection shows the wait and the Undo', async ({ page }) => {
  const errors = await seeded(page, 60);
  await buy(page);
  await go(page, 'collection');
  const slab = page.locator('#screen .vault [data-slab="shop1"]');
  await expect(slab.locator('[data-wait]')).toHaveText('Can sell in 60 min');
  await slab.click();
  await expect(page.locator('.mk-look [data-undo]')).toContainText('Undo');
  await page.locator('.mk-look [data-look=close]').first().click();
  await page.evaluate(() => window.MosjesMarketSell.open('shop1'));
  await expect(page.locator('#screen .mk-listed')).toContainText('Can sell in 60 min');
  await expect(page.locator('#screen [data-do=quick]')).toHaveCount(0);
  await jump(page, 61 * MIN);
  await expect(page.locator('#screen [data-do=quick]')).toBeEnabled();
  expect(errors).toEqual([]);
});
