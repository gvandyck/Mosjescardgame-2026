// Bench v2 "Sent to grading" (Gandalf, 19 Dec: "have a button to go back to your collection"). Opened from the Collection
// pop-up's grading buttons it leads back there: same scroll, the same card's pop-up open again. From the Vault: as before.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sent-back-to-collection
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* Every card once, and three copies of a card far down the grid. */
async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const id = await page.evaluate(() => {
    const S = window.MosjesSave, all = window.MOSJES_DECK.cards.filter((c) => !c.foilOnly);
    const d = all.slice().sort((a, b) => (a.number || 0) - (b.number || 0))[Math.floor(all.length * 0.7)];
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      all.forEach((c) => window.MosjesCopies.add(p, c.id, 'normal'));
      window.MosjesCopies.add(p, d.id, 'normal'); window.MosjesCopies.add(p, d.id, 'holo');
    });
    return d.id;
  });
  return { id, errors };
}
async function sendFromCollection(page, id) {
  await page.goto(URL + '#collection');
  const tile = page.locator('#screen [data-card="' + id + '"]').first();
  await tile.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(200);
  await tile.click();
  await page.locator('#screen .coll-cond [data-send][data-speed=regular]').click();
  await expect(page.locator('#screen .sent-page')).toBeVisible();
  return y;
}
const backAt = async (page, id, y) => {
  await expect(page.locator('#screen .coll-view')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe('#collection');
  await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', new RegExp('.'));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 40);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 40);
  await expect(page.locator('#screen .coll-cond .cond-copies [data-copy]')).toHaveCount(2);   // that card: 3 copies, one at the grader
};

test('from the Collection: "Back to Collection" is the main button and brings the card back', async ({ page }) => {
  const { id, errors } = await seed(page);
  const y = await sendFromCollection(page, id);
  const back = page.getByRole('button', { name: 'Back to Collection' });
  await expect(back).toHaveClass(/primary/);
  await expect(page.locator('#screen [data-do=vault]')).not.toHaveClass(/primary/);
  await expect(page.locator('#screen [data-do=again]')).toBeVisible();
  await expect(page.locator('#screen .app-back')).toHaveAttribute('aria-label', 'Back to your Collection');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/sent-back-to-collection.png' });
  await back.click();
  await backAt(page, id, y);
  expect(errors).toEqual([]);
});

test('from the Collection: the back arrow goes back there too', async ({ page }) => {
  const { id, errors } = await seed(page);
  const y = await sendFromCollection(page, id);
  await page.locator('#screen .app-back').click();
  await backAt(page, id, y);
  expect(errors).toEqual([]);
});

test('from Slab a card: the buttons stay as they were', async ({ page }) => {
  const { id, errors } = await seed(page);
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + id + '"]').click();
  await page.locator('#screen [data-do=seal]').click();
  await expect(page.locator('#screen .sent-page')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to Collection' })).toHaveCount(0);
  await expect(page.locator('#screen [data-do=vault]')).toHaveClass(/primary/);
  await expect(page.locator('#screen .app-back')).toHaveAttribute('href', '#slabs');
  expect(errors).toEqual([]);
});
