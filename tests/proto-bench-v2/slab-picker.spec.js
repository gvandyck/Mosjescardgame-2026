// Bench v2 "Slab a card": your foil copy must be easy to find (Gandalf, 8 Dec: "why cant i select the martin wavey i got
// to slab it?"). The list goes by card number like the Collection, a tile shows your best copy, and a tap picks that copy.
// Run: BENCH_PORT=5567 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slab-picker
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const MARTIN = 'martin-precision-driver';

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* Like his save: one of every card, and three Martins of which the third is Wavey. */
async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((martin) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      window.MOSJES_DECK.cards.forEach((c) => { if (c.id !== martin && !c.foilOnly) window.MosjesCopies.add(p, c.id, 'normal'); });
      ['normal', 'normal', 'wavey'].forEach((f) => window.MosjesCopies.add(p, martin, f));
    });
  }, MARTIN);
  return errors;
}

test('Slab a card: card-number order, the Wavey is shown and a tap picks it', async ({ page }) => {
  const errors = await seeded(page);
  await page.goto(URL + '#slabs-grade');
  const tile = page.locator('#screen [data-pick="' + MARTIN + '"]');
  await expect(tile).toBeAttached();

  const order = await page.$$eval('#screen [data-pick]', (all) => all.map((b) => window.MosjesEngine.def(b.dataset.pick).number));
  expect(order, 'same order as the Collection: by card number').toEqual(order.slice().sort((a, b) => a - b));
  await tile.scrollIntoViewIfNeeded();   // Martin is #035 since the per-set numbers (9 Dec), not on the first screen any more
  await expect(tile).toBeInViewport();
  await expect(tile.locator('.fin-tag-wavey')).toHaveText('Wavey');
  await expect(page.locator('#screen [data-do=seal]'), 'nothing picked: no fixed price yet').toHaveText('Send to grading · from 50 coins');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/slab-picker.png' });

  await tile.click();
  await expect(page.locator('#screen .cond-copies [data-copy="2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#screen [data-do=seal]')).toHaveText('Send to grading · 200 coins');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/slab-picker-picked.png' });

  // The plain copies are still one tap away.
  await page.locator('#screen .cond-copies [data-copy="0"]').click();
  await expect(page.locator('#screen .cond-copies [data-copy="0"]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('Collection pop-up → Grade (19 Dec: the speeds are right there): that copy goes to the grader at once', async ({ page }) => {
  const errors = await seeded(page);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + MARTIN + '"]').click();
  await expect(page.locator('#screen .coll-view .cond-copies [data-copy="2"]')).toHaveAttribute('aria-pressed', 'true');
  const uid = await page.evaluate((id) => window.MosjesSave.me().copies[id][2].uid, MARTIN);
  await page.locator('#screen .coll-view [data-send][data-speed=regular]').click();
  await expect(page.locator('#screen .sent-page')).toBeVisible();
  expect(await page.evaluate(() => window.MosjesSlabs.grading()[0].copy.uid)).toBe(uid);
  expect(errors).toEqual([]);
});
