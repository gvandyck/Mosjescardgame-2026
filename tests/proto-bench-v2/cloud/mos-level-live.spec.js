// Bench v2, 24 Dec 2026 (Coert has a million and can't buy De Gouden Mos): its XP can bring a level whose reward is coins.
// Those coins were paid inside the buy, so the coins did not drop by exactly the price and firestore.rules refused it.
// Run: npm run test:bench-cloud.
import { test, expect } from '@playwright/test';
import { menuButton } from '../helpers-me-menu.js';
import { wipe, join, saved, go } from './emu.js';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(({ request }) => wipe(request));

const coins = (page) => page.evaluate(() => MosjesSave.me().coins);
const LEVELS = { 'a level that pays coins': 16, 'a level that pays a playmat': 41 };
for (const [name, level] of Object.entries(LEVELS)) {
  test('De Gouden Mos with exactly its price, when its XP brings ' + name, async ({ browser }) => {
    const page = await join(browser, open, 'coert@test.nl', 'Coert');
    const refused = [];
    page.on('console', (m) => { if (/\[numbered\]|permission/i.test(m.text())) refused.push(m.text()); });
    // just under the level, everything up to here paid, and exactly the price in coins
    const reward = await page.evaluate((to) => {
      const R = MosjesLevelRules;
      let total = 0;
      while (R.progress(total).level < to) total += 10;
      MosjesSave.changeMe((p) => {
        MosjesLevel.settle(p);   // the starter deck's first copies count first, so they give no XP later
        p.xp.total = total - 10;
        MosjesLevel.settle(p);
        p.xp.seen = to - 1;
        p.coins = MosjesSinks.flex.mos.price;
      });
      const from = MosjesLevel.of(MosjesSave.me()), end = R.progress(total - 10 + 1000).level;
      return MosjesSinks.levelTrack.filter((e) => e.level > from && e.level <= end).reduce((n, e) => n + (e.coins || 0), 0);
    }, level);
    expect(reward > 0).toBe(level === 16);
    await saved(page);
    await go(page, 'profile');
    await menuButton(page, 'Showcase', 'All trophies');
    await page.locator('.sc-sheet [data-tr-mos]').click();
    await page.locator('.mk-confirm [data-c=yes]').click();
    await expect(page.locator('#screen .cab-top')).toContainText('No. 1');
    await expect.poll(() => coins(page)).toBe(reward);   // the price is gone, the level's coins are there
    await saved(page);
    await page.reload();   // and the database has both, once
    await expect(page.locator('#screen .cab-top')).toContainText('No. 1', { timeout: 20000 });
    expect(await coins(page)).toBe(reward);
    expect(refused).toEqual([]);
    expect(page.errors).toEqual([]);
  });
}
