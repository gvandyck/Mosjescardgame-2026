// Bench v2: the 12 profile pictures. In the Looks shop each shows at 50.000, can be bought, chosen (also from the
// Profile page's picture), and the picture drawn is the small web file. Phone and desktop.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs pictures
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const NAMES = { desert: 'Desert', jungle: 'Jungle', water: 'Water', cave: 'Cave', fire: 'Fire', lava: 'Lava', snow: 'Snow', swirl: 'Swirl', burst: 'Burst', stormey: 'Stormey',
  chagrijn: 'Chagrijn', bliksem: 'Bliksem' };
const shot = (page, name, opts) => (SHOTS ? page.screenshot(Object.assign({ path: SHOTS + '/' + name + '.png' }, opts)) : null);
const me = (page) => page.evaluate(() => window.MosjesSave.me());

async function seed(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((c) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    let sum = 0; for (let i = 1; i < 31; i++) sum += R.need(i);
    S.reset(); window.MosjesAutoPool.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: sum, rewarded: 31, seen: 31 }); p.coins = c; });
  }, coins);
  await page.goto(URL + '#looks');
  await page.reload();
  return errors;
}

for (const [size, viewport, mobile] of SIZES) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('all 12 are in the shop at 50.000, with their small picture', async ({ page }) => {
      const errors = await seed(page, 1000000);
      const wares = page.locator('.lk-grid.pics .lk-ware[data-lk]:not([data-lk^="pic-mat-"])');
      await expect(wares).toHaveCount(12);
      for (const [key, name] of Object.entries(NAMES)) {
        const w = page.locator('[data-lk="pic-' + key + '"]');
        await expect(w.locator(':scope > span').nth(1)).toHaveText(name);
        await expect(w).toContainText('50.000');
        await expect(w.locator('img')).toHaveAttribute('src', 'img/pics/' + key + '.webp');
      }
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.lk-grid.pics img')].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.locator('.lk-grid.pics').scrollIntoViewIfNeeded();
      await shot(page, 'pictures-shop-' + size, { fullPage: true });
      expect(errors).toEqual([]);
    });

    test('buy and wear each of the 12, one after the other; the Profile shows the chosen one', async ({ page }) => {
      const errors = await seed(page, 600000);
      let coins = 600000;
      for (const key of Object.keys(NAMES)) {
        await page.locator('[data-lk="pic-' + key + '"]').click();
        await expect(page.locator('#screen .app-title')).toHaveText(NAMES[key]);
        await page.getByRole('button', { name: 'Buy for 50.000' }).click();
        await expect(page.getByRole('button', { name: 'Back to your letter' })).toBeVisible();
        coins -= 50000;
        const p = await me(page);
        expect(p.coins).toBe(coins);
        expect(p.flex.wear.pic).toBe('pic-' + key);
        await page.locator('#screen .app-back').click();
        await expect(page.locator('[data-lk="pic-' + key + '"] small')).toHaveText('Wearing');
      }
      expect(coins).toBe(0);
      // The first one, worn again from the chooser, shows on the Profile page.
      await page.locator('[data-lk="pic-desert"]').click();
      await page.getByRole('button', { name: 'Wear' }).click();
      await page.goto(URL + '#profile');
      await page.reload();
      await expect(page.locator('.pf-hero .av-in')).toHaveAttribute('src', 'img/pics/desert.webp');
      await expect.poll(() => page.evaluate(() => { const i = document.querySelector('.pf-hero img'); return i.complete && i.naturalWidth > 0; })).toBe(true);
      await shot(page, 'pictures-profile-' + size);
      // "Back to your letter" still works, and the others stay owned.
      await page.goto(URL + '#looks'); await page.reload();
      await page.locator('[data-lk-off="pic"]').click();
      const p = await me(page);
      expect(p.flex.wear.pic || '').toBe('');
      expect(Object.keys(p.flex.own).filter((id) => id.startsWith('pic-')).length).toBe(12);
      expect(errors).toEqual([]);
    });

    test('cannot buy a picture without 50.000 coins', async ({ page }) => {
      const errors = await seed(page, 49000);
      await page.locator('[data-lk="pic-lava"]').click();
      await expect(page.getByRole('button', { name: 'Buy for 50.000' })).toBeDisabled();
      await expect(page.locator('.lk-note').last()).toContainText('You need 1.000 more coins');
      expect((await me(page)).coins).toBe(49000);
      expect(errors).toEqual([]);
    });
  });
}
