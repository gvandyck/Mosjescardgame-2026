// Bench v2 Looks: Banners shows every playmat, like Playmats does. The ones you don't have yet say their level (or price) and can't be used.
// Gandalf, 26 Dec 2026: Fire Swirl (57) to Red Leaf Dragon (75) stood under Playmats but not under Banners: "i dont see m".
// Run: BENCH_PORT=5698 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks-banners-all
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function seed(page, level) {
  await page.goto(URL);
  await page.evaluate((lv) => {
    const S = window.MosjesSave;
    S.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('gamekamer');
    S.changeMe((p) => {
      window.MosjesLevel.settle(p);
      p.xp.total = window.MosjesLevelRules.toReach(lv);
      window.MosjesLevelReward.pay(p);
      p.xp.seen = lv;
      p.coins = 100000;
    });
  }, level);
  await page.goto(URL + '#looks');
  await page.reload();
  await expect(page.locator('.lk-grid.playmats .lk-ware').first()).toBeVisible();
}
/* What each tile says: { id: 'Level 57' }. */
const lines = (page, sel) => page.locator(sel + ' [data-lk]').evaluateAll((els) => els.map((e) => [e.dataset.lk.replace(/^ban-/, ''), e.querySelector('small').textContent]));

for (const [size, viewport, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });

    for (const level of [1, 48]) {
      test('level ' + level + ': the same playmats, order and levels under Banners as under Playmats', async ({ page }) => {
        await seed(page, level);
        const mats = await lines(page, '.lk-grid.playmats'), bans = await lines(page, '.lk-grid.banners');
        expect(mats.length).toBeGreaterThan(30);
        expect(bans).toEqual(mats);
        expect(new Map(bans).get('mat-fire-swirl')).toBe('Level 57');
        const art = await page.locator('.lk-grid.banners [data-lk] img').evaluateAll((els) => Promise.all(els.map((e) => e.decode().then(() => true, () => false))));
        expect(art).toEqual(bans.map(() => true));   // every one has a picture that loads
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        if (process.env.SHOT_DIR) {
          await page.locator('.lk-grid.banners').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 130));
          await page.waitForTimeout(700);
          await page.screenshot({ path: process.env.SHOT_DIR + '/banners-' + size + '-' + level + '.png' });
        }
      });
    }

    test('a banner you do not have yet says when it comes and can not be used', async ({ page }) => {
      await seed(page, 48);
      await page.locator('[data-lk="ban-mat-fire-swirl"]').click();
      await expect(page.getByRole('button', { name: 'Comes at level 57' })).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Use this banner' })).toHaveCount(0);
      if (process.env.SHOT_DIR) { await page.waitForTimeout(700); await page.screenshot({ path: process.env.SHOT_DIR + '/one-' + size + '.png' }); }
    });

    test('a banner whose playmat is for sale leads to that playmat', async ({ page }) => {
      await seed(page, 6);
      await page.locator('[data-lk="ban-mat-arcade"]').click();
      await expect(page.locator('[data-lk-buy]')).toHaveCount(0);   // sold as a playmat, never as a banner
      await page.getByRole('button', { name: 'See the playmat' }).click();
      await page.getByRole('button', { name: 'Buy for 20.000' }).click();
      await page.goto(URL + '#looks');
      await page.reload();
      await page.locator('[data-lk="ban-mat-arcade"]').click();
      await page.getByRole('button', { name: 'Use this banner' }).click();
      expect(await page.evaluate(() => window.MosjesSave.me().stats.banner)).toBe('mat-arcade');
    });
  });
}
