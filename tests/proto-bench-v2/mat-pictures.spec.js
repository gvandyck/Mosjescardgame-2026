// Bench v2: the playmats you have are profile pictures too (Gandalf, 24 Dec 2026). Looks lists them, you wear one, and it shows
// in the top bar and on the Profile, also after a reload. Phone and desktop.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs mat-pictures
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name, opts) => (SHOTS ? page.screenshot(Object.assign({ path: SHOTS + '/' + name + '.png' }, opts)) : null);

for (const [size, viewport, mobile] of SIZES) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });

    test('wear a playmat as your picture', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesLevelRules;
        let sum = 0; for (let i = 1; i < 75; i++) sum += R.need(i);
        S.reset(); S.create('Gandalf');
        window.MosjesCollection.giveStarter('sterke-jongens');
        S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: sum, rewarded: 1, seen: 75 }); window.MosjesLevelReward.pay(p); });
      });
      await page.goto(URL + '#looks');
      await page.reload();
      const tiles = page.locator('.lk-grid.pics [data-lk^="pic-mat-"]');
      await expect(tiles).toHaveCount(28);   // every playmat of the reward track
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.lk-grid.pics img')].every((i) => i.complete && i.naturalWidth === 320))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await shot(page, 'looks-' + size, { fullPage: true });

      await page.locator('[data-lk="pic-mat-leaf-dragon"]').click();
      await expect(page.locator('#screen .app-title')).toHaveText('Red Leaf Dragon');
      expect(await page.locator('#screen .app-title').evaluate((e) => getComputedStyle(e).whiteSpace !== 'nowrap' && e.scrollWidth <= e.clientWidth), 'the whole name shows').toBe(true);
      await page.getByRole('button', { name: 'Wear' }).click();
      await expect(page.getByRole('button', { name: 'Back to your letter' })).toBeVisible();
      await shot(page, 'one-' + size);
      await page.goto(URL + '#profile');
      await page.reload();
      await expect(page.locator('.pf-hero .av-in')).toHaveAttribute('src', 'img/pics/mat-leaf-dragon.webp');
      await shot(page, 'profile-' + size);
      expect(errors).toEqual([]);
    });
  });
}
