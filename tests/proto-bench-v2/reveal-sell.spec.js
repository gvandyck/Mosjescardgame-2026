// Bench v2 grade result (Gandalf, 19 Dec: "add a sell directly from slab grading"). Next to "Put in vault" and "Slab another"
// the result screen offers "Sell for N": the Slab Vault's own instant sale (same price, same yes/no, same daily limit).
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs reveal-sell
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function toResult(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const id = await page.evaluate(() => {
    const S = window.MosjesSave, d = window.MOSJES_DECK.cards.find((c) => !c.foilOnly);
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      window.MosjesCopies.add(p, d.id, 'holo'); window.MosjesCopies.add(p, d.id, 'normal');
    });
    return d.id;
  });
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + id + '"]').click();
  await page.locator('#screen [data-do=seal]').click();
  await page.locator('#screen .sent-box').waitFor();
  await page.evaluate(() => window.MosjesSlabs.rush());
  await page.locator('#screen [data-reveal]').first().click();
  await expect(page.locator('#screen [data-do=view]')).toBeVisible({ timeout: 15000 });
  return { id, errors };
}

for (const [name, width, height, isMobile] of [['desktop', 1920, 1080, false], ['phone', 412, 820, true]]) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    test('"Sell for N" on the result sells the new slab at the Vault\'s price', async ({ page }) => {
      const { errors } = await toResult(page);
      const slab = await page.evaluate(() => window.MosjesSave.me().slabs[0].id);
      const q = await page.evaluate((id) => window.MarketService.quote(id), slab);
      const sell = page.locator('#screen .reveal-actions [data-do=sell]');
      await expect(sell).toHaveText('Sell for ' + await page.evaluate((n) => window.MosjesMarketUI.num(n), q.sell));
      await expect(page.locator('#screen .reveal-actions [data-do=view]')).toHaveClass(/primary/);
      await expect(page.locator('#screen .reveal-actions [data-do=again]')).toBeVisible();
      if (SHOTS) { await sell.scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/reveal-sell-' + name + '.png' }); }

      const before = await page.evaluate(() => window.MosjesSave.me().coins);
      await sell.click();
      await page.locator('.st-sure [data-c=yes], [data-c=yes]').first().click();
      await expect(page.locator('#screen .reveal-text h2')).toHaveText(/^Sold for /);
      expect(await page.evaluate(() => window.MosjesSave.me().coins)).toBe(before + q.sell);
      expect(await page.evaluate((id) => window.MosjesSave.me().slabs.some((s) => s.id === id), slab)).toBe(false);
      await expect(page.locator('#screen .reveal-actions [data-do=sell]')).toHaveCount(0);
      await expect(page.locator('#screen .reveal-actions [data-do=again]')).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}

test.describe('no', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Cancel keeps the slab and the result screen', async ({ page }) => {
    await toResult(page);
    await page.locator('#screen .reveal-actions [data-do=sell]').click();
    await page.locator('[data-c=no]').first().click();
    await expect(page.locator('#screen .reveal-actions [data-do=view]')).toBeVisible();
    expect(await page.evaluate(() => window.MosjesSave.me().slabs.length)).toBe(1);
  });
});
