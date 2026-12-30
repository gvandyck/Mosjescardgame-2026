// Bench v2: a card that is up for trade or for sale is still yours, so it counts as collected (24 Dec 2026: with the only
// Protector up for trade, a full collection read 151 / 152).
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs held-cards
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

/* Every card as a Holo slab; The Protector as a slab or a loose copy, then up for trade or for sale. */
const setUp = (page, how) => page.evaluate(async (how) => {
  const S = window.MosjesSave, C = window.MosjesCopies; S.reset(); S.create('Gandalf');
  S.changeMe((p) => {
    Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000, collection: {}, copies: {} });
    p.slabs = window.MOSJES_DECK.cards.filter((c) => how === 'slab' || c.id !== 'protector')
      .map((c) => ({ id: 's-' + c.id, cardId: c.id, grade: 8, finish: 'holo', at: 1, scores: C.scoresFor(8, Math.random) }));
    if (how !== 'slab') C.put(p, 'protector', { finish: 'holo', scores: C.scoresFor(8, Math.random) });
  });
  const M = window.MarketService, uid = how === 'slab' ? '' : S.me().copies.protector[0].uid;
  const r = how === 'slab' ? await M.swapPost('s-protector') : how === 'loose' ? await M.swapPost('raw|protector|' + uid) : await M.listCard('protector', uid, 5000);
  return r.error || (S.me().slabs.some((s) => s.cardId === 'protector') || S.me().collection.protector ? 'still in the save' : 'held');
}, how);

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: 2 });
    for (const [how, label, goes] of [['slab', 'For trade', '#market-swap'], ['loose', 'For trade', '#market-swap'], ['sale', 'For sale', '#market']]) {
      test('The Protector ' + how + ' held by the Market still counts', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(URL);
        expect(await setUp(page, how)).toBe('held');
        const all = await page.evaluate(() => window.MOSJES_DECK.cards.length);   // every card and every Alt Art
        await page.goto(URL + '#profile');
        await expect(page.locator('.pf-stat[data-k=owned] b')).toHaveText(all + ' / ' + all);
        await page.goto(URL + '#collection');
        await expect(page.locator('.coll-counts [data-n=owned]')).toContainText(all + ' / ' + all);
        const cell = page.locator('.cell.cased', { has: page.locator('[data-cell-held]') });
        await expect(cell.locator('.count-badge')).toHaveText(label);
        if (process.env.SHOT_DIR && how === 'slab') { await cell.scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/held-' + name + '.png' }); }
        await page.locator('[data-filter=missing]').click();
        await expect(page.locator('.coll-empty')).toContainText('you have every card');
        await page.locator('[data-filter=all]').click();
        await cell.locator('.cell-btn').click();
        await expect.poll(() => page.evaluate(() => location.hash)).toBe(goes);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('swapped away: it no longer counts', async ({ page }) => {
  await page.goto(URL);
  await setUp(page, 'slab');
  const missing = await page.evaluate(() => {
    window.MosjesMarketWorld.load().swapPosts.length = 0;
    return window.MOSJES_DECK.cards.length - window.MosjesOwned.count(window.MosjesSave.me(), window.MOSJES_DECK.cards);
  });
  expect(missing).toBe(1);
});
