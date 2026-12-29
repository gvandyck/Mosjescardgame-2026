// Bench v2: turn each trophy on or off for your Profile card (Gandalf, 24 Dec 2026: "i cant see my collection icon now even though
// it says its on"). Nine trophies: the card shows eight by itself, and all of them when you say so (26 Dec).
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
      await expect(page.locator('.sc-count')).toHaveText('On your card: 8 of 9');
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'false');   // the switch says what the card shows
      await expect(sw('all')).toHaveAttribute('aria-checked', 'false');
      await sw('all').click();   // every trophy (26 Dec)
      await expect(page.locator('.sc-count')).toHaveText('On your card: 9 of 9');
      await expect(sw('collection')).toHaveAttribute('aria-checked', 'true');
      await expect(card.locator('[data-tr]')).toHaveCount(9);
      await sw('all').click();
      await expect(card.locator('[data-tr]')).toHaveCount(8);
      await sw('collection').click();   // the ninth, one by one
      await expect(sw('all')).toHaveAttribute('aria-checked', 'true');
      await page.locator('.sc-sheet .sc-row').last().scrollIntoViewIfNeeded();
      await expect(page.locator('.sc-count')).toBeInViewport({ ratio: 1 });   // also at the end of the list
      await shot(page, 'onoff-end');
      await sw('wins').click();
      await expect(sw('all')).toHaveAttribute('aria-checked', 'false');
      await expect(page.locator('.sc-count')).toHaveText('On your card: 8 of 9');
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

    test('all of them fit, on your card and for a friend', async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesTrophyRules; S.reset();
        for (const name of ['Coert', 'Gandalf']) {
          S.create(name);
          S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 });
            p.flex = { mos: 1, trophies: Object.fromEntries(R.ids().map((id, i) => [id, Math.min(R.top(id), 1 + i % 4)])), own: { 'mat-night-wave': 1 }, wear: { mat: 'mat-night-wave' } }; });
        }
      });
      await page.goto(URL + '#profile');
      await menuButton(page, 'Showcase', 'All trophies');
      await shot(page, 'all-list-before');
      await page.locator('.sc-sheet [data-tr-on=all]').click();
      await shot(page, 'all-list');
      // Two across on a wide screen, one on a phone; the title and Close stay while the list scrolls under a soft scroll bar (26 Dec).
      const list = page.locator('.sc-list');
      expect(new Set(await list.locator('[data-tr-row]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().left)))).size).toBe(mobile ? 1 : 2);
      await list.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      for (const sel of ['.sc-sheet h3', '.sc-count', '.sc-sheet [data-c=no]', '.sc-sheet [data-tr-row=set-youri]']) await expect(page.locator(sel)).toBeInViewport({ ratio: 1 });
      expect(await list.locator('.sc-row').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
      if (!mobile) expect(await list.evaluate((e) => getComputedStyle(e, '::-webkit-scrollbar-button').display)).toBe('none');
      await page.keyboard.press('Escape');
      const tidy = (sel) => page.locator(sel).evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length);
      await expect(page.locator('#screen .cab [data-tr]')).toHaveCount(22);
      expect(await tidy('#screen .cab .cab-cell')).toBe(0);
      if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.locator('#screen .pf-panel').first().screenshot({ path: process.env.SHOT_DIR + '/all-card-' + size + '.png' }); }
      await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Coert').id); window.Shell.go('friends'); });
      await page.locator('#screen .pf-friend', { hasText: 'Gandalf' }).click();
      await expect(page.locator('#screen .friend .cab-cell:not(.empty)')).toHaveCount(22);
      expect(await tidy('#screen .friend .cab-cell')).toBe(0);
    });
  });
}
