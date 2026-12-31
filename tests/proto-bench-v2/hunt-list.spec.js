// Bench v2 "Hunting for" (Gandalf, 31 Dec 2026): your list of cards you hunt. In the Shop under Auto opener you add, change and
// remove them; the Market's All cards has it as a tab. It is the same list as the old "Track" (js/app/track.js), so what you
// tracked is on it. Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/hunt-list.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };

for (const [size, w, h] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(size, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 2 });
    const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/' + size + '-' + name + '.png' }); } };

    test('add, change and remove in the Shop; a tab on the Market', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave;
        S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf');
        window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
        S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; });
      });
      await go(page, 'market');
      await page.locator('.mk-kinds [data-kind=hunt]').click();
      await expect(page.locator('.mk-kinds [data-kind=hunt]')).toHaveText('Hunting for 0');
      await expect(page.locator('#screen .mk-cell')).toHaveCount(0);

      /* The Shop: the door, the empty list, then the picker with the search, filters and sort */
      await go(page, 'store');
      const door = page.locator('.shop-side [data-hunt-door]'), pop = page.locator('.hunt-pop');
      await expect(door).toContainText('Hunting for');
      await shot(page, '1-shop');
      await door.locator('button').click();
      await expect(pop.locator('.hunt-row')).toHaveCount(0);
      await pop.locator('[data-c=yes]').click();
      const all = await pop.locator('[data-hunt-card]').count();
      expect(all).toBeGreaterThan(100);
      await pop.locator('[data-filter=place]').click();
      expect(await pop.locator('[data-hunt-card]').count()).toBeLessThan(all);
      await pop.locator('[data-filter=all]').click();
      await pop.locator('[data-sort=name]').click();
      const names = await pop.locator('[data-hunt-card] span.hunt-n').allTextContents();
      expect(names).toEqual(names.slice().sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
      await pop.locator('[data-coll-q]').fill('ming');
      await expect(pop.locator('[data-hunt-card="ming-natural"]')).toBeVisible();
      await expect.poll(() => pop.locator('[data-hunt-card]').count()).toBeLessThan(20);
      await pop.locator('[data-hunt-card="ming-natural"]').click();
      await pop.locator('[data-coll-q]').fill('');
      await pop.locator('[data-hunt-card="gandoe-destroyer"]').click();
      await expect(pop.locator('[data-hunt-card="ming-natural"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(pop.locator('[data-c=yes]')).toHaveText('Save · 2 cards');
      const box = await pop.locator('section').boundingBox();
      expect(box.x + box.width).toBeLessThanOrEqual(w);
      await shot(page, '2-pick');
      await pop.locator('[data-c=yes]').click();
      await expect(pop.locator('.hunt-row')).toHaveCount(2);

      /* Change: only Holo slabs of Ming */
      await pop.locator('[data-hunt-edit="ming-natural"]').click();
      const sheet = page.locator('.mk-confirm:has(.trk-sheet)');
      await sheet.locator('label', { hasText: 'Loose cards' }).click();
      for (const f of ['Common', 'Confetti', 'Wavey', 'Fuzzy']) { const l = sheet.locator('label', { hasText: f }); if (await l.count()) await l.click(); }
      await shot(page, '3-change');
      await sheet.locator('[data-c=yes]').click();
      await expect(pop.locator('.hunt-row', { hasText: 'Ming' })).toContainText('Slabs · Holo');
      await shot(page, '4-list');
      await pop.locator('[data-hunt-drop="gandoe-destroyer"]').click();
      await expect(pop.locator('.hunt-row')).toHaveCount(1);
      await pop.locator('[data-c=no]').click();
      await expect(door).toContainText('1 card');

      /* The Market: the tab, the button on a tile, and it is still there after a reload */
      await page.reload();
      await go(page, 'market');
      const tab = page.locator('.mk-kinds [data-kind=hunt]');
      await expect(tab).toHaveText('Hunting for 1');
      await tab.click();
      await expect(tab).toBeInViewport({ ratio: 0.9 });
      await expect(page.locator('#screen .mk-cell')).toHaveCount(1);
      await expect(page.locator('#screen .mk-cell [data-track]')).toHaveText('Hunting');
      await page.locator('.mk-board').evaluate((e) => e.scrollIntoView());
      await shot(page, '5-market');
      await page.locator('#screen [data-hunt-open]').click();
      await pop.locator('[data-hunt-drop="ming-natural"]').click();
      await pop.locator('[data-c=no]').click();
      await expect(tab).toHaveText('Hunting for 0');
      await expect(page.locator('#screen .mk-cell')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}
