// Bench v2: one-time presents (js/app/gifts.js, Gandalf 6 Dec 2026: Coert gets 1000 coins, once).
// Run: BENCH_PORT=5563 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs gifts
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('Coert gets 1000 coins once; nobody else gets them', async ({ page }) => {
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
  expect(r.first).toEqual(['coert-1000-6dec']);
  expect(r.afterFirst).toBe(1120);
  expect(r.second).toBe(0);
  expect(r.afterSecond).toBe(1120);
  expect(r.stats).toMatchObject({ games: 3, wins: 1, losses: 2 });   // the rest of stats stays
  expect(typeof r.stats.gifts['coert-1000-6dec']).toBe('number');
  expect(r.lower).toBe(1000);
  expect(r.bobGot).toBe(0);
  expect(r.bob).toBe(500);
});
