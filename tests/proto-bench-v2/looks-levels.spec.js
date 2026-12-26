// Bench v2 Looks: the level under a playmat is the level the reward track gives it at, and nothing you have reached still says "Level N".
// Coert, 26 Dec 2026: past level 35, but Fire Swirl still said "Level 35" (the track gives it at 57).
// Run: BENCH_PORT=5699 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks-levels
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone', deviceScaleFactor: 2 });
    test('at level 36: De Cockpit is yours, Fire Swirl says level 57', async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesLevelRules;
        let total = 0;
        for (let i = 1; i < 36; i++) total += R.need(i);
        S.reset();
        S.create('Coert');
        window.MosjesCollection.giveStarter('gamekamer');
        S.changeMe((p) => { window.MosjesLevel.settle(p); p.xp.total = total; window.MosjesLevelReward.pay(p); p.xp.seen = 36; });
      });
      await page.goto(URL + '#looks');
      await page.reload();
      const line = (id) => page.locator('.lk-ware[data-lk="' + id + '"] small');
      await expect(line('mat-cockpit')).toHaveText('Yours');
      if (process.env.SHOTS) {
        await page.locator('[data-lk="mat-fire-swirl"]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.SHOTS + '/' + name + '-playmats.png' });
      }
      await expect(line('mat-fire-swirl')).toHaveText('Level 57');
      const reached = await page.locator('.lk-ware small').evaluateAll((els) => els.map((e) => e.textContent).filter((t) => /^Level \d+$/.test(t) && +t.slice(6) <= 36));
      expect(reached).toEqual([]);
    });
  });
}
