// Bench v2 Profile, Choose slabs: the Slab Vault's search bar, Cards row, Show row and Name sort (Gandalf, 26 Dec 2026:
// "add exact same filter/sorts for selecting a Slab showcase as we did for vault"). A picked slab stays picked when hidden.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs showcase-filter
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const slab = (id, cardId, grade, finish, at) => ({ id, cardId, grade, finish, at, cert: at, holo: finish !== 'normal',
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 }, topper: grade === 10 ? { no: 1 } : undefined });
const SLABS = [slab('n9', 'jeffrey-strongman', 9, 'normal', 1), slab('n10', 'kannetje-melk', 10, 'normal', 2),
  slab('h8', 'jeffrey-strongman', 8, 'holo', 3), slab('w10', 'martin-precision-driver', 10, 'wavey', 4),
  slab('w95', 'gandoe-cloude-wizard', 9.5, 'wavey', 5), slab('f10', 'te-hard-gaan', 10, 'dubbel', 6),
  slab('f95', 'ff-haaltje-nemen', 9.5, 'dubbel', 7), slab('n7', 'michelle-iron-tuk', 7, 'normal', 8)];

for (const [name, size, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 395, height: 780 }, true]]) {
  test.describe(name, () => {
    test.use({ viewport: size, isMobile: mobile, hasTouch: mobile });
    test('Choose slabs searches, filters and sorts like the Vault; hidden picks stay', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate((slabs) => {
        const S = window.MosjesSave;
        S.reset(); S.create('Gandalf');
        S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs, slabVault: { featured: 'n9', open: null, profile: ['f10', 'n7'] } }); });
        localStorage.setItem('mosjes.bench.vault-filter', JSON.stringify({ fin: 'holo', kind: 'mosje', ten: false }));   // the Vault's own choice
      }, SLABS);
      await page.goto(URL + '#profile');
      await menuButton(page, 'Showcase', 'Choose slabs');
      const pick = page.locator('#screen .sc-pick'), box = pick.locator('[data-coll-q]');
      const shown = () => pick.locator('[data-pf-pick]').evaluateAll((l) => l.map((b) => b.dataset.pfPick));
      const order = () => pick.locator('.sc-item[data-drag-id]').evaluateAll((l) => l.map((b) => b.dataset.dragId));
      const picks = async () => (await order()).slice(0, 2);
      expect(await shown()).toHaveLength(8);   // the Vault's choice does not count here
      const before = await order();
      expect(await picks()).toEqual(['f10', 'n7']);
      await expect(pick.locator('.vault-kinds .chip')).toHaveText(['All 8', 'Mosjes 5', 'Piecies 1', 'Snelle 1', 'Energy 1']);
      await expect(pick.locator('.vault-show:not(.vault-kinds) .chip')).toHaveText(['All 8', 'Common 3', 'Holo 1', 'Wavey 2', 'Fuzzy 2', '10s only 3']);

      await pick.locator('[data-kind=mosje]').click();
      expect((await shown()).sort()).toEqual(['h8', 'n7', 'n9', 'w10', 'w95']);
      await expect(pick.locator('[data-kind=mosje]')).toBeFocused();
      expect(await order()).toEqual(before);   // f10 is hidden, and still in the showcase
      await pick.locator('[data-sort=name]').click();
      expect((await shown())[0]).toBe('w95');   // Gandoe
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/showcase-filter-' + name + '.png' }); }
      await pick.locator('[data-fin=wavey]').click();
      expect(await shown()).toEqual(['w95', 'w10']);
      await pick.locator('[data-kind=""]').click();
      await pick.locator('[data-fin=""]').click();

      await box.click();
      await page.keyboard.type('strongman');
      await expect.poll(async () => (await shown()).sort()).toEqual(['h8', 'n9']);
      await expect(box).toBeFocused();
      const swap = (await order()).includes('n9') ? 'h8' : 'n9';
      await pick.locator('[data-pf-pick=' + swap + ']').click();   // pick from what you found
      await expect(box).toHaveValue('strongman');
      expect(await order()).toContain(swap);
      expect(await picks()).toEqual(['f10', 'n7']);
      await box.fill('<b>zzz');
      await expect(pick.locator('.vf-none')).toHaveText('No slabs found for “<b>zzz”.');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      for (const b of await pick.locator('.coll-sort .chip, .coll-search').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

      await pick.locator('[data-pf=done]').click();
      await menuButton(page, 'Showcase', 'Choose slabs');
      await expect(box).toHaveValue('');   // opened again: all slabs
      expect(await shown()).toHaveLength(8);
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mosjes.bench.vault-filter')).fin)).toBe('holo');
      expect(errors).toEqual([]);
    });
  });
}
