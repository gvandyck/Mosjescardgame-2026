// 7 Dec 2026: on a 390 px phone an "On the shelf" row could be wider than the screen (name squeezed, price twice + Buy).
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
  await expect(page.locator('#screen .mk-shelf .mk-offer')).toHaveCount(4);
  const wide = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#screen .mk-shelf .mk-offer')];
    return { rows: rows.map((r) => r.scrollWidth - r.clientWidth).filter((d) => d > 0), page: document.documentElement.scrollWidth,
      buttonsOut: rows.filter((r) => r.querySelector('[data-stockbuy]').getBoundingClientRect().right > r.getBoundingClientRect().right).length };
  });
  expect(wide.rows).toEqual([]);
  expect(wide.buttonsOut).toBe(0);
  expect(wide.page).toBeLessThanOrEqual(390);
  await expect(page.locator('#screen .mk-shelf [data-stockbuy]').first()).toContainText(/Buy for [\d.,\s]+/);
});
