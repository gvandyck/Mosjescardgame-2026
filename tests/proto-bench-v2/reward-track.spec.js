// The reward track (Play's level line, or the Profile card): the rows read cleanly on a phone and a 1920x1080 desktop.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs reward-track
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 800 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '.png' }) : null);

/* Gandalf at level 24 (the screen from the report): a level in the middle of the track, rewards paid up to 19. */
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
    S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: to(24) + 590, road: { duelist: 600, trader: 250, collector: 150 }, rewarded: 24, seen: 24 }); });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the track opens centred on your level, and its rows fit the box', async ({ page }) => {
      const errors = await seed(page);
      await page.locator('[data-lvl-line]').first().click();
      const box = page.locator('#lvl-rewards .lvr-box');
      await expect(page.locator('#lvl-rewards .lvr-now')).toContainText('Level 24');
      await shot(page, 'reward-track-' + name);
      // nothing sticks out of the box sideways, and the list is centred in the window
      const geo = await page.evaluate(() => {
        const b = document.querySelector('#lvl-rewards .lvr-box').getBoundingClientRect();
        const rows = [...document.querySelectorAll('#lvl-rewards .lvr-row')].map((r) => r.getBoundingClientRect());
        return { left: b.left, right: window.innerWidth - b.right, overflow: rows.some((r) => r.right > b.right + 1 || r.left < b.left - 1) };
      });
      expect(geo.overflow).toBe(false);
      // a reward name wraps into words, never letter by letter (the phone bug: "Glowing Sea" in a one-letter column)
      const names = await page.evaluate(() => [...document.querySelectorAll("#lvl-rewards .lvr-name")].map((n) => ({ w: n.getBoundingClientRect().width, h: n.getBoundingClientRect().height, t: n.textContent })));
      for (const n of names) expect.soft(n.h, n.t).toBeLessThan(46);
      expect(Math.abs(geo.left - geo.right)).toBeLessThan(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
      await expect(box).toBeVisible();
    });
  });
}
