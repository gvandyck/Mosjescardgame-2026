// Bench v2 grading from the Collection pop-up (Gandalf, 22 Dec: "when clicking on the express/grade dont send the player to
// another screen, keep this screen, just close the pop-up"). Before (19 Dec) it went to "Sent to grading" with a Back button.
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

for (const speed of ['regular', 'express']) {
  test(speed + ' from the Collection: the pop-up closes and you stay on Collection, same scroll', async ({ page }) => {
    const { id, errors } = await seed(page);
    await page.goto(URL + '#collection');
    const tile = page.locator('#screen [data-card="' + id + '"]').first();
    await tile.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan(200);
    await tile.click();
    await page.locator('#screen .coll-cond [data-send][data-speed=' + speed + ']').click();
    await expect(page.locator('#screen .coll-view')).toHaveCount(0);
    await expect(page.locator('#screen .sent-page')).toHaveCount(0);
    expect(await page.evaluate(() => location.hash)).toBe('#collection');
    await expect(page.locator('#toast')).toBeVisible();
    await expect(page.locator('#toast')).toContainText('Sent to grading. It comes back');
    expect(await page.evaluate(() => window.MosjesSlabs.grading().length)).toBe(1);
    expect(Math.abs(await page.evaluate(() => window.scrollY) - y)).toBeLessThan(40);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/sent-stay-on-collection-' + speed + '.png' });
    // Open it again: one copy fewer (it is at the grader).
    await page.locator('#screen [data-card="' + id + '"]').first().click();
    await expect(page.locator('#screen .coll-cond .cond-copies [data-copy]')).toHaveCount(2);
    expect(errors).toEqual([]);
  });
}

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
