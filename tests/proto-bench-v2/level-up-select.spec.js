// The level-up screen's playmat pick: click to select, click the selected tile again to deselect, and "Use" only
// equips what is picked. "Nice" never changes the worn mat. Phone and desktop.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs level-up-select
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 800 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '.png' }) : null);

/* Gandalf at level 23, having seen level 22: the level-up is to 23, whose track line is the playmat "Orange Roots" (mat-roots). */
async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    const to = (level) => { let sum = 0; for (let i = 1; i < level; i++) sum += R.need(i); return sum; };
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: to(23) + 10, road: { duelist: 600, trader: 250, collector: 150 }, rewarded: 23, seen: 22 }); });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the playmat can be deselected, and Use equips only the picked mat', async ({ page }) => {
      const errors = await seed(page);
      const worn = () => page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).mat || '');
      const before = await worn();
      await page.evaluate(() => { window.MosjesLevelUp.force = true; window.Shell.go('profile'); });
      const up = page.locator('#lvl-up');
      await expect(up.locator('.lvl-up-n')).toHaveText('Level 23');
      const tile = up.locator('[data-mat="mat-roots"]');
      const use = up.locator('.lvl-up-use');
      // 1. the playmat is picked when the screen opens
      await expect(tile).toHaveAttribute('aria-pressed', 'true');
      await expect(use).toHaveText('Use Orange Roots');
      await shot(page, 'level-up-select-picked-' + name);
      // 2. clicking the selected tile again deselects it: nothing picked, the big picture is gone, Use does nothing
      await tile.click();
      await expect(tile).toHaveAttribute('aria-pressed', 'false');
      await expect(tile).not.toHaveClass(/lvl-sel/);
      await expect(up.locator('.lvl-up-mat')).toBeHidden();
      await expect(use).toBeDisabled();
      await expect(use).toHaveText('Use none');
      await shot(page, 'level-up-select-deselected-' + name);
      await use.click({ force: true });
      await expect(up).toBeVisible();     // a disabled Use does nothing, the screen stays
      expect(await worn()).toBe(before);  // and nothing was equipped
      // 3. pick it again, then Use equips it
      await tile.click();
      await expect(tile).toHaveAttribute('aria-pressed', 'true');
      await expect(use).toHaveText('Use Orange Roots');
      await use.click();
      await expect(up).toHaveCount(0);
      expect(await worn()).toBe('mat-roots');
      expect(errors).toEqual([]);
    });

    test('Nice closes the screen and leaves the worn mat as it was', async ({ page }) => {
      const errors = await seed(page);
      await page.evaluate(() => { window.MosjesLevelUp.force = true; window.Shell.go('profile'); });
      const up = page.locator('#lvl-up');
      await expect(up.locator('.lvl-up-n')).toHaveText('Level 23');
      await up.locator('[data-mat="mat-roots"]').click();   // a pick is not a use
      await up.locator('.lvl-up-ok').click();
      await expect(up).toHaveCount(0);
      const worn = await page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).mat || '');
      expect(worn).not.toBe('mat-roots');
      expect(errors).toEqual([]);
    });
  });
}
