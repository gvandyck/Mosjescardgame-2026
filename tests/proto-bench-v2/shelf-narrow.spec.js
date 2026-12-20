// 7 Dec 2026: on a 390 px phone an "On the shelf" row could be wider than the screen (name squeezed, price twice + Buy).
// 20 Dec: the shelf row is gone from the board; these slabs are now listed on each card's page, which must fit just the same.
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('a shelf row with a long name and a big price stays inside a 390 px phone', async ({ page }) => {
  await page.goto('/prototypes/bench-v2/index.html?local&dev');
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld;
    S.reset(); W.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
    const st = W.load();
    st.bots = false;
    st.stock = ['gandoe-cloude-wizard', 'ronald-dr-phill-osoof', 'jeffrey-silent-gambler', 'martin-precision-driver'].map((id, i) =>
      ({ id: 's' + i, cardId: id, grade: 10, finish: 'confetti', holo: true, scores: C.scoresFor(10, Math.random), cert: i + 1, at: W.now(), inAt: W.now() }));
    W.save();
    location.hash = 'market';
  });
  await expect(page.locator('#screen .mk-today')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  for (const id of ['gandoe-cloude-wizard', 'martin-precision-driver']) {
    await page.evaluate((x) => window.MosjesMarketScreens.open(x), id);
    await expect(page.locator('#screen .mk-forsale .mk-offer')).toHaveCount(1);
    const wide = await page.evaluate(() => {
      const r = document.querySelector('#screen .mk-forsale .mk-offer');
      return { row: r.scrollWidth - r.clientWidth, out: r.querySelector('[data-stock]').getBoundingClientRect().right > r.getBoundingClientRect().right, page: document.documentElement.scrollWidth };
    });
    expect(wide.row).toBeLessThanOrEqual(0);
    expect(wide.out).toBe(false);
    expect(wide.page).toBeLessThanOrEqual(390);
    await expect(page.locator('#screen .mk-forsale [data-stock]')).toContainText(/Buy for [\d.,\s]+/);
  }
});
