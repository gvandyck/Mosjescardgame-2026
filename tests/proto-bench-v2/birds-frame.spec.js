// Bench v2, 26 Dec 2026 (Gandalf): "small polygon birds flying around" the picture, as a frame like Orbit: you wear one or the other.
// "1. but less birds. maybe 3?" = the Circling version, three birds.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs birds-frame
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const TILE = '.lk-grid.frames .av.fr-birds';

async function seed(page, anim) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => {
      window.MosjesLevel.settle(p); p.coins = 900000;
      for (const [kind, id] of [['pic', 'pic-bowie-meow'], ['frame', 'frame-orbit']]) {
        window.MosjesFlexShop.get(p, id, { level: 31, now: Date.now() }); window.MosjesFlexShop.equip(p, kind, id);
      }
    });
  });
  await page.goto(URL + '#looks'); await page.reload();
  await expect(page.locator('.lk-grid.frames')).toBeVisible();
  await page.evaluate((a) => window.UI.animSetting(a), anim || 'normal');
  return errors;
}
/* What is painted behind and in front of the first picture that matches. */
const paint = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)[0].querySelectorAll('canvas')].map((c) => {
  if (!c.width) return { ink: 0, data: '' };
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let ink = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i]) ink++;
  return { ink, data: c.toDataURL() };
}), sel);
const ink = async (page, sel) => (await paint(page, sel)).reduce((n, c) => n + c.ink, 0);
const shown = async (page, sel) => (await paint(page, sel)).map((c) => c.data).join();

for (const [name, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    test('Birds is for rent, flies, and takes the place of Orbit', async ({ page }) => {
      const errors = await seed(page);
      const tile = page.locator('[data-lk="frame-birds"]');
      await expect(tile).toContainText('Birds');
      await expect(tile).toContainText('10.000');
      await tile.scrollIntoViewIfNeeded();
      await expect.poll(() => ink(page, TILE)).toBeGreaterThan(50);
      const before = await shown(page, TILE);
      await expect.poll(() => shown(page, TILE)).not.toBe(before);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-looks.png' });

      await tile.click();
      await page.locator('[data-lk-buy="frame-birds"]').click();
      await expect.poll(() => page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).frame)).toBe('frame-birds');
      await page.goto(URL + '#profile'); await page.reload();
      await page.evaluate(() => window.UI.animSetting('normal'));
      await expect(page.locator('.pf-hero .av.fr-birds')).toBeVisible();
      await expect(page.locator('.pf-hero .av.fr-orbit')).toHaveCount(0);
      await expect.poll(() => ink(page, '.pf-hero .av.fr-birds')).toBeGreaterThan(50);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (SHOTS) for (const i of [1, 2, 3]) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '-profile-' + i + '.png' }); }
      expect(errors).toEqual([]);
    });
  });
}

test('there are three birds, drawn on both sides of the picture as they go round', async ({ page }) => {
  await seed(page);
  const seen = await page.evaluate(() => {
    const fly = window.MosjesBirds.fly, sides = [new Set(), new Set(), new Set()];
    let most = 0;
    for (let t = 0; t < 8; t += 0.1) {
      const birds = fly(t); most = Math.max(most, birds.length);
      birds.forEach((b, i) => sides[i].add(b.front));
    }
    return { most, sides: sides.map((s) => s.size) };
  });
  expect(seen).toEqual({ most: 3, sides: [2, 2, 2] });
});

for (const still of ['animations off', 'reduced motion']) {
  test(still + ': the birds are there and hang still', async ({ page }) => {
    if (still === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page, still === 'reduced motion' ? 'normal' : 'off');
    await page.locator('[data-lk="frame-birds"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await ink(page, TILE)).toBeGreaterThan(50);
    const before = await shown(page, TILE);
    await page.waitForTimeout(400);
    expect(await shown(page, TILE)).toBe(before);
  });
}
