// Bench v2, 20 Dec 2026 (Gandalf: "martin is 90k, but te hard gaan is 110k.. but it's sorted on value. something doesn't
// add up"). Value sorted by a worth without today's market (Heat, swing, Trending), while the slab's page and pop-up show
// what the shop pays now. Now every slab number (the sort, the pop-up's Worth, the Select bar) is that one live Sell price.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/vault-value-sort.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const slab = (id, cardId, finish, at) => ({ id, cardId, grade: 10, finish, at, cert: at, holo: true, topper: { no: 1 },
  scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
/* His screenshot: a Wavey Martin and a Fuzzy Te Hard Gaan 10, both No. 1. */
const SLABS = [slab('martin', 'martin-precision-driver', 'wavey', 1000), slab('thg', 'te-hard-gaan', 'dubbel', 2000)];

test('Value ↓ follows the Sell price the player sees, with today\'s Heat', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((slabs) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs: JSON.parse(JSON.stringify(slabs)), slabVault: { featured: 'martin', open: null } }); });
    localStorage.setItem('mosjes.bench.vault-sort', 'value');
  }, SLABS);
  await page.goto(URL + '#slabs');
  await page.locator('#screen .slab-grid').waitFor();
  // Today Te Hard Gaan is in demand and Martin is not (the market's Heat).
  await page.evaluate(() => {
    const W = window.MosjesMarketWorld || window.MosjesLocalWorld, s = W.load();
    s.heat['te-hard-gaan'] = 2; s.heat['martin-precision-driver'] = 0.8; W.save();
  });
  await page.goto(URL + '#dashboard');
  await page.goto(URL + '#slabs');
  await page.locator('#screen .slab-grid').waitFor();
  const sells = await page.evaluate(async () => ({ martin: (await MarketService.quote('martin')).sell, thg: (await MarketService.quote('thg')).sell }));
  expect(sells.thg).toBeGreaterThan(sells.martin);   // what "Sell for" says on each slab's page
  const order = await page.locator('#screen .slab-grid .slab-tile').evaluateAll((l) => l.map((e) => e.dataset.open));
  expect(order).toEqual(['thg', 'martin']);
  // The pop-up's Worth is the same number.
  expect(await page.evaluate(() => MosjesWorth.slabNow(MosjesSave.me().slabs.find((s) => s.id === 'thg')))).toBe(sells.thg);
  expect(errors).toEqual([]);
});
