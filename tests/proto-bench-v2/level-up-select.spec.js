// The level-up screen's playmat pick. The picked mat shows once, as the big picture; tap the big picture to take it off
// (then it is a tile in the grid again); tap a grid tile to pick it. "Use" equips only a pick. "Nice" never changes the
// worn mat. Phone and desktop.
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

    test('the playmat shows once; tap the big picture to deselect, a grid tile to select; Use equips only a pick', async ({ page }) => {
      const errors = await seed(page);
      const worn = () => page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).mat || '');
      const before = await worn();
      await page.evaluate(() => { window.MosjesLevelUp.force = true; window.Shell.go('profile'); });
      const up = page.locator('#lvl-up');
      const big = up.locator('.lvl-up-mat');
      const tile = up.locator('[data-mat="mat-roots"]');
      const use = up.locator('.lvl-up-use');
      await expect(up.locator('.lvl-up-n')).toHaveText('Level 23');
      // 1. picked when the screen opens: the big picture shows it, and the grid does not repeat it
      await expect(big).toHaveAttribute('aria-pressed', 'true');
      await expect(big).toBeVisible();
      await expect(tile).toHaveCount(0);
      await expect(use).toHaveText('Use Orange Roots');
      await shot(page, 'level-up-select-picked-' + name);
      // 2. tap the big picture: deselected. The mat is a grid tile again, Use does nothing
      await big.click();
      await expect(big).toBeHidden();
      await expect(tile).toHaveAttribute('aria-pressed', 'false');
      await expect(tile).not.toHaveClass(/lvl-sel/);
      await expect(use).toBeDisabled();
      await expect(use).toHaveText('Use none');
      await shot(page, 'level-up-select-deselected-' + name);
      await use.click({ force: true });
      await expect(up).toBeVisible();     // a disabled Use does nothing, the screen stays
      expect(await worn()).toBe(before);  // and nothing was equipped
      // 3. tap the grid tile: picked again (once, in the big picture), then Use equips it
      await tile.click();
      await expect(big).toBeVisible();
      await expect(big).toHaveAttribute('aria-pressed', 'true');
      await expect(tile).toHaveCount(0);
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
      await up.locator('.lvl-up-ok').click();
      await expect(up).toHaveCount(0);
      const worn = await page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).mat || '');
      expect(worn).not.toBe('mat-roots');
      expect(errors).toEqual([]);
    });
  });
}
