// Bench v2: sell a raw copy to the shop from the Collection (Gandalf, 6 Dec 2026). The price is 2.5% of the card's market price
// at the copy's grade, Holo ×3, Confetti ×10 (config.rawSell); any copy may be sold, even one in your deck or the last one.
// A 100-coin pack's five cards must sell for about half of it (10 cards ≈ 1 pack). Phone and desktop.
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
    window.MosjesSave.changeMe((p) => { p.coins = 100; window.MosjesCopies.add(p, 'michelle-iron-tuk', 'holo'); Object.values(p.copies).forEach((l) => l.forEach((c) => { c.got = Date.now() - 2 * 864e5; c.scores = { centering: 9, corners: 9, surface: 9, print: 9, v: 2 }; })); });   // every copy a plain grade 9, so the prices below are fixed
  });
  await page.goto(URL + '#collection');
  await page.reload();
  return errors;
}
async function openCard(page, id) {
  await page.locator('#screen [data-card=' + id + ']').first().click();
  await expect(page.locator('.coll-view .coll-cond [data-sell]')).toBeVisible();
}

const S = (n) => ({ centering: n, corners: n, surface: n, print: n, v: 2 });
test('prices: the card base price at the copy grade × finish (a better condition pays more, a stronger card pays more)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate((S) => {
    const R = window.MosjesSellRaw, M = window.MosjesMarketPrices, id = 'michelle-iron-tuk', e = 'energy-physical';
    const at = (cid, g, f) => R.price(cid, { finish: f || 'normal', scores: S[g] });
    return { g7: at(id, 7), g8: at(id, 8), g10: at(id, 10), holo: at(id, 8, 'holo'), conf: at(id, 8, 'confetti'), energy10: at(e, 10), energy7: at(e, 7),
      formula: Math.round(0.025 * M.gradePrice(id, 8)), bare: R.price(id, 'normal'), fresh: R.isFresh({ finish: 'normal' }) };
  }, { 7: S(7), 8: S(8), 10: S(10) });
  expect(r.g10).toBeGreaterThan(r.g8); expect(r.g8).toBeGreaterThan(r.g7);
  expect(r.g8).toBe(r.formula);
  expect(r.holo).toBe(r.g8 * 3); expect(r.conf).toBe(r.g8 * 10);
  expect(r.bare).toBe(r.g8);                       // just a finish = a typical copy (grade 8)
  expect(r.energy10).toBeGreaterThan(r.energy7); expect(r.energy7).toBeGreaterThanOrEqual(1);
  expect(r.g8).toBeGreaterThan(r.energy10);        // a strong Rare at 8 beats the weakest common at 10
  expect(r.fresh).toBe(false);
});

// Gandalf, 6 Dec: "selling 2 uncommon = a new pack, it's OP". A pack of 5 cards sells for about half its price, never more.
test('the loop is closed: selling everything from a 100-coin pack pays about half (not 243)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, C = window.MosjesCopies, R = window.MosjesSellRaw, N = 4000, out = {};
    for (const pack of ['obby-crew', 'free-weekly']) {
      let sum = 0;
      for (let i = 0; i < N; i++) St.roll(pack).forEach((c) => { sum += R.price(c.id, { finish: c.finish, scores: C.rollScores(Math.random) }); });
      out[pack] = sum / N;
    }
    return out;
  });
  expect(r['obby-crew']).toBeGreaterThan(35); expect(r['obby-crew']).toBeLessThan(80);   // 100 coins in, about 57 out
  expect(r['free-weekly']).toBeLessThan(45);
});

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });
    test('sell the Holo copy (not in the deck), then the deck copy too: coins go up, the copies go away', async ({ page }) => {
      const errors = await setup(page);
      await openCard(page, 'michelle-iron-tuk');
      const holo = await page.evaluate(() => window.MosjesSellRaw.price('michelle-iron-tuk', { finish: 'holo', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } }));
      const plain = holo / 3;
      await page.locator('.coll-view [data-copy="1"]').click();   // the Holo copy, added last
      await expect(page.locator('.coll-view [data-sell]')).toHaveText('Sell this copy · ' + holo + ' coins');
      if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/sell-raw-' + vp.size.width + '.png' }); }
      await page.locator('.coll-view [data-sell]').click();
      await expect(page.locator('.mk-confirm')).toContainText(holo + ' coins');
      await page.locator('.mk-confirm [data-c=no]').click();   // Cancel: nothing happens
      expect((await me(page)).coins).toBe(100);
      await page.locator('.coll-view [data-sell]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(100 + holo);
      let p = await me(page);
      expect(p.collection['michelle-iron-tuk']).toBe(1);
      expect(p.copies['michelle-iron-tuk'].map((c) => c.finish)).toEqual(['normal']);
      await expect(page.locator('.coll-view')).toContainText('You own 1 copy');

      /* The last copy, in the deck: the shop still buys it and the deck loses it. */
      const uid = p.copies['michelle-iron-tuk'][0].uid;
      await page.locator('.coll-view [data-sell]').click();
      await expect(page.locator('.mk-confirm')).toContainText('your deck misses it');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(100 + holo + plain);
      p = await me(page);
      expect(p.collection['michelle-iron-tuk'] || 0).toBe(0);
      expect(JSON.stringify(p.deck || [])).not.toContain(uid);
      await expect(page.locator('.coll-view')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
