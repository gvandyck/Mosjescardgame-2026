// The level reward track as ONE horizontal strip of small icons (Gandalf, 23 Dec 2026): playmat art, coins, Duure packs,
// Auto opener speeds; your level in view when it opens; a side scroll on the phone, wheel + arrows on the desktop.
// Run: BENCH_PORT=5587 SHOT_DIR=<folder> npx playwright test -c tests/proto-bench-v2/playwright.config.cjs level-track-strip
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '.png' }) : null);

/* Gandalf at level 23 (the playmat "Orange Roots" is the reward at 23). Nothing left to announce. */
async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    const to = (level) => { let sum = 0; for (let i = 1; i < level; i++) sum += R.need(i); return sum; };
    S.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: to(23) + 900, road: { duelist: 600, trader: 250, collector: 150 }, rewarded: 23, seen: 23 }); });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the track is one horizontal strip: your level in view, a phone side scroll, a playmat shows its art', async ({ page }) => {
      const errors = await seed(page);
      // open it from the Profile level card (data-lvl-open), the same click a player makes
      await page.goto(URL + '#profile');
      await page.locator('.lvl-card[data-lvl-open]').first().click();
      await expect(page.locator('#lvl-rewards')).toBeVisible();
      await shot(page, 'track-strip-' + name);

      // one strip, one scroll box, one row of levels
      await expect(page.locator('#lvl-rewards .lvr-strip')).toHaveCount(1);
      await expect(page.locator('#lvl-rewards .lvr-track')).toHaveCount(1);
      const row = await page.evaluate(() => {
        const items = [...document.querySelectorAll('#lvl-rewards .lvr-item')];
        return { count: items.length, rows: new Set(items.map((i) => Math.round(i.getBoundingClientRect().top))).size };
      });
      expect(row.count).toBeGreaterThanOrEqual(40);
      expect(row.rows).toBe(1);

      // your level (23) is in view when the track opens
      const inView = await page.evaluate(() => {
        const t = document.querySelector('#lvl-rewards .lvr-track'), n = t.querySelector('.lvr-now');
        const a = t.getBoundingClientRect(), b = n.getBoundingClientRect();
        return b.left >= a.left - 1 && b.right <= a.right + 1;
      });
      expect(inView).toBe(true);
      await expect(page.locator('#lvl-rewards .lvr-now')).toContainText('Level 23');
      await expect(page.locator('#lvl-rewards .lvr-next')).toContainText('Level 24');

      // a playmat level shows its art (Orange Roots, level 23)
      const art = page.locator('#lvl-rewards .lvr-item[data-level="23"] img');
      await expect(art).toHaveAttribute('src', /mat-roots\.webp$/);
      await expect.poll(() => art.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);

      const scroll = await page.evaluate(() => {
        const t = document.querySelector('#lvl-rewards .lvr-track');
        return { scrollable: t.scrollWidth > t.clientWidth, overflowX: getComputedStyle(t).overflowX };
      });
      expect(scroll.overflowX).toBe('auto');
      if (name === 'phone') {
        // phone: the strip side-scrolls (touch swipes move this same native scroll box)
        expect(scroll.scrollable).toBe(true);
        await expect(page.locator('#lvl-rewards .lvr-arrow')).toHaveCount(2);
        await expect(page.locator('#lvl-rewards .lvr-arrow').first()).toBeHidden();
        const moved = await page.evaluate(() => {
          const t = document.querySelector('#lvl-rewards .lvr-track'), before = t.scrollLeft;
          t.scrollLeft = before + 200;
          return t.scrollLeft > before;
        });
        expect(moved).toBe(true);
      } else if (scroll.scrollable) {
        // desktop: the arrows move the strip
        const right = page.locator('#lvl-rewards .lvr-arrow[data-dir="1"]');
        await expect(right).toBeVisible();
        const before = await page.evaluate(() => document.querySelector('#lvl-rewards .lvr-track').scrollLeft);
        await right.click();
        await expect.poll(() => page.evaluate(() => document.querySelector('#lvl-rewards .lvr-track').scrollLeft)).toBeGreaterThan(before);
      }
      await shot(page, 'track-strip-after-' + name);
      expect(errors).toEqual([]);
    });
  });
}
