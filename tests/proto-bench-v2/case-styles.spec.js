// Bench v2: the display case in 12 looks (Gandalf, 26 Dec 2026): you get them with your level, put one on in Looks, and friends see it.
// Rewards and levels: case-styles.test.ts. Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs case-styles
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ALL = ['case-table', 'case-club', 'case-jeweller', 'case-champion', 'case-museum', 'case-carbon', 'case-grass', 'case-land', 'case-air', 'case-water', 'case-fire', 'case-space'];

/* Two players with the same slabs and all looks; `look` is on, `own` = more places in the case. */
async function seed(page, look, own = {}, hash = '#profile') {
  await page.goto(URL);
  await page.evaluate(([look, own, all]) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 12);
    S.reset();
    ['Coert', 'Gandalf'].forEach((name) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        window.MosjesLevel.settle(p);
        Object.assign(p.xp, { total: R.toReach(75), rewarded: 75, seen: 75 });
        p.slabs = ids.map((c, i) => ({ id: name + i, cardId: c, grade: 10, finish: ['gold', 'wavey', 'holo'][i % 3], at: i + 1, cert: 100 + i }));
        p.flex = { own: Object.assign(Object.fromEntries(all.map((c) => [c, 1])), own) };
        p.stats = { games: 10, wins: 5, losses: 5, case: look };
      });
    });
  }, [look, own, ALL]);
  await page.goto(URL + hash);
  await page.reload();
}
const wide = (page) => page.evaluate(() => { window.scrollTo(500, 0); const x = window.scrollX; window.scrollTo(0, 0); return x; });
const drawn = (page) => expect(page.locator('.vf.cs-live canvas.cs-edge')).toBeVisible({ timeout: 30000 });
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(900); await page.locator('.vf-wrap').first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200)); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('put one on in Looks, and back to black', async ({ page }) => {
      await seed(page, '', {}, '#looks');
      const cards = page.locator('.lk-case');
      await expect(cards).toHaveCount(13);
      if (SHOTS) { await cards.first().scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/looks-' + size + '.png', fullPage: true }); }
      const on = () => page.evaluate(() => window.MosjesFlexShop.caseLook(window.MosjesSave.me()));
      await page.locator('.lk-ware', { hasText: 'Gentlemen' }).click();
      const use = page.getByRole('button', { name: 'Use this case' });
      await expect(use).toBeVisible();
      if (SHOTS) await page.screenshot({ path: SHOTS + '/look-' + size + '.png' });
      await use.click();
      expect(await on()).toBe('case-club');
      await page.reload();
      expect(await on()).toBe('case-club');
      await page.locator('[data-lk-off="case"]').click();
      expect(await on()).toBe('');
      expect(await wide(page)).toBe(0);
    });

    test('a picture frame: your 3 free slabs lie in the case', async ({ page }) => {
      await seed(page, 'case-champion');
      await expect(page.locator('.vf.cs-gold .csi-velvet .vf-hole')).toHaveCount(3);
      await expect(page.locator('.vf.cs-gold .vf-hole > *:first-child')).toHaveCount(3);
      await shot(page, 'gold-' + size);
      expect(await wide(page)).toBe(0);
    });

    test('a drawn case is there, sharp, and with 9 slabs too', async ({ page }) => {
      await seed(page, 'case-space', { 'vitrine-6': 1, 'vitrine-9': 1 });
      await drawn(page);
      await expect(page.locator('.vf.cs-ring .vf-hole')).toHaveCount(9);
      const px = await page.locator('canvas.cs-in').evaluate((c) => c.width / c.clientWidth);
      expect(px).toBeGreaterThan(1.95);
      await shot(page, 'space-' + size);
      expect(await wide(page)).toBe(0);
    });

    test('a friend sees your case', async ({ page }) => {
      await seed(page, 'case-water', { 'vitrine-6': 1 }, '#friends');
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await drawn(page);
      await expect(page.locator('.vf.cs-water .vf-hole')).toHaveCount(6);
      await shot(page, 'friend-' + size);
      expect(await wide(page)).toBe(0);
    });
  });
}
