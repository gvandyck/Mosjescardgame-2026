// Bench v2: sell a raw copy to the shop from the Collection (Gandalf, 6 Dec 2026). Every copy of a card in one finish pays
// the same, 8% of its average value over the pulled grades (Gandalf, 7 Dec: the price must not give the grade away); any
// copy may be sold, even one in your deck or the last one. No "Slab it first" hint. Phone and desktop.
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
test('prices: one price per card and finish, whatever the grade (a stronger card and a shinier finish pay more)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate((S) => {
    const R = window.MosjesSellRaw, M = window.MosjesMarketPrices, id = 'michelle-iron-tuk', e = 'energy-physical';
    const at = (cid, g, f) => R.price(cid, { finish: f || 'normal', scores: S[g] });
    const odds = window.MosjesCopies.ODDS, total = odds.reduce((a, o) => a + o[1], 0);
    return { g7: at(id, 7), g8: at(id, 8), g10: at(id, 10), holo: at(id, 8, 'holo'), conf: at(id, 8, 'confetti'), energy: at(e, 10),
      average: Math.round(0.08 * odds.reduce((a, [g, w]) => a + M.value(id, g, 'normal') * w, 0) / total),
      low: Math.round(0.08 * M.value(id, 7, 'normal')), high: Math.round(0.08 * M.value(id, 10, 'normal')), bare: R.price(id, 'normal'), fresh: R.isFresh({ finish: 'normal' }) };
  }, { 7: S(7), 8: S(8), 10: S(10) });
  expect([r.g7, r.g8, r.g10, r.bare]).toEqual([r.average, r.average, r.average, r.average]);   // the grade never shows in the price
  expect(r.average).toBeGreaterThan(r.low); expect(r.average).toBeLessThan(r.high);
  expect(r.holo).toBeGreaterThan(r.g8); expect(r.conf).toBeGreaterThan(r.holo);
  expect(r.g8).toBeGreaterThan(r.energy); expect(r.energy).toBeGreaterThanOrEqual(1);
  expect(r.fresh).toBe(false);
});

// Gandalf, 7 Dec: with the one-price market, coins pile up on purpose. An ordinary pack sold loose is still small change;
// the average is higher because a rare foil is worth a lot.
test('an ordinary 100-coin pack sold loose is small change; a lucky foil lifts the average', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, C = window.MosjesCopies, R = window.MosjesSellRaw, N = 4000, sums = [];
    for (let i = 0; i < N; i++) sums.push(St.roll('obby-crew').reduce((a, c) => a + R.price(c.id, { finish: c.finish, scores: C.rollScores(Math.random, c.finish) }), 0));
    sums.sort((a, b) => a - b);
    const out = { middle: sums[N / 2], average: sums.reduce((a, b) => a + b, 0) / N };
    return out;
  });
  console.log('loose pack: middle ' + Math.round(r.middle) + ', average ' + Math.round(r.average));
  expect(r.middle).toBeGreaterThan(50); expect(r.middle).toBeLessThan(200);
  expect(r.average).toBeGreaterThan(100); expect(r.average).toBeLessThan(260);
});

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });
    test('sell the Holo copy (not in the deck), then the deck copy too: coins go up, the copies go away', async ({ page }) => {
      const errors = await setup(page);
      await openCard(page, 'michelle-iron-tuk');
      const holo = await page.evaluate(() => window.MosjesSellRaw.price('michelle-iron-tuk', { finish: 'holo', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } }));
      const plain = await page.evaluate(() => window.MosjesSellRaw.price('michelle-iron-tuk', { finish: 'normal', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } }));
      await page.locator('.coll-view [data-copy="1"]').click();   // the Holo copy, added last
      await expect(page.locator('.coll-view [data-sell]')).toHaveText('Sell for ' + holo);
      await expect(page.locator('.coll-view [data-slab-hint]')).toHaveCount(0);   // a 9 gets no hint any more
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
