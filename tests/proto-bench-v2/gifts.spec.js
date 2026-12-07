// Bench v2: one-time presents (js/app/gifts.js, Gandalf 6 Dec 2026: Coert gets 1000 coins, once; later "another 1k" → 2000 in total).
// Run: BENCH_PORT=5563 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs gifts
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('Coert gets his presents once (no welcome bonus); others do not get his', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts;
    const coert = { name: 'Coert', coins: 120, stats: { games: 3, wins: 1, losses: 2 } };
    const first = G.apply(coert).map((g) => g.id), afterFirst = coert.coins;
    const second = G.apply(coert).length, afterSecond = coert.coins;
    const lower = { name: ' coert ', coins: 0 }; G.apply(lower);
    const bob = { name: 'Bob', coins: 500, stats: {} }, bobGot = G.apply(bob).length;
    return { first, afterFirst, second, afterSecond, stats: coert.stats, lower: lower.coins, bobGot, bob: bob.coins };
  });
  expect(r.first).toEqual(['coert-1000-6dec', 'coert-1000-6dec-2', 'coert-5000-6dec', 'coert-set-1337-7dec']);
  expect(r.afterFirst).toBe(1337);   // 7 Dec: the 1337 comes last and wins
  expect(r.second).toBe(0);
  expect(r.afterSecond).toBe(1337);
  expect(r.stats).toMatchObject({ games: 3, wins: 1, losses: 2 });   // the rest of stats stays
  expect(typeof r.stats.gifts['coert-1000-6dec']).toBe('number');
  expect(typeof r.stats.gifts['coert-1000-6dec-2']).toBe('number');
  expect(r.lower).toBe(1337);
  expect(r.bobGot).toBe(1);        // only the welcome bonus (6 Dec evening), not Coert's
  expect(r.bob).toBe(5500);
});

test('A Coert who already got the first present gets only the later ones (1000 + 5000)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const coert = { name: 'Coert', coins: 1500, stats: { gifts: { 'coert-1000-6dec': 1 } } };
    const got = window.MosjesGifts.apply(coert).map((g) => g.id);
    return { got, coins: coert.coins };
  });
  expect(r.got).toEqual(['coert-1000-6dec-2', 'coert-5000-6dec', 'coert-set-1337-7dec']);
  expect(r.coins).toBe(1337);
});

test('6 Dec evening: Gandoe gets 10000 once; every other account but Coert a 5000 welcome bonus, once', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, got = (p) => G.apply(p).map((g) => g.id);
    const gandoe = { name: 'Gandoe', coins: 100, stats: {} }, alyssa = { name: 'Alyssa', coins: 0 }, coert = { name: 'Coert', coins: 0, stats: { gifts: { 'coert-1000-6dec': 1, 'coert-1000-6dec-2': 1, 'coert-5000-6dec': 1 } } };
    return { gandoe: got(gandoe), gandoeCoins: gandoe.coins, gandoeAgain: got(gandoe), alyssa: got(alyssa), alyssaCoins: alyssa.coins, alyssaAgain: got(alyssa), coert: got(coert), coertCoins: coert.coins };
  });
  expect(r.gandoe).toEqual(['gandoe-10000-6dec', 'gandoe-10000-7dec']);
  expect(r.gandoeCoins).toBe(20100);
  expect(r.gandoeAgain).toEqual([]);
  expect(r.alyssa).toEqual(['welcome-5000-6dec']);
  expect(r.alyssaCoins).toBe(5000);
  expect(r.alyssaAgain).toEqual([]);
  expect(r.coert).toEqual(['coert-set-1337-7dec']);   // Coert: no welcome bonus
  expect(r.coertCoins).toBe(1337);
  // Only accounts that existed on 6 Dec (before 21:00 Amsterdam): a later account starts with the normal coins.
  const late = await page.evaluate(() => {
    const before = { name: 'Old friend', coins: 0, createdAt: Date.UTC(2026, 11, 5) }, after = { name: 'New friend', coins: 500, createdAt: Date.UTC(2026, 11, 6, 21) };
    return { before: window.MosjesGifts.apply(before).length, after: window.MosjesGifts.apply(after).length, coins: after.coins };
  });
  expect(late).toEqual({ before: 1, after: 0, coins: 500 });
  // 7 Dec: a new account named after a friend gets none of their presents either.
  expect(await page.evaluate(() => ['Coert 2', 'Gandoe!'].map((name) => window.MosjesGifts.apply({ name, coins: 500, createdAt: Date.UTC(2026, 11, 7) }).length))).toEqual([0, 0]);
});

test('7 Dec: a Gandoe who already got the first 10000 gets the second one once', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, gandoe = { name: 'Gandoe', coins: 300, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: { 'gandoe-10000-6dec': 1 } } };
    return { got: G.apply(gandoe).map((g) => g.id), again: G.apply(gandoe).length, coins: gandoe.coins };
  });
  expect(r).toEqual({ got: ['gandoe-10000-7dec'], again: 0, coins: 10300 });
});

test('7 Dec: Coert with 60 coins goes to 1337 once; spending afterwards is never overwritten, cards and slabs stay', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'coert-1000-6dec': 1, 'coert-1000-6dec-2': 1, 'coert-5000-6dec': 1 };
    const coert = { name: 'Coert', coins: 60, createdAt: Date.UTC(2026, 11, 2), collection: { gym: 2 }, slabs: [{ id: 's1' }], stats: { gifts: done } };
    G.apply(coert);
    const set = coert.coins;
    coert.coins -= 1000;
    return { set, again: G.apply(coert).length, after: coert.coins, collection: coert.collection, slabs: coert.slabs };
  });
  expect(r).toEqual({ set: 1337, again: 0, after: 337, collection: { gym: 2 }, slabs: [{ id: 's1' }] });
});
