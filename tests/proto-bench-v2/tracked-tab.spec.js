// Bench v2 "Tracked" tab in the Market's All cards (Gandalf, 1 Jan 2027: "just add a 'tracked' tab in this"): the cards you track,
// next to Energy. Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/tracked-tab.spec
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
for (const [size, w, h] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(size, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 2 });
    test('the Tracked tab shows the cards you track, the ones for sale first', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto('/prototypes/bench-v2/index.html?local&dev');
      await page.evaluate(async () => {
        const S = window.MosjesSave, W = window.MosjesMarketWorld, T = window.MosjesTrack;
        S.reset(); W.reset(); S.create('Gandalf');
        window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
        S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
        const st = W.load();
        st.stock.push({ id: 't1', cardId: 'ming-natural', grade: 9, finish: 'holo', holo: true, scores: window.MosjesCopies.scoresFor(9, Math.random), cert: 1, at: W.now(), inAt: W.now() });
        W.save();
        await T.set('gandoe-destroyer', { slabs: true, loose: false, off: [] });
        await T.set('ming-natural', { slabs: true, loose: true, off: [] });
        location.hash = 'market';
      });
      const tab = page.locator('.mk-kinds [data-kind=tracked]'), cells = page.locator('#screen .mk-cell');
      await expect(tab).toHaveText('Tracked 2');
      await tab.click();
      await expect(tab).toBeInViewport({ ratio: 0.9 });   // a phone swipes the tabs: they stay where they were
      await expect(cells).toHaveCount(2);
      await expect(page.locator('.mk-tracked')).toBeHidden();   // not twice on one page
      await expect(cells.first().locator('[data-card]')).toHaveAttribute('data-card', 'ming-natural');
      await expect(cells.first()).toContainText('1 slab');
      if (SHOTS) { await page.locator('.mk-board').evaluate((e) => e.scrollIntoView()); await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/' + size + '-tracked.png' }); }
      /* Stop tracking one: the tab follows at once */
      for (const left of [1, 0]) {
        await cells.first().locator('[data-track]').click();
        await page.locator('.mk-confirm [data-stop]').click();
        await expect(tab).toHaveText('Tracked ' + left);
        await expect(cells).toHaveCount(left);
      }
      await expect(page.locator('.mk-empty')).toHaveText('You track no cards yet. Press Track under a card.');
      await page.locator('.mk-kinds [data-kind=all]').click();
      await expect(cells.first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
