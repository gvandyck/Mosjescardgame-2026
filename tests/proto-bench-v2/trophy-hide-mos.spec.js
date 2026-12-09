// Bench v2: hide De Gouden Mos from the profile cabinet (9 Dec 2026). Default shown; one tap hides, one tap shows.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-hide-mos
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('hide and show the Gouden Mos', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave; S.reset(); S.create('Gandalf');
        S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 }); p.flex = { mos: 3, trophies: { packs: 1 } }; });
      });
      await page.goto(URL + '#profile');
      const mos = page.locator('.cab-top .cab-mos');
      await expect(mos).toBeVisible();                                   // default: shown
      await expect(page.locator('[data-tr-hide]')).toHaveText('Hide Mos');
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/mos-shown-' + name + '.png' });
      await page.locator('[data-tr-hide]').click();
      await expect(page.locator('.cab-top')).toHaveCount(0);             // no hole: the featured slot is gone
      await expect(page.locator('.cab-cell').first()).toBeVisible();
      await expect(page.locator('[data-tr-hide]')).toHaveText('Show Mos');
      expect(await page.evaluate(() => window.MosjesFlexShare.summary(window.MosjesSave.me()).mos)).toBe(0);   // friends see none
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/mos-hidden-' + name + '.png' });
      await page.locator('[data-tr-hide]').click();
      await expect(mos).toBeVisible();                                   // shown again
      expect(await page.evaluate(() => window.MosjesFlexShare.summary(window.MosjesSave.me()).mos)).toBe(3);
      expect(errors).toEqual([]);
    });
  });
}
