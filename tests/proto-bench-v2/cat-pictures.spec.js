// Bench v2: buy and wear a cat picture in Looks, on desktop and phone (Gandalf, 26 Dec 2026).
// Run: BENCH_PORT=5698 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs cat-pictures
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const IDS = ['pic-bowie-scar', 'pic-bowie-torn-ear', 'pic-bowie-meow', 'pic-bowie-high-five', 'pic-bowie-sofa', 'pic-vianna', 'pic-vianna-close',
  'pic-daggoe', 'pic-daggoe-wind', 'pic-kaketoe', 'pic-kaketoes', 'pic-daggoe-happy', 'pic-daggoe-tongue', 'pic-kaketoe-loud', 'pic-kaketoes-loud'];

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone' });
    test('all fifteen are in Looks, load, and Bowie can be bought and worn', async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave;
        S.reset();
        S.create('Gandalf');
        window.MosjesCollection.giveStarter('sterke-jongens');
        S.changeMe((p) => { p.coins = 500000; });
      });
      await page.goto(URL + '#looks');
      await page.reload();
      for (const id of IDS) {
        const tile = page.locator('[data-lk="' + id + '"]');
        await tile.scrollIntoViewIfNeeded();
        await expect(tile).toBeVisible();
        const src = 'prototypes/bench-v2/img/pics/' + id.slice(4) + '.webp';
        expect((await page.request.get('/' + src)).status()).toBe(200);
        expect(await tile.innerHTML()).toContain('img/pics/' + id.slice(4) + '.webp');
      }
      if (process.env.SHOTS) {
        await page.locator('[data-lk="pic-bowie-scar"]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
      }
      const worn = await page.evaluate(() => {
        const Shop = window.MosjesFlexShop;
        window.MosjesSave.changeMe((p) => { Shop.get(p, 'pic-bowie-scar', { level: 1, now: Date.now() }); Shop.equip(p, 'pic', 'pic-bowie-scar'); });
        return { pic: Shop.worn(window.MosjesSave.me()).pic, coins: window.MosjesSave.me().coins };
      });
      expect(worn).toEqual({ pic: 'pic-bowie-scar', coins: 450000 });
      await page.reload();
      await expect(page.locator('[data-lk="pic-bowie-scar"] small')).toHaveText('Wearing');
    });
  });
}
