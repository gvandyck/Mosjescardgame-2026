// Bench v2, 24 Dec 2026 (Gandalf: "add all of them!"): six more frames to rent in Looks. Each is for sale, can be worn, moves,
// and is drawn wherever your picture is; with animations off it stands still. If the online rules don't know a frame yet,
// friends still get the rest of your look.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs new-frames
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const NEW = [['lightning', 'Lightning'], ['smoke', 'Smoke'], ['gold', 'Liquid gold'], ['frost', 'Frost'], ['glitch', 'Glitch'], ['orbit', 'Orbit']];

async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => {
      window.MosjesLevel.settle(p); p.coins = 900000;
      window.MosjesFlexShop.get(p, 'pic-lava', { level: 31, now: Date.now() }); window.MosjesFlexShop.equip(p, 'pic', 'pic-lava');
    });
  });
  await page.goto(URL + '#looks'); await page.reload();
  await expect(page.locator('.lk-grid.frames')).toBeVisible();
  await page.evaluate(() => window.UI.animSetting('normal'));   // tests start with animations off
  return errors;
}
/* Everything that moves inside the first picture that matches. */
const moving = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  return document.getAnimations().filter((a) => el.contains(a.effect.target) && a.playState === 'running').length;
}, sel);

for (const [name, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    test('the six new frames are for rent, move, and are worn', async ({ page }) => {
      const errors = await seed(page);
      await expect(page.locator('.lk-grid.frames .lk-ware')).toHaveCount(10);
      for (const [look, title] of NEW) {
        const tile = page.locator('[data-lk="frame-' + look + '"]');
        await expect(tile).toContainText(title);
        await expect(tile).toContainText('10.000');
        await expect(tile.locator('.av.fr-' + look)).toHaveCount(1);
        expect(await moving(page, '.lk-grid .av.fr-' + look), look + ' moves').toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.locator('.lk-grid.frames').scrollIntoViewIfNeeded();
      if (SHOTS) { await page.waitForTimeout(1700); await page.screenshot({ path: SHOTS + '/' + name + '-looks.png' }); }

      await page.locator('[data-lk="frame-orbit"]').click();
      await page.locator('[data-lk-buy="frame-orbit"]').click();
      await expect.poll(() => page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).frame)).toBe('frame-orbit');
      expect(await page.evaluate(() => window.MosjesSave.me().coins)).toBeLessThan(900000);
      for (const [look] of NEW) {
        await page.evaluate((id) => window.MosjesSave.changeMe((p) => {
          window.MosjesFlexShop.get(p, id, { level: 31, now: Date.now() }); window.MosjesFlexShop.equip(p, 'frame', id);
        }), 'frame-' + look);
        await page.goto(URL + '#profile'); await page.reload();
        await page.evaluate(() => window.UI.animSetting('normal'));
        await expect(page.locator('.pf-hero .av.fr-' + look)).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), look).toBe(true);
        if (SHOTS) { await page.waitForTimeout(1700); await page.screenshot({ path: SHOTS + '/' + name + '-profile-' + look + '.png', clip: { x: 0, y: 0, width: viewport.width, height: 480 } }); }
      }
      expect(errors).toEqual([]);
    });
  });
}

test('reduced motion: every new frame stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page);
  for (const [look] of NEW) {
    await expect(page.locator('.lk-grid .av.fr-' + look)).toHaveCount(1);
    expect(await moving(page, '.lk-grid .av.fr-' + look), look).toBe(0);
  }
});

test('rules that do not know the frame yet: only the frame is left out of what friends see', async ({ page }) => {
  await seed(page);
  const sent = await page.evaluate(async () => {
    const S = window.MosjesSave, tries = [], was = S.cloud;
    const setDoc = async (ref, d) => { tries.push(d); if (d.frame === 'frame-gold') throw Object.assign(new Error('no'), { code: 'permission-denied' }); };
    S.cloud = Object.assign({}, was, { api: () => ({ fs: { setDoc } }) });
    try { await window.MosjesFlexShare.putLook({}, { pic: 'pic-mat-gym', frame: 'frame-gold', banner: 'mat-gym', mat: 'mat-gym' }); } finally { S.cloud = was; }
    return tries[tries.length - 1];
  });
  expect(sent).toEqual({ pic: 'pic-mat-gym', frame: '', banner: 'mat-gym', mat: 'mat-gym' });
});
