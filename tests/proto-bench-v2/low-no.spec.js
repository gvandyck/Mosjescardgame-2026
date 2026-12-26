// Gandalf, 26 Dec 2026: No. 1 breaks in the Slab Studio, No. 2 stays No. 2 but its "Sell for" goes up. Phone and desktop.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'low-no\.spec'
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local', SHOTS = process.env.SHOT_DIR;
for (const [name, viewport, mobile] of [['phone', { width: 395, height: 731 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });
    test('the No. 2 slab page shows the higher price after No. 1 broke, and still says No. 2', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(async () => {
        const S = MosjesSave, ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
        let total = 0;
        for (let i = 1; i < 8; i++) total += MosjesLevelRules.need(i);
        S.reset(); S.create('Gandalf'); MosjesCollection.giveStarter('sterke-jongens');
        for (const n of [1, 2]) {
          const s = { id: 'h' + n, cardId: 'ff-haaltje-nemen', grade: 10, finish: 'wavey', holo: true, scores: ten, cert: 100 + n, at: n };
          const no = (await MarketService.claimTopper(s)).no;
          s.topper = { no, of: no };
          S.changeMe((p) => { p.slabs.push(s); });
        }
        S.changeMe((p) => { MosjesLevel.settle(p); Object.assign(p.xp, { total, rewarded: 8, seen: 8 }); p.coins = 50000; });
      });
      const look = async (shot) => {
        await page.evaluate(() => MosjesSlabs.open('h2'));
        await expect(page.locator('body')).toHaveAttribute('data-route', 'slab');
        await page.waitForTimeout(900);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-' + shot + '.png' });
        const text = await page.locator('.detail-page').innerText(), sell = await page.evaluate(() => MarketService.sellNow(MosjesSave.me().slabs.find((s) => s.id === 'h2')));
        expect(text).toMatch(/No\. ?2/i);
        expect(text.replace(/\D/g, '')).toContain(String(sell));   // the page shows this very number
        return sell;
      };
      const before = await look('before');
      await page.evaluate(() => { MosjesStudio.rng = () => 0; MosjesSlabs.open('h1'); Shell.go('slab-studio'); });
      await page.locator('.studio-swatch[data-case=red]').click();
      await page.locator('[data-do=pay]').click();
      await page.locator('[data-do=swap]').click();
      await expect(page.locator('.studio-warn')).toContainText('No. 1 is gone');
      const after = await look('after');
      expect(after / before).toBeCloseTo(1.2, 2);
      expect(errors).toEqual([]);
    });
    test('a Trade offer shows the No. on both slabs', async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(async () => {
        const S = MosjesSave, ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
        S.reset(); S.create('Gandalf'); MosjesCollection.giveStarter('sterke-jongens');
        const s = { id: 'h1', cardId: 'ff-haaltje-nemen', grade: 10, finish: 'holo', holo: true, scores: ten, cert: 101, at: 1 }, no = (await MarketService.claimTopper(s)).no;
        s.topper = { no, of: no };
        S.changeMe((p) => { p.slabs = [s]; });
        /* the dice until the Market offers a 10 for it */
        for (let i = 1; i < 60; i++) {
          let x = i * 7919; MosjesMarketWorld.rng = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
          MosjesMarketWorld.load().offers = {};
          const o = (await MarketService.getTradeOffers()).offers[0];
          if (o && o.get.grade === 10) break;
        }
        Shell.go('market-swap');
      });
      const sides = page.locator('.mk-trade .mk-side');
      await expect(sides).toHaveCount(2);
      await expect(sides.nth(0).locator('small').last()).toContainText('No. 1');
      await expect(sides.nth(1).locator('small').last()).toContainText('No. 1');
      await sides.nth(1).scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-trade.png' });
    });
  });
}
