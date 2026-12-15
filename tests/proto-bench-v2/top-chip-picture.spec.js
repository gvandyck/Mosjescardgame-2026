// Bench v2: the account chip in the top bar shows your chosen profile picture, not your letter (Gandalf, 14 Dec 2026:
// "why no profile image here? i selected a profile image but its not showing here"). Phone and desktop.
// Run: BENCH_PORT=5631 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs top-chip-picture
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    let sum = 0; for (let i = 1; i < 31; i++) sum += R.need(i);
    S.reset(); window.MosjesAutoPool.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: sum, rewarded: 31, seen: 31 }); p.coins = 200000; });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}

/* Move inside the game, as a tap on the menu does: no reload. */
const go = (page, route) => page.evaluate((r) => window.Shell.go(r), route);
const chip = (page) => page.locator('.dash-top .who .av');
const loaded = (page) => expect.poll(() => chip(page).locator('img').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);

/* The chip sits on the Lobby at every size, and on desktop also above every other screen. */
for (const [size, viewport, mobile] of SIZES) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the chip shows the chosen picture, follows a change and falls back to the letter', async ({ page }) => {
      const errors = await seed(page);
      await expect(chip(page)).toHaveText('G');
      await expect(chip(page).locator('img')).toHaveCount(0);

      await go(page, 'looks');
      await page.locator('[data-lk="pic-fire"]').click();
      await page.getByRole('button', { name: 'Buy for 50.000' }).click();
      await expect(page.getByRole('button', { name: 'Back to your letter' })).toBeVisible();
      if (!mobile) await expect(chip(page).locator('img')).toHaveAttribute('src', 'img/pics/fire.webp');   // right away, same page

      await go(page, 'dashboard');
      await expect(chip(page).locator('img')).toHaveAttribute('src', 'img/pics/fire.webp');
      await loaded(page);
      // Fills the same rounded square.
      const boxes = await chip(page).evaluate((el) => {
        const a = el.getBoundingClientRect(), i = el.querySelector('img'), b = i.getBoundingClientRect(), s = getComputedStyle(i);
        return { a: [a.x, a.y, a.width, a.height], b: [b.x, b.y, b.width, b.height], fit: s.objectFit, round: getComputedStyle(el).borderTopLeftRadius };
      });
      expect(boxes.b).toEqual(boxes.a);
      expect(boxes.fit).toBe('cover');
      expect(boxes.round).toBe('28%');
      if (SHOTS) await page.locator('.dash-top .who').screenshot({ path: SHOTS + '/chip-' + size + '.png' });
      if (SHOTS) await page.screenshot({ path: SHOTS + '/lobby-' + size + '.png' });

      // Changed somewhere else while the Lobby stays open (another device): the chip follows.
      await page.evaluate(() => { window.MosjesSave.changeMe((p) => { window.MosjesFlexShop.equip(p, 'pic', ''); }); document.querySelector('#screen').appendChild(document.createElement('i')); });
      await expect(chip(page).locator('img')).toHaveCount(0);
      await expect(chip(page)).toHaveText('G');
      expect(errors).toEqual([]);
    });

    test('after a fresh load the picture is there; one that does not load leaves the letter', async ({ page }) => {
      const errors = await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex = { own: { 'pic-lava': 1 }, wear: { pic: 'pic-lava' } }; }));
      await page.reload();
      await expect(chip(page).locator('img')).toHaveAttribute('src', 'img/pics/lava.webp');

      await page.route('**/img/pics/**', (r) => r.abort());
      await page.reload();
      await expect(chip(page).locator('img')).toHaveCount(0);
      await expect(chip(page)).toHaveText('G');
      expect(errors).toEqual([]);
    });
  });
}
