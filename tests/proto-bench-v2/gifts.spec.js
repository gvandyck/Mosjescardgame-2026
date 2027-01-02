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
  expect(r.first).toEqual(['coert-1000-6dec', 'coert-1000-6dec-2', 'coert-5000-6dec', 'coert-set-1337-7dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec']);
  expect(r.afterFirst).toBe(1337);   // 7 Dec: the 1337 comes last and wins
  expect(r.second).toBe(0);
  expect(r.afterSecond).toBe(1337);
  expect(r.stats).toMatchObject({ games: 3, wins: 1, losses: 2 });   // the rest of stats stays
  expect(typeof r.stats.gifts['coert-1000-6dec']).toBe('number');
  expect(typeof r.stats.gifts['coert-1000-6dec-2']).toBe('number');
  expect(r.lower).toBe(1337);
  expect(r.bobGot).toBe(4);        // the welcome bonus (6 Dec evening), the opening card, the extra spin and the free signature, not Coert's
  expect(r.bob).toBe(5500);
});

test('A Coert who already got the first present gets only the later ones (1000 + 5000)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const coert = { name: 'Coert', coins: 1500, stats: { gifts: { 'coert-1000-6dec': 1 } } };
    const got = window.MosjesGifts.apply(coert).map((g) => g.id);
    return { got, coins: coert.coins };
  });
  expect(r.got).toEqual(['coert-1000-6dec-2', 'coert-5000-6dec', 'coert-set-1337-7dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec']);
  expect(r.coins).toBe(1337);
});

test('6 Dec evening: Gandoe gets 10000 once; every other account but Coert a 5000 welcome bonus, once', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, got = (p) => G.apply(p).map((g) => g.id);
    const gandoe = { name: 'Gandoe', coins: 100, stats: {} }, alyssa = { name: 'Alyssa', coins: 0 }, coert = { name: 'Coert', coins: 0, stats: { gifts: { 'coert-1000-6dec': 1, 'coert-1000-6dec-2': 1, 'coert-5000-6dec': 1 } } };
    return { gandoe: got(gandoe), gandoeCoins: gandoe.coins, gandoeAgain: got(gandoe), alyssa: got(alyssa), alyssaCoins: alyssa.coins, alyssaAgain: got(alyssa), coert: got(coert), coertCoins: coert.coins };
  });
  expect(r.gandoe).toEqual(['gandoe-10000-6dec', 'gandoe-10000-7dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec']);
  expect(r.gandoeCoins).toBe(20100);
  expect(r.gandoeAgain).toEqual([]);
  expect(r.alyssa).toEqual(['welcome-5000-6dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec']);
  expect(r.alyssaCoins).toBe(5000);
  expect(r.alyssaAgain).toEqual([]);
  expect(r.coert).toEqual(['coert-set-1337-7dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec']);   // Coert: no welcome bonus
  expect(r.coertCoins).toBe(1337);
  // Only accounts that existed on 6 Dec (before 21:00 Amsterdam): a later account starts with the normal coins.
  const late = await page.evaluate(() => {
    const before = { name: 'Old friend', coins: 0, createdAt: Date.UTC(2026, 11, 5) }, after = { name: 'New friend', coins: 500, createdAt: Date.UTC(2026, 11, 6, 21) };
    return { before: window.MosjesGifts.apply(before).length, after: window.MosjesGifts.apply(after).length, coins: after.coins };
  });
  expect(late).toEqual({ before: 4, after: 3, coins: 500 });   // an account from 6 Dec 22:00 only gets the opening card, the extra spin and the free signature
  // 7 Dec: a new account named after a friend gets none of their presents either.
  expect(await page.evaluate(() => ['Coert 2', 'Gandoe!'].map((name) => window.MosjesGifts.apply({ name, coins: 500, createdAt: Date.UTC(2026, 11, 7) }).length))).toEqual([3, 3]);   // only the opening card, the extra spin and the free signature
});

test('7 Dec: a Gandoe who already got the first 10000 gets the second one once', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, gandoe = { name: 'Gandoe', coins: 300, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: { 'gandoe-10000-6dec': 1 } } };
    return { got: G.apply(gandoe).map((g) => g.id), again: G.apply(gandoe).length, coins: gandoe.coins };
  });
  expect(r).toEqual({ got: ['gandoe-10000-7dec', 'golive-wavey-8dec', 'spin-16dec', 'signature-26dec'], again: 0, coins: 10300 });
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
  expect(r).toMatchObject({ set: 1337, again: 0, after: 337, slabs: [{ id: 's1' }] });
  expect(r.collection.gym).toBeGreaterThanOrEqual(2);
});

test('8 Dec: one random Wavey 10 card at the opening, once, with the big message; not for accounts made after it', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.create('Opener'));
  await page.reload();
  const give = () => page.evaluate(() => {
    const Save = window.MosjesSave, G = window.MosjesGifts, C = window.MosjesCopies;
    let given = [];
    const p = Save.changeMe((me) => { me.createdAt = Date.UTC(2026, 11, 7); given = G.apply(me); });
    G.announce(given);
    const copies = Object.values(p.copies).flat(), card = given[0] && window.MOSJES_DECK.cards.find((c) => c.id === given[0].cardId);
    return { got: given.length, coins: p.coins, slabs: p.slabs.length, copies: copies.map((c) => [c.finish, C.gradeOf(c.scores)]),
      foilOnly: !!(card && card.foilOnly), count: card ? p.collection[card.id] : null };
  });
  expect(await give()).toEqual({ got: 3, coins: 500, slabs: 0, copies: [['wavey', 10]], foilOnly: false, count: 1 });
  const pop = page.locator('.gift-pop');
  await expect(pop.locator('h2')).toHaveText('A present for you');
  await pop.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(pop.locator('.mc.fin-wavey')).toHaveCount(1);
  await expect(pop.locator('.gift-words p')).toContainText('Wavey · 10/10');
  await pop.getByRole('button', { name: 'Thanks!' }).click();
  /* The next ones wait their turn: the spin, and the free signature last. */
  await pop.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(pop.locator('h2')).toHaveText('1 extra spin');
  await pop.getByRole('button', { name: 'Thanks!' }).click();
  await pop.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(pop.locator('h2')).toHaveText('1 free signature');
  await pop.getByRole('button', { name: /Later|Thanks!/ }).click();
  await expect(pop).toHaveCount(0);
  await page.reload();
  expect(await give()).toMatchObject({ got: 0, copies: [['wavey', 10]] });
  await expect(pop).toHaveCount(0);
  const late = await page.evaluate(() => window.MosjesGifts.apply({ name: 'Later', coins: 500, createdAt: Date.UTC(2026, 11, 8, 18, 31) }).map((g) => g.id));
  expect(late).toEqual(['spin-16dec', 'signature-26dec']);
});

test('8 Dec evening: Gandalf gets 5000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'gandalf-200000-9dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-100000-9dec': 1, 'gandalf-dj8020-raw-confetti10-9dec': 1, 'gandalf-1000000-9dec': 1, 'gandalf-10000-9dec': 1 };
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === 'gandalf-5000-8dec'));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-5000-8dec'], again: 0, coins: 8046, gift: 5000, others: [false, false] });
});

test('9 Dec: Gandalf gets 1000000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'gandalf-200000-9dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'gandalf-5000-8dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-100000-9dec': 1, 'gandalf-dj8020-raw-confetti10-9dec': 1, 'gandalf-10000-9dec': 1 };
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === 'gandalf-1000000-9dec'));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-1000000-9dec'], again: 0, coins: 1003046, gift: 1000000, others: [false, false] });
});

test('9 Dec: Gandalf gets 10000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'gandalf-200000-9dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'gandalf-5000-8dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-100000-9dec': 1, 'gandalf-dj8020-raw-confetti10-9dec': 1, 'gandalf-1000000-9dec': 1 };
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === 'gandalf-10000-9dec'));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-10000-9dec'], again: 0, coins: 13046, gift: 10000, others: [false, false] });
});

test('9 Dec: Gandalf gets one loose 10/10 Confetti DJ 80/20 card once (not a slab); nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, C = window.MosjesCopies, id = 'gandalf-dj8020-raw-confetti10-9dec';
    const done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'gandalf-200000-9dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'gandalf-5000-8dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-100000-9dec': 1, 'gandalf-1000000-9dec': 1, 'gandalf-10000-9dec': 1 };
    const me = { name: 'Gandalf', coins: 0, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const copies = (me.copies || {})['dj-8020'] || [];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, count: me.collection['dj-8020'], copies: copies.map((c) => [c.finish, C.gradeOf(c.scores)]), slabs: (me.slabs || []).length, others };
  });
  expect(r).toEqual({ got: ['gandalf-dj8020-raw-confetti10-9dec'], again: 0, count: 1, copies: [['confetti', 10]], slabs: 0, others: [false, false] });
});

test('20 Dec: the Wavey Flightsim Coert present was taken back: given once, then removed once; never given again', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, C = window.MosjesCopies, gift = 'gandalf-flightsim-coert-raw-wavey10-20dec', back = 'gandalf-flightsim-coert-takeback-20dec';
    const done = {};
    G.GIFTS.forEach((g) => { if (g.id !== back) done[g.id] = 1; });
    // An account that got the present: its copy goes, a Wavey 10 it already had stays.
    const had = { name: 'Gandalf', coins: 0, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: Object.assign({}, done, { [gift]: Date.now() - 1000 }) }, collection: {} };
    C.put(had, 'flightsim-coert', { finish: 'wavey', scores: C.scoresFor(10), got: Date.now() - 86400e3 });   // an older copy of his own
    C.put(had, 'flightsim-coert', { finish: 'wavey', scores: C.scoresFor(10), got: Date.now() - 900 });      // the present
    const got = G.apply(had).map((g) => g.id), again = G.apply(had).length;
    // An account that never got it: nothing given, nothing taken.
    const fresh = { name: 'Gandalf', coins: 0, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: Object.assign({}, done) } };
    delete fresh.stats.gifts[gift];
    return { gifts: G.GIFTS.some((g) => g.id === gift), got, again, left: C.list(had, 'flightsim-coert').length, count: had.collection['flightsim-coert'], fresh: G.apply(fresh).map((g) => g.id) };
  });
  expect(r).toEqual({ gifts: false, got: ['gandalf-flightsim-coert-takeback-20dec'], again: 0, left: 1, count: 1, fresh: [] });
});

test('9 Dec: Gandalf gets 100000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'gandalf-200000-9dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'gandalf-5000-8dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-1000000-9dec': 1, 'gandalf-10000-9dec': 1, 'gandalf-dj8020-raw-confetti10-9dec': 1 };
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === 'gandalf-100000-9dec'));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-100000-9dec'], again: 0, coins: 103046, gift: 100000, others: [false, false] });
});

test('9 Dec: Gandalf gets 200000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, done = { 'signature-26dec': 1, 'gandalf-300000-26dec': 1, 'gandalf-8000000-1jan': 1, 'gandalf-1000000-20dec': 1, 'gandalf-200000-18dec': 1, 'welcome-5000-6dec': 1, 'gandalf-1000000-14dec': 1, 'gandalf-50000-7dec': 1, 'gandalf-5000-8dec': 1, 'golive-wavey-8dec': 1, 'spin-16dec': 1, 'gandalf-1000000-9dec': 1, 'gandalf-10000-9dec': 1, 'gandalf-100000-9dec': 1, 'gandalf-dj8020-raw-confetti10-9dec': 1 };
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === 'gandalf-200000-9dec'));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-200000-9dec'], again: 0, coins: 203046, gift: 200000, others: [false, false] });
});

test('14 Dec: Gandalf gets 1000000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'gandalf-1000000-14dec';
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-1000000-14dec'], again: 0, coins: 1003046, gift: 1000000, others: [false, false] });
});

test('18 Dec: Gandalf gets 200000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'gandalf-200000-18dec';
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-200000-18dec'], again: 0, coins: 203046, gift: 200000, others: [false, false] });
});

test('20 Dec: Gandalf gets 1000000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'gandalf-1000000-20dec';
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-1000000-20dec'], again: 0, coins: 1003046, gift: 1000000, others: [false, false] });
});

test('26 Dec: Gandalf gets 300000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'gandalf-300000-26dec';
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-300000-26dec'], again: 0, coins: 303046, gift: 300000, others: [false, false] });
});

test('1 Jan: Gandalf gets 8000000 once, in the coin ledger as a gift; nobody else does', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'gandalf-8000000-1jan';
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Gandalf', coins: 3046, createdAt: Date.UTC(2026, 11, 2), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    const others = ['Gandoe', 'Coert'].map((name) => G.apply({ name, coins: 0 }).some((g) => g.id === id));
    return { got, again, coins: me.coins, gift: day.by.gift, others };
  });
  expect(r).toEqual({ got: ['gandalf-8000000-1jan'], again: 0, coins: 8003046, gift: 8000000, others: [false, false] });
});

test('2 Jan: Tuk gets 500000 once, in the coin ledger as a gift; nobody else does, and no new or similar name', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, id = 'tuk-500000-2jan', has = (p) => G.apply(p).some((g) => g.id === id);
    const done = Object.fromEntries(G.GIFTS.filter((g) => g.id !== id).map((g) => [g.id, 1]));
    const me = { name: 'Tuk', coins: 60, createdAt: Date.UTC(2027, 0, 1), stats: { gifts: done } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const day = Object.values(me.ledger.days)[0];
    return { got, again, coins: me.coins, gift: day.by.gift,
      others: ['Gandalf', 'Gandoe', 'Coert', 'Wastum', 'Tukker', 'Iron Tuk', 'Tuk 2'].map((name) => has({ name, coins: 0, createdAt: Date.UTC(2026, 11, 2) })),
      late: has({ name: 'Tuk', coins: 0, createdAt: Date.UTC(2027, 0, 3) }) };
  });
  expect(r).toEqual({ got: ['tuk-500000-2jan'], again: 0, coins: 500060, gift: 500000, others: Array(7).fill(false), late: false });
});

test('16 Dec: every account from before noon gets 1 extra spin, once; a newer account does not', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, at = (h) => ({ name: 'Friend', coins: 500, createdAt: Date.UTC(2026, 11, 16, h), daily: { packClaimed: '2026-12-16' } });
    const old = at(10), fresh = at(12), ids = (p) => G.apply(p).map((g) => g.id);
    return { old: ids(old), again: ids(old), daily: old.daily, coins: old.coins, fresh: ids(fresh), freshDaily: fresh.daily };
  });
  expect(r).toEqual({ old: ['spin-16dec', 'signature-26dec'], again: [], daily: { packClaimed: '2026-12-16', extraSpins: 1 }, coins: 500, fresh: ['signature-26dec'], freshDaily: { packClaimed: '2026-12-16' } });
});

test('26 Dec: every account gets 1 free signature, once; an account from after that day does not', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, make = (d) => ({ name: 'Friend', coins: 500, createdAt: d, stats: { games: 3 } });
    const old = make(Date.UTC(2026, 11, 26, 1)), late = make(Date.UTC(2026, 11, 27));
    return { got: G.apply(old).map((g) => g.id), again: G.apply(old).length, stats: old.stats, coins: old.coins, late: G.apply(late).length, lateSigns: late.stats.freeSigns };
  });
  expect(r).toMatchObject({ got: ['signature-26dec'], again: 0, stats: { games: 3, freeSigns: 1 }, coins: 500, late: 0 });
  expect(r.lateSigns).toBeUndefined();
});

/* The glass present (Gandalf, 26 Dec: "show it in a present pop-up in the glossy mode. redesign the gifts like this"). */
for (const [name, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['small phone', { width: 360, height: 640 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    test('the present opens with the lid flying off, everything fits, and Sign a slab takes you to Daggoe', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const shot = async (k) => { if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/gift-' + name.replace(' ', '-') + '-' + k + '.png' }); };
      await page.goto(URL);
      await page.evaluate(async () => {
        const S = window.MosjesSave, M = window.MarketService;
        S.reset(); S.create('Gandalf');
        window.MosjesCollection.giveStarter('gamekamer');
        await M.dev.reset();
        const h = window.MosjesRuil.hours(M.now());
        if (!h.open) await M.dev.jump(h.opensAt - M.now() + 3600e3);
        S.changeMe((p) => {
          p.coins = 0; p.stats = Object.assign({}, p.stats, { freeSigns: 1 });
          p.slabs.push({ id: 's1', cardId: 'gandoe-cloude-wizard', grade: 10, finish: 'wavey', holo: true, at: 1, cert: 3, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
        });
        window.Shell.showNow('dashboard');
        window.UI.animSetting('normal');
        window.MosjesGifts.announce([{ signs: 1 }, { coins: 100000 }]);
      });
      const pop = page.locator('.gift-pop'), panel = page.locator('.gift-panel');
      const fits = async () => {
        const b = await panel.boundingBox();
        expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(viewport.width); expect(b.y + b.height).toBeLessThanOrEqual(viewport.height);
        for (const x of await panel.locator('.btn, h2, p, .gift-art').all()) {
          const i = await x.boundingBox();
          expect(i.y).toBeGreaterThanOrEqual(b.y); expect(i.y + i.height).toBeLessThanOrEqual(b.y + b.height);
        }
      };
      await expect(pop.locator('h2')).toHaveText('A present for you');
      await expect.poll(() => pop.locator('.gift-box img').evaluateAll((l) => l.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
      expect(await panel.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain('blur');
      await page.waitForTimeout(300);
      await fits(); await shot('closed');
      await pop.getByRole('button', { name: 'Open your present' }).click();   // the box itself, as good as the button
      await expect(pop.locator('h2')).toHaveText('100.000 coins');            // the signature comes last
      await expect(pop.locator('.gift-box')).toHaveCount(0);
      await page.waitForTimeout(300);
      await fits(); await shot('coins');
      await pop.getByRole('button', { name: 'Thanks!' }).click();
      await pop.getByRole('button', { name: 'Open', exact: true }).click();
      const before = (await panel.boundingBox()).height;
      await page.waitForTimeout(700); await shot('opening');
      expect(Math.abs((await panel.boundingBox()).height - before)).toBeLessThan(2);   // the gift comes out of the box, never under it
      await expect(pop.locator('h2')).toHaveText('1 free signature');
      await expect(pop.locator('.mk')).toHaveAttribute('aria-label', 'Signed by Gandalf');
      await page.waitForTimeout(2300);
      await fits(); await shot('signature');
      await pop.getByRole('button', { name: 'Sign a slab' }).click();
      await expect(pop).toHaveCount(0);
      await expect(page.locator('[data-next]')).toHaveText('Sign for free');
      expect(errors).toEqual([]);
    });
  });
}

test('27 Dec: Wastum gets 100000 and 50000 once, also with an account from after 6 Dec; nobody else does, and no new Wastum', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const G = window.MosjesGifts, ids = ['wastum-100000-27dec', 'wastum-50000-27dec'], has = (p) => G.apply(p).some((g) => ids.includes(g.id));
    const me = { name: 'Wastum', coins: 60, createdAt: Date.UTC(2026, 11, 20), stats: { gifts: { 'signature-26dec': 1 } } };
    const got = G.apply(me).map((g) => g.id), again = G.apply(me).length;
    const half = { name: 'Wastum', coins: 0, createdAt: Date.UTC(2026, 11, 20), stats: { gifts: { 'signature-26dec': 1, 'wastum-100000-27dec': 1 } } }; G.apply(half);
    return { got, again, coins: me.coins, half: half.coins, others: ['Gandalf', 'Coert', 'Jeffrey', 'Chris'].map((name) => has({ name, coins: 0 })), late: has({ name: 'Wastum', coins: 0, createdAt: Date.UTC(2026, 11, 28) }) };
  });
  expect(r).toEqual({ got: ['wastum-100000-27dec', 'wastum-50000-27dec'], again: 0, coins: 150060, half: 50000, others: [false, false, false, false], late: false });
});
