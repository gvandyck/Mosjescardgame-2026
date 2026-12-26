// Bench v2 Looks: playmats, display cases, banners and playmat pictures stand in the order of the level they come at.
// Gandalf, 26 Dec 2026: Overgrown City (50) stood after Red Leaf Dragon (75), because the page kept the order of sinks-config.js.
// Run: BENCH_PORT=5699 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks-order
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 402, height: 874 }]]) {
  for (const level of [1, 58]) {
    test.describe(name + ', level ' + level, () => {
      test.use({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone', deviceScaleFactor: 2 });
      test('everything stands lowest level first', async ({ page }) => {
        await page.goto(URL);
        await page.evaluate((lv) => {
          const S = window.MosjesSave, R = window.MosjesLevelRules;
          let total = 0;
          for (let i = 1; i < lv; i++) total += R.need(i);
          S.reset();
          S.create('Gandalf');
          window.MosjesCollection.giveStarter('gamekamer');
          S.changeMe((p) => { window.MosjesLevel.settle(p); p.xp.total = total; window.MosjesLevelReward.pay(p); p.xp.seen = lv; });
        }, level);
        await page.goto(URL + '#looks');
        await page.reload();
        const levels = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => {
          const id = e.dataset.lk.replace(/^(pic|ban)-mat-/, 'mat-');
          return window.MosjesSinks.levelTrack.find((x) => x.mat === id || x.case === id).level;
        }));
        const lists = { playmats: '.playmats [data-lk]', cases: '.cases [data-lk]', banners: '.banners [data-lk]', pictures: '.pics [data-lk^="pic-mat-"]' };
        await expect(page.locator(lists.playmats).first()).toBeVisible();
        for (const [what, sel] of Object.entries(lists)) {
          const got = await levels(sel);
          if (level > 50 || what === 'playmats' || what === 'cases') expect(got.length, what).toBeGreaterThan(2);
          expect(got, what).toEqual(got.slice().sort((a, b) => a - b));
        }
        if (process.env.SHOTS) {
          await page.locator('.playmats [data-lk="mat-crystals"]').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 160));
          await page.waitForTimeout(800);
          await page.screenshot({ path: process.env.SHOTS + '/' + name + '-level-' + level + '.png' });
        }
      });
    });
  }
}
