// Gandalf, 26 Dec 2026: The Protector's price moves with how many copies of that foil exist. Phone and desktop.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs protector-supply
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local', SHOTS = process.env.SHOT_DIR;
for (const [name, viewport, mobile] of [['phone', { width: 395, height: 731 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });
    test('the only Wavey Protector is dearest; with 2 and with 4 copies its slab page shows less', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => { MosjesSave.reset(); MosjesSave.create('Gandalf'); MosjesCollection.giveStarter('sterke-jongens'); });
      const withCopies = async (n) => {
        await page.evaluate((copies) => {
          const ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, slabs = [];
          for (let i = 1; i <= copies; i++) slabs.push({ id: 'p' + i, cardId: 'protector', grade: i > 1 ? 8 : 10, finish: 'wavey', holo: true, scores: ten, cert: 100 + i, at: i, topper: i > 1 ? undefined : { no: 1, of: 1 } });
          MosjesSave.changeMe((p) => { p.slabs = JSON.parse(JSON.stringify(slabs)); });
          MosjesSlabs.open('p1');
        }, n);
        await expect(page.locator('body')).toHaveAttribute('data-route', 'slab');
        await page.waitForTimeout(900);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/protector-' + name + '-' + n + '.png' });
        const sell = await page.evaluate(() => MarketService.sellNow(MosjesSave.me().slabs[0]));
        const shown = ((await page.locator('.detail-page').innerText()).match(/\d{1,3}([.,]\d{3}){2}/g) || []).map((x) => +x.replace(/\D/g, ''));
        expect(shown.some((x) => Math.abs(x / sell - 1) < 0.001), shown + ' / ' + sell).toBe(true);   // the price swings a few coins a second
        return sell;
      };
      const one = await withCopies(1), two = await withCopies(2), four = await withCopies(4);
      expect(one / four).toBeCloseTo(1.5, 2);
      expect(two / four).toBeCloseTo(1.2, 2);
      /* The Sell sheet says how far under the price today's offer is (Gandalf, 31 Dec: the shop bargains from 100.000 coins). */
      await page.evaluate(() => MosjesMarketSell.open('p1'));
      await expect(page.locator('[data-offer]')).toHaveText(/^Today the shop offers (7|9)\d% of [\d.,]+\. New offer tomorrow\.$/);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/offer-' + name + '.png' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  });
}
