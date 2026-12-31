// Bench v2, 26 Dec 2026: Anna's No. 1 breaks in the Slab Studio, and Bob's No. 2 is worth more at once, still No. 2.
// Two browsers on the Firebase emulator, through the real game code and the real firestore.rules (js/market/low-no-fire.js).
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go, DOCS, OWNER } from './emu.js';

const CARD = 'ff-haaltje-nemen', open = [];
test.beforeEach(({ request }) => wipe(request));
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

/* A Wavey 10 in this player's vault, numbered by the shared list. */
async function own(page, id) {
  const no = await page.evaluate(async ([id, cardId]) => {
    const s = { id, cardId, grade: 10, finish: 'wavey', holo: true, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } };
    const r = await MarketService.claimTopper(s);
    s.topper = { no: r.no, of: r.no };
    let total = 0;
    for (let i = 1; i < 8; i++) total += MosjesLevelRules.need(i);
    MosjesSave.changeMe((p) => { p.slabs.push(s); p.coins = 50000; MosjesLevel.settle(p); Object.assign(p.xp, { total, rewarded: 8, seen: 8 }); });
    return r.no;
  }, [id, CARD]);
  await saved(page);
  return no;
}
const factor = (page, id) => page.evaluate((x) => MosjesLowNo.factor(MosjesSave.me().slabs.find((s) => s.id === x)), id);
const crack = (page, id, c) => page.evaluate(([x, c]) => { MosjesStudio.rng = () => 0; return MosjesStudio.buy(x, { case: c }); }, [id, c]);

test('No. 1 breaks: the friend\'s No. 2 stays No. 2 and takes its price, on screen and in coins', async ({ browser, request }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna'), bob = await join(browser, open, 'bob@test.nl', 'Bob');
  expect([await own(anna, 'a1'), await own(bob, 'b2')]).toEqual([1, 2]);
  await go(anna, 'market'); await go(bob, 'market');
  expect([await factor(anna, 'a1'), await factor(bob, 'b2')]).toEqual([1.5, 1.25]);

  expect((await crack(anna, 'a1', 'red')).damaged).toMatchObject({ to: 9.5, no: 1 });
  await expect.poll(() => factor(bob, 'b2')).toBe(1.5);
  const doc = await (await request.get(DOCS + '/market/broken', { headers: OWNER })).json();
  expect(Object.keys(doc.fields.nos.mapValue.fields)).toEqual([CARD + '_vissa']);

  const sold = await bob.evaluate(async () => {
    const s = MosjesSave.me().slabs.find((x) => x.id === 'b2'), shown = MarketService.sellNow(s), no = s.topper.no;
    return { shown, no, coins: (await MarketService.quickSell('b2')).coins };
  });
  expect(sold.no).toBe(2);
  expect(Math.abs(sold.coins - sold.shown)).toBeLessThanOrEqual(sold.shown * 0.01);
  expect([...anna.errors, ...bob.errors]).toEqual([]);
});

test('broken while offline: the list gets it when the game is back', async ({ browser }) => {
  test.setTimeout(90000);
  const anna = await join(browser, open, 'anna@test.nl', 'Anna');
  await own(anna, 'a1'); await own(anna, 'a2');
  await anna.context().setOffline(true);
  await crack(anna, 'a1', 'red');
  expect(await factor(anna, 'a2')).toBe(1.25);
  await anna.context().setOffline(false);
  await go(anna, 'market');
  await expect.poll(() => factor(anna, 'a2'), { timeout: 40000 }).toBe(1.5);
});

test('a Daily Deal 10 that will be No. 1 costs exactly what its tile says', async ({ browser }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna');
  await go(anna, 'market');
  await expect.poll(() => anna.evaluate(() => MarketService.getWeeklyDeals().then((w) => w.deals.length)), { timeout: 15000 }).toBeGreaterThan(0);
  const id = await anna.evaluate(() => MosjesFire.deals[0].id);
  await fetch(DOCS + '/weeklyDeals/' + id + '?updateMask.fieldPaths=grade&updateMask.fieldPaths=finish', { method: 'PATCH', headers: OWNER,
    body: JSON.stringify({ fields: { grade: { integerValue: '10' }, finish: { stringValue: 'holo' } } }) });
  await expect.poll(() => anna.evaluate((x) => MosjesFire.deals.find((d) => d.id === x).grade, id)).toBe(10);
  await anna.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 1000000; }));
  await saved(anna);
  const r = await anna.evaluate(async (x) => {
    const shown = (await MarketService.getWeeklyDeals()).deals.find((d) => d.id === x).price, got = await MarketService.buyDeal(x);
    return { shown, paid: got.price, error: got.error, no: got.slab && got.slab.topper.no, sells: got.slab && MarketService.sellNow(got.slab) };
  }, id);
  expect(r.error).toBeUndefined();
  expect(r.no).toBe(1);
  expect(Math.abs(r.paid - r.shown)).toBeLessThanOrEqual(2);
  expect(r.sells).toBeLessThanOrEqual(r.paid);
});

test('a Trade offer for a No. 1 pays for the No., also when two screens ask at once, and gives what it showed', async ({ browser }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna');
  await anna.evaluate(async (cardId) => {
    const s = { id: 't1', cardId, grade: 10, finish: 'holo', holo: true, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } };
    const r = await MarketService.claimTopper(s);
    s.topper = { no: r.no, of: r.no };
    MosjesSave.changeMe((p) => { p.slabs = [s]; });
  }, CARD);
  await saved(anna);
  await go(anna, 'market');
  const r = await anna.evaluate(async () => {
    const [a, b] = await Promise.all([MarketService.getTradeOffers(), MarketService.getTradeOffers()]);
    const o = a.offers[0], worth = MarketService.sellNow(MosjesSave.me().slabs[0]), coins = MosjesSave.me().coins;
    const got = o && await MarketService.acceptTrade(o.id);
    return { same: JSON.stringify(a.offers.map((x) => x.id)) === JSON.stringify(b.offers.map((x) => x.id)), o, worth, got, plus: MosjesSave.me().coins - coins, sells: got && got.slab && MarketService.sellNow(got.slab) };
  });
  expect(r.same).toBe(true);
  expect(r.got.error).toBeUndefined();
  expect(r.o.askNow).toBe(r.worth);
  expect(r.o.getNow + r.o.coins).toBeGreaterThanOrEqual(r.worth);
  expect((r.got.slab.topper || {}).no).toBe((r.o.get.topper || {}).no);
  expect(r.plus).toBe(r.o.coins);
  expect(Math.abs(r.sells - r.o.getNow)).toBeLessThanOrEqual(r.o.getNow * 0.05);
  expect(anna.errors).toEqual([]);
});

test('The only Wavey Protector 10, No. 1: millions, and the shared Market sells and buys it back (26 Dec)', async ({ browser }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna'), bob = await join(browser, open, 'bob@test.nl', 'Bob');
  await anna.evaluate(async () => {
    const s = { id: 'p1', cardId: 'protector', grade: 10, finish: 'wavey', holo: true, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } };
    const r = await MarketService.claimTopper(s);
    s.topper = { no: r.no, of: r.no };
    MosjesSave.changeMe((p) => { p.slabs.push(s); });
  });
  await bob.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 50000000; }));
  await saved(anna); await saved(bob);
  await go(anna, 'market'); await go(bob, 'market');
  await expect.poll(() => anna.evaluate(() => MosjesSupply.of('protector', 'wavey')), { timeout: 15000 }).toBe(1);
  const sold = await anna.evaluate(() => MarketService.quickSell('p1'));
  expect(sold.error).toBeUndefined();
  expect(sold.coins).toBeGreaterThan(1700000);   // 1,000,000 × 1.5 (the only one) × 1.5 (No. 1), × the day's swing
  await expect.poll(() => bob.evaluate(() => MarketService.getStock().then((r) => r.stock.length))).toBe(1);
  const got = await bob.evaluate(async () => {
    const x = (await MarketService.getStock()).stock[0], r = await MarketService.buy(x.id);
    return { shown: x.price, paid: r.price, error: r.error };
  });
  expect(got.error).toBeUndefined();
  expect(got.paid).toBeGreaterThan(sold.coins);
  expect(got.paid).toBeLessThanOrEqual(got.shown + 1);
  expect([...anna.errors, ...bob.errors]).toEqual([]);
});
