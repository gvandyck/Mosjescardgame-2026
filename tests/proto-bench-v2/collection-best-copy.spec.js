// Bench v2 Collection: every tile shows your BEST copy of that card (Gandalf, 6 Dec: "if you have a holo it is shown
// in the collection screen"). Best = shiniest finish first (Confetti > Holo > plain), then the highest grade.
// A Holo/Confetti tile gets a small tag and shimmers on its own, so foils stand out at a glance.
// Run: BENCH_PORT=5547 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-best-copy
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const r = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });

async function seed(page, owned) {
  await page.goto(URL);
  await page.evaluate((owned) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: {} });
      p.copies = {};
      Object.keys(owned).forEach((id) => { p.collection[id] = owned[id].length; p.copies[id] = owned[id]; });
      window.MosjesCopies.sync(p);
    });
  }, owned);
  await page.goto(URL + '#collection');
}
const tile = (page, id) => page.locator('#screen .cell:has([data-card="' + id + '"])');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('3 copies, one of them Holo: the tile shows the Holo, tagged, and still says ×3', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const ids = await page.goto(URL).then(() => page.evaluate(() => window.MOSJES_DECK.cards.slice().sort((a, b) => (a.number || 0) - (b.number || 0)).slice(0, 4).map((c) => c.id)));
      const [holoId, confId, plainId, tieId] = ids;
      await seed(page, {
        // plain 10, Holo 7, plain 9: the Holo wins (shiniest first), even though its grade is lowest
        [holoId]: [{ finish: 'normal', scores: r(10, 10, 10, 10) }, { finish: 'holo', scores: r(7, 8, 8, 8) }, { finish: 'normal', scores: r(9, 9, 9, 9) }],
        [confId]: [{ finish: 'holo', scores: r(10, 10, 10, 10) }, { finish: 'confetti', scores: r(8, 8, 8, 8) }],
        [plainId]: [{ finish: 'normal', scores: r(7, 7, 7, 7) }, { finish: 'normal', scores: r(10, 10, 10, 10) }],
        // two Holos: the higher grade wins
        [tieId]: [{ finish: 'holo', scores: r(7, 7, 7, 7) }, { finish: 'holo', scores: r(10, 10, 10, 10) }],
      });
      const t = tile(page, holoId);
      await expect(t.locator('.mc')).toHaveClass(/fin-holo/);
      await expect(t.locator('.mc')).toHaveClass(/\bshim\b/);   // shimmers on its own (foil-shimmer.spec.js)
      await expect(t.locator('.fin-tag')).toHaveText(/holo/i);
      await expect(t.locator('.fin-tag')).toBeVisible();
      await expect(t.locator('.count-badge')).toContainText('×3');
      await expect(tile(page, confId).locator('.mc')).toHaveClass(/fin-confetti/);
      await expect(tile(page, confId).locator('.fin-tag')).toHaveText(/confetti/i);
      await expect(tile(page, plainId).locator('.mc')).not.toHaveClass(/fin-/);
      await expect(tile(page, plainId).locator('.fin-tag')).toHaveCount(0);
      // Same finish: the highest grade wins. The best-copy pick is the copies helper the tile uses.
      expect(await page.evaluate((id) => window.MosjesCopies.bestIndex(window.MosjesSave.me(), id), tieId)).toBe(1);
      expect(await page.evaluate((id) => window.MosjesCopies.bestIndex(window.MosjesSave.me(), id), holoId)).toBe(1);
      expect(await page.evaluate((id) => window.MosjesCopies.bestIndex(window.MosjesSave.me(), id), plainId)).toBe(1);
      // The tag sits inside the screen, not cut off.
      const box = await t.locator('.fin-tag').boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      // Tapping the Holo tile opens the viewer on that Holo copy.
      await t.locator('[data-card]').click();
      await expect(page.locator('#screen .coll-view-card .mc').first()).toHaveClass(/fin-holo/);
      expect(errors).toEqual([]);
    });
  });
}
