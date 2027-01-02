// Gandalf, 31 Dec 2026: "remove 3.5 and higher autopackers, 3 is fast enough". A player who earned and picked 5x lands on 3x:
// the pack page's button and panel and the menu's Settings stop at 3x, and the reward track shows no speed at levels 60 and 70.
// Run: BENCH_PORT=5690 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs auto-speed-max
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR || '';
const SPEEDS = ['1x', '1.25x', '1.5x', '2x', '2.5x', '3x'];

for (const [name, viewport, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 412, height: 915 }, true]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 });

    test('a level 70 player with 5x picked runs at 3x, the fastest there is', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesLevelRules;
        S.reset(); S.create('Coert');
        let total = 0;
        for (let l = 1; l < 70; l++) total += R.need(l);
        S.changeMe((p) => {
          p.packs = { 'obby-crew': 3 }; p.coins = 5000; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 };
          p.xp = { total, road: { duelist: 0, trader: 0, collector: 0 }, rewarded: 70, seen: 70, firsts: {}, given: {} };
          window.MosjesLevelReward.pay(p);
          p.xp.given['speed:4x'] = 1; p.xp.given['speed:5x'] = 1;   // earned before they went
        });
        localStorage.setItem('mosjes.bench.autoSpeed', '5x');
      });
      await page.goto(URL + '#packs');
      await page.reload();
      await expect(page.locator('#screen')).toHaveAttribute('data-step', 'sealed');
      const toggle = page.locator('#screen [data-speed-toggle]');
      await expect(toggle).toHaveText('3x');
      await toggle.click();
      await expect(page.locator('#screen .auto-speed [data-speed] b')).toHaveText(SPEEDS);
      await expect(page.locator('#screen .auto-speed [data-speed].on b')).toHaveText('3x');
      await page.waitForTimeout(400);   // the open transition ends
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' });
      expect(await page.evaluate(() => MosjesSave.me().xp.given['speed:5x'])).toBe(1);   // the save is left alone
      expect(await page.evaluate(() => MosjesSinks.levelTrack.filter((e) => e.speed).map((e) => e.speed))).toEqual(['2x', '2.5x', '3x']);
      expect(errors).toEqual([]);
    });
  });
}
