// The player titles on screen (Gandalf, 26 Dec 2026): the new title on the level-up screen, and the longest names fit.
// Run: BENCH_PORT=5596 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs rank-titles
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
const FIGHT = { duelist: 900, collector: 100 }, COLLECT = { duelist: 100, collector: 900 }, BOTH = { duelist: 500, collector: 500 };

/* players: [name, level, road, seen]; the last one is you. */
async function seed(page, players) {
  await page.goto(URL);
  await page.evaluate((players) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    S.reset();
    players.forEach(([name, level, road, seen]) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: R.toReach(level) + 20, road, rewarded: level, seen: seen || level }); });
    });
  }, players);
  await page.goto(URL + '#dashboard');
  await page.reload();
}
/* Nothing is wider than the box it is in, and the page does not scroll sideways. */
const fits = (page, sel) => page.evaluate((sel) => document.documentElement.scrollWidth <= window.innerWidth &&
  Array.from(document.querySelectorAll(sel)).every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'), sel);

for (const [size, viewport, mobile] of [['phone', { width: 360, height: 780 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('the level-up screen shows a new title first, and only when it is new', async ({ page }) => {
      await seed(page, [['Gandalf', 45, FIGHT, 44]]);
      await page.evaluate(() => { window.MosjesLevelUp.force = true; window.Shell.go('profile'); });
      const up = page.locator('#lvl-up'), card = up.locator('.lvl-gift', { hasText: 'Your new title' });
      await expect(card).toHaveCount(1);
      await expect(up.locator('.lvl-gift').first()).toContainText('De Levende Legende');
      expect(await fits(page, '.lvl-gift b')).toBe(true);
      const inside = await up.evaluate((el) => { const m = el.querySelector('.lvl-up-mat').getBoundingClientRect(), t = el.querySelector('.lvl-up-mat .lvl-tag').getBoundingClientRect(); return t.top >= m.top; });
      expect(inside).toBe(true);   // the playmat's label is not cut off
      await shot(page, 'level-up-' + size);
      await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.xp.total = window.MosjesLevelRules.toReach(46); p.xp.seen = 45; }); window.Shell.go('dashboard'); });
      await expect(up.locator('.lvl-up-n')).toHaveText('Level 46');
      await expect(card).toHaveCount(0);
    });

    test('the longest word stays in one piece on the level-up screen', async ({ page }) => {
      await seed(page, [['Gandalf', 8, COLLECT, 7]]);
      await page.evaluate(() => { window.MosjesLevelUp.force = true; window.Shell.go('profile'); });
      const name = page.locator('#lvl-up .lvl-gift b', { hasText: 'De Pakjesscheurder' });
      await expect(name).toBeVisible();
      expect((await name.boundingBox()).height).toBeLessThan(30);   // one line of 24 px
      await shot(page, 'level-8-' + size);
    });

    test('friends and profiles: the longest titles fit', async ({ page }) => {
      await seed(page, [['Coert', 8, COLLECT], ['Michelle', 35, FIGHT], ['Aad', 20, BOTH], ['Gandalf', 45, FIGHT]]);
      await page.evaluate(() => window.Shell.go('profile'));
      await expect(page.locator('#screen .pf-level b')).toHaveText('De Levende Legende');
      expect(await fits(page, '.pf-level b')).toBe(true);
      await shot(page, 'profile-' + size);
      await page.evaluate(() => window.Shell.go('friends'));
      const title = (name) => page.locator('#screen .pf-friend', { hasText: name }).locator('.pf-title');
      await expect(title('Coert')).toHaveText('De Pakjesscheurder');
      await expect(title('Michelle')).toHaveText('De Onverslaanbare');
      await expect(title('Aad')).toHaveText('De Duizendpoot');
      expect(await fits(page, '.pf-title')).toBe(true);
      await shot(page, 'friends-' + size);
    });
  });
}
