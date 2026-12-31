// Bench v2 Looks screen: exactly one tile per look, one grid per section, one copy of the screen, at 390 x 844,
// 1024 x 768 and 1920 x 1080. Going away and back, opening a look and reloading must not add a second copy.
// Gandalf, 23 Dec 2026: the Looks tiles overlap on phone, on a 1024 window and on a wide Mac window.
// Run: BENCH_PORT=5597 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks-tile-count
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [
  ['390x844 phone', { width: 390, height: 844 }, true],
  ['1024x768 desktop', { width: 1024, height: 768 }, false],
  ['1920x1080 desktop', { width: 1920, height: 1080 }, false],
];

/* Same seed as looks.spec.js: Gandalf (level 31, rich), Stormey, Confetti frame, Arcade playmat already worn. */
async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesLevelRules, Shop = window.MosjesFlexShop;
    const to = (level) => { let sum = 0; for (let i = 1; i < level; i++) sum += R.need(i); return sum; };
    const make = (name, deck, coins) => {
      S.create(name);
      window.MosjesCollection.giveStarter(deck);
      S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: to(31), rewarded: 31, seen: 31 }); p.coins = coins; });
    };
    S.reset(); window.MosjesAutoPool.reset();
    make('Coert', 'gamekamer', 900000);
    S.changeMe((p) => {
      ['pic-stormey', 'frame-confetti', 'mat-arcade'].forEach((id) => {
        Shop.get(p, id, { level: 31, now: Date.now() });
        Shop.equip(p, Shop.item(id).kind, id);
      });
    });
    make('Gandalf', 'sterke-jongens', 648250);
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
}

/* What the page holds: grids, tiles, unique looks, and how many copies of the screen. */
/* Your letter, the 27 pictures and the pictures of the playmats this player has. */
const pictures = (page) => page.evaluate(() => 28 + window.MosjesFlexShop.matPics(window.MosjesSave.me()).length);

const census = (page) => page.evaluate(() => {
  const tiles = [...document.querySelectorAll('.lk-ware')];
  const ids = tiles.map((t) => t.dataset.lk || t.dataset.lkOff || '');
  return {
    roots: document.querySelectorAll('.looks').length,
    grids: ['pics', 'frames', 'playmats'].map((c) => document.querySelectorAll('.lk-grid.' + c).length),
    tiles: tiles.length,
    uniqueIds: new Set(ids).size,
    pictures: document.querySelectorAll('.lk-grid.pics .lk-ware').length,
    frames: document.querySelectorAll('.lk-grid.frames .lk-ware').length,
    playmats: document.querySelectorAll('.lk-grid.playmats .lk-ware').length,
    listed: window.MosjesFlexShop.items('mat').filter((x) => x.reward || window.MosjesPics.art(x.id)).length,
  };
});

for (const [label, viewport, mobile] of SIZES) {
  test.describe(label, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('one tile per look, one copy of the screen, after going away and back, opening a look and a reload', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await page.evaluate(() => window.Shell.showNow('store'));
      await page.locator('.lk-door[href="#looks"]').click();
      await expect(page).toHaveURL(/#looks$/);
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await pictures(page));

      const check = async (when) => {
        const c = await census(page);
        expect(c.roots, when + ': one Looks screen').toBe(1);
        expect(c.grids, when + ': one grid per section').toEqual([1, 1, 1]);
        expect(c.pictures, when + ': your letter, 27 pictures, your playmats').toBe(await pictures(page));
        expect(c.frames, when + ': 11 frames').toBe(11);
        expect(c.playmats, when + ': every listed playmat, once').toBe(c.listed);
        expect(c.tiles, when + ': no tile twice').toBe(c.uniqueIds);
        expect(c.tiles, when + ': tiles add up').toBe(c.pictures + c.frames + c.playmats);
      };

      await check('first open');
      await page.evaluate(() => window.Shell.showNow('store'));
      await page.evaluate(() => window.Shell.showNow('looks'));
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await pictures(page));
      await check('back and in again');
      await page.locator('[data-lk="pic-snow"]').click();
      await expect(page.locator('#screen .app-title')).toHaveText('Snow');
      await page.locator('#screen .app-back').click();
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await pictures(page));
      await check('after opening a look and back');
      await page.reload();
      await page.evaluate(() => window.Shell.showNow('looks'));
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await pictures(page));
      await check('after a reload');
      expect(errors).toEqual([]);
    });
  });
}
