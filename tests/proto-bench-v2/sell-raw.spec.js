// Bench v2: sell a raw copy to the shop from the Collection (Gandalf, 6 Dec 2026). Common 25 / Uncommon 50 / Rare 125 (a card you got in the last 24 hours: 5 / 10 / 25),
// Holo ×3, Confetti ×10; any copy may be sold, even one in your deck or the last one. Phone and desktop.
// Run: BENCH_PORT=5522 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-raw
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const me = (page) => page.evaluate(() => window.MosjesSave.me());

/* A player with the Sterke Jongens starter (Michelle, Iron Tuk is a Rare in it) plus one Holo copy of her. */
async function setup(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Seller');
    window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => { p.coins = 100; window.MosjesCopies.add(p, 'michelle-iron-tuk', 'holo'); Object.values(p.copies).forEach((l) => l.forEach((c) => { c.got = Date.now() - 2 * 864e5; })); });   // copies had for 2 days: full price (a new card sells for less)
  });
  await page.goto(URL + '#collection');
  await page.reload();
  return errors;
}
async function openCard(page, id) {
  await page.locator('#screen [data-card=' + id + ']').first().click();
  await expect(page.locator('.coll-view .coll-cond [data-sell]')).toBeVisible();
}

test('prices: rarity × finish', async ({ page }) => {
  await page.goto(URL);
  const p = await page.evaluate(() => { const S = window.MosjesSellRaw; return [S.price('gym', 'normal'), S.price('michelle-iron-tuk', 'normal'), S.price('michelle-iron-tuk', 'holo'), S.price('michelle-iron-tuk', 'confetti'), S.price(window.MOSJES_DECK.cards.find((c) => window.MOSJES_PACKS.rarity[c.id] === 'common').id, 'normal')]; });
  expect(p).toEqual([50, 125, 375, 1250, 25]);
  // A copy you got in the last 24 hours sells for the low price (no buy-packs-to-sell loop); one from 2 days ago for the full one.
  const fresh = await page.evaluate(() => { const S = window.MosjesSellRaw, now = Date.now(); return [S.price('gym', { finish: 'normal', got: now }), S.price('michelle-iron-tuk', { finish: 'holo', got: now - 3600e3 }), S.price('gym', { finish: 'normal', got: now - 2 * 864e5 }), S.isFresh({ finish: 'normal' })]; });
  expect(fresh).toEqual([10, 75, 50, false]);
});

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });
    test('sell the Holo copy (not in the deck), then the deck copy too: coins go up, the copies go away', async ({ page }) => {
      const errors = await setup(page);
      await openCard(page, 'michelle-iron-tuk');
      await page.locator('.coll-view [data-copy="1"]').click();   // the Holo copy, added last
      await expect(page.locator('.coll-view [data-sell]')).toHaveText('Sell this copy · 375 coins');
      if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/sell-raw-' + vp.size.width + '.png' }); }
      await page.locator('.coll-view [data-sell]').click();
      await expect(page.locator('.mk-confirm')).toContainText('375 coins');
      await page.locator('.mk-confirm [data-c=no]').click();   // Cancel: nothing happens
      expect((await me(page)).coins).toBe(100);
      await page.locator('.coll-view [data-sell]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(475);
      let p = await me(page);
      expect(p.collection['michelle-iron-tuk']).toBe(1);
      expect(p.copies['michelle-iron-tuk'].map((c) => c.finish)).toEqual(['normal']);
      await expect(page.locator('.coll-view')).toContainText('You own 1 copy');

      /* The last copy, in the deck: the shop still buys it and the deck loses it. */
      const uid = p.copies['michelle-iron-tuk'][0].uid;
      await page.locator('.coll-view [data-sell]').click();
      await expect(page.locator('.mk-confirm')).toContainText('your deck misses it');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(600);
      p = await me(page);
      expect(p.collection['michelle-iron-tuk'] || 0).toBe(0);
      expect(JSON.stringify(p.deck || [])).not.toContain(uid);
      await expect(page.locator('.coll-view')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
