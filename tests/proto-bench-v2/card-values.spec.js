// Bench v2: a base price and a drop rate per card, from how strong it is (Gandalf, 6 Dec 2026).
// Data: js/market/card-values.js (node prototypes/bench-v2/tools/make-card-values.cjs).
// Run: BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-values
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function store(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#store');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  return errors;
}

test('Data: every card has a weight and its own price; inside a rarity a stronger card is pulled less and worth more', async ({ page }) => {
  await store(page);
  const r = await page.evaluate(() => {
    const V = window.MosjesCardValues, P = window.MOSJES_PACKS, M = window.MosjesMarketPrices, St = window.MosjesStore;
    const cards = window.MOSJES_DECK.cards, bad = [], odd = [];
    cards.forEach((c) => {
      const v = V[c.id];
      if (!v || !(v.weight > 0) || !(v.p6 > 0) || !(v.p10 > v.p6)) bad.push(c.id);
      else if (M.base(c.id).p6 !== v.p6 || M.base(c.id).p10 !== v.p10) bad.push(c.id + ' not used by the market');
    });
    cards.forEach((a) => cards.forEach((b) => {
      if (a.altOf || b.altOf) return;   // Alt Arts have their own price and odds (alt-art.test.ts)
      if (P.rarity[a.id] !== P.rarity[b.id] || V[a.id].strength <= V[b.id].strength) return;
      if (V[a.id].weight > V[b.id].weight || V[a.id].p6 < V[b.id].p6) odd.push(a.id + ' vs ' + b.id);
    }));
    return {
      bad, odd,
      energy: M.base('energy-physical').p6, cless: M.base('cless-grinder').p6, chris: M.base('chris-beatmaker').p6,
      chanceE: St.chance('obby-crew', 'energy-physical'), chanceK: St.chance('obby-crew', 'kan-het'),
      chanceCless: St.chance('frosty', 'cless-grinder'), chanceChris: St.chance('frosty', 'chris-beatmaker')   // both are Frosty cards (9 Dec)
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.odd).toEqual([]);
  expect(r.cless).toBeGreaterThan(r.chris);              // the strongest Rare is worth more than the weakest
  expect(r.cless).toBeGreaterThan(r.energy * 10);        // and far more than an Energy
  expect(r.chanceCless).toBeLessThan(r.chanceChris);     // and is pulled less often
  expect(r.chanceE).toBeGreaterThan(r.chanceK * 2);      // an Energy comes out far more often than Kan het?!
});

test('Roll: the pull rate follows the weights', async ({ page }) => {
  await store(page);
  const n = await page.evaluate(() => {
    const out = {};
    for (let i = 0; i < 6000; i++) window.MosjesStore.roll('obby-crew').forEach((c) => { out[c.id] = (out[c.id] || 0) + 1; });
    return out;
  });
  // Energy weight 215 vs Kan het?! 81 among the commons: about 2.7× as often (6000 packs: ~2100 vs ~800).
  expect(n['energy-physical']).toBeGreaterThan(n['kan-het'] * 2);
});

test('A hand-set price in config.priceOverride wins over the generated one', async ({ page }) => {
  await store(page);
  const p = await page.evaluate(() => {
    // card-values.js only fills cards that have no entry yet: a card set by hand keeps its numbers.
    const C = window.MosjesMarketConfig, keep = C.priceOverride['gym'];
    C.priceOverride['gym'] = { p6: 77, p10: 777 };
    const s = document.createElement('script');
    return new Promise((ok) => {
      s.src = 'js/market/card-values.js?again'; s.onload = () => { const b = window.MosjesMarketPrices.base('gym'); C.priceOverride['gym'] = keep; ok(b); };
      document.head.appendChild(s);
    });
  });
  expect(p).toEqual({ p6: 77, p10: 777 });
});

test('Store: the card list is hidden for now, and no chances show (Gandalf, 9 Dec)', async ({ page }) => {
  const errors = await store(page);
  await expect(page.locator('#screen .inside')).toHaveCount(0);
  await expect(page.locator('#screen')).not.toContainText('%');
  expect(errors).toEqual([]);
});
