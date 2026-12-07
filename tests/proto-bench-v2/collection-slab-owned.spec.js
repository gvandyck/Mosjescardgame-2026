// A card you only have as a slab (or at the grader) counts as collected; deck and selling stay on loose cards.
// Run: BENCH_PORT=5522 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-slab-owned
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

test('Slab-only and at-the-grader cards count on Collection, Home and Profile; the deck builder offers no copy', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  const info = await page.evaluate(() => {
    const p = window.MosjesSave.me(), all = window.MOSJES_DECK.cards.slice().sort((a, b) => a.number - b.number);
    const [slabbed, away, none] = all.filter((c) => !p.collection[c.id]);
    window.MosjesSave.changeMe((me) => {
      me.slabs.push({ id: 's1', cardId: slabbed.id, grade: 10, finish: 'holo', at: 1 });
      me.slabVault = { featured: 's1', open: null, cert: 1, grading: [{ id: 'g1', back: Date.now() + 36e5, slab: { id: 'g1', cardId: away.id, grade: 8, finish: 'normal' } }] };
    });
    return { slabbed: slabbed.id, away: away.id, none: none.id, loose: Object.keys(p.collection).length, total: all.length };
  });
  const expected = (info.loose + 2) + ' / ' + info.total;
  await page.setViewportSize({ width: 390, height: 844 });   // the Collection tile on Home is the phone layout's
  await page.goto(URL + '#dashboard');
  await expect(page.locator('#screen')).toContainText(expected + ' cards');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL + '#profile');
  await expect(page.locator('#screen .pf-who')).toContainText(expected + ' different cards');
  expect(await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).owned)).toBe(info.loose + 2);

  await page.goto(URL + '#collection');
  await expect(page.locator('.coll-counts [data-n=owned]')).toContainText(expected);
  await expect(page.locator('.cell.cased')).toHaveCount(2);
  await expect(page.locator('.cell.cased .count-badge')).toHaveText([/^(Slab|At grader)$/, /^(Slab|At grader)$/]);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/slab-owned.png' });
  await page.locator('[data-filter=missing]').click();
  await expect(page.locator('.cell.missing')).toHaveCount(info.total - info.loose - 2);
  await page.locator('[data-filter=all]').click();
  await page.locator('[data-sort=value]').click();
  await page.locator('.cell-btn[data-cell-slab]').click();
  await expect(page.getByText('Your Slab Vault').first()).toBeVisible();

  // Deck builder and selling: nothing to add or sell for a card without a loose copy.
  await page.goto(URL + '#deck');
  await expect(page.locator('.cell.cased')).toHaveCount(2);
  await expect(page.locator('.cell.cased button:not(.cell-btn)')).toHaveCount(0);
  const loose = await page.evaluate((i) => ({
    deck: window.MosjesDeck.spare(window.MosjesSave.me(), i.slabbed).length,
    sell: window.MosjesSellPick.sellable(window.MosjesSave.me(), i.slabbed).length
  }), info);
  expect(loose).toEqual({ deck: 0, sell: 0 });
  expect(errors).toEqual([]);
});
