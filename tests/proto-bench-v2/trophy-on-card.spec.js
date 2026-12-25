// Bench v2: turn each trophy on or off for your Profile card (Gandalf, 24 Dec 2026: "i cant see my collection icon now even though
// it says its on"). Nine trophies, room for eight: Collection was "In cabinet" but not on the card.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-on-card
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const NINE = { packs: 3, wins: 1, graded: 1, collection: 1, tycoon: 2, 'set-alyssa': 2, 'set-binti': 3, 'set-ming': 3, 'set-ronald': 3 };

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    const shot = async (page, name) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-' + size + '.png' }); } };

    test('swap Wins for Collection; it stays, and friends see the same card', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate((trophies) => {
        const S = window.MosjesSave; S.reset();
        for (const name of ['Coert', 'Gandalf']) {
          S.create(name);
          S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 }); p.flex = { mos: 1, trophies, own: { 'mat-night-wave': 1 }, wear: { mat: 'mat-night-wave' } }; });
        }
      }, NINE);
      await page.goto(URL + '#profile');
      const card = page.locator('#screen .cab'), sw = (id) => page.locator('.sc-sheet [data-tr-on=' + id + ']');
      await expect(card.locator('[data-tr]')).toHaveCount(8);
      await expect(card.locator('[data-tr=collection]')).toHaveCount(0);

      await menuButton(page, 'Showcase', 'All trophies');
      await expect(page.locator('.sc-count')).toHaveText('On your card: 8 of 8');
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'false');   // the switch says what the card shows
      await sw('collection').click();
      await expect(page.locator('.sc-count')).toHaveText('Your card is full. Turn one off first.');
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'false');
      await shot(page, 'onoff-full');
      await page.locator('.sc-sheet .sc-row').last().scrollIntoViewIfNeeded();
      await expect(page.locator('.sc-count')).toBeInViewport({ ratio: 1 });   // also at the end of the list
      await shot(page, 'onoff-end');
      await sw('wins').click();
      await expect(page.locator('.sc-count')).toHaveText('On your card: 7 of 8');
      await sw('collection').click();
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'true');
      await expect(card.locator('[data-tr=collection]')).toHaveCount(1);   // at once, behind the list
      await sw('mos').click();
      await expect(page.locator('#screen .cab-top')).toHaveCount(0);
      await sw('mos').click();
      await shot(page, 'onoff-list');
      expect(await page.locator('.sc-sheet .sc-switch').evaluateAll((l) => l.filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length)).toBe(0);
      await page.keyboard.press('Escape');

      await page.reload();
      await expect(card.locator('[data-tr=collection]')).toHaveCount(1);
      await expect(card.locator('[data-tr=wins]')).toHaveCount(0);
      await shot(page, 'onoff-card');
      await card.locator('[data-tr=collection]').click();   // its own pop-up has the same switch
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'true');
      await expect(page.locator('.sc-sheet')).not.toContainText('In cabinet');
      await shot(page, 'onoff-one');
      await page.keyboard.press('Escape');

      await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Coert').id); window.Shell.go('friends'); });
      await page.locator('#screen .pf-friend', { hasText: 'Gandalf' }).click();
      await expect(page.locator('#screen .friend .cab-cell:not(.empty)')).toHaveCount(8);
      await expect(page.locator('#screen .friend .cab')).toContainText('Collection');
      await expect(page.locator('#screen .friend .cab')).not.toContainText('Wins');
      expect(errors).toEqual([]);
    });
  });
}
