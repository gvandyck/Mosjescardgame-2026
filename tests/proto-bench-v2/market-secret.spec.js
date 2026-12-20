// Gandalf, 7 Dec 2026: "selecting the wavey filter shows me options that are not actually wavey..so it doesnt even work"
// (the same for every Grade / Finish). Later that day: "waveys not secret, but super rare. make them the same sellable as
// other cards" (so they are no longer hidden from the Market). Local market (?local), the same rules as the shared one.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';

/* A player with a Wavey and a normal slab; the Market holds a Holo 10, a plain 9, a Wavey 10 and a friend's Wavey listing. */
async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld;
    S.reset(); W.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;   // this spec counts what is for sale: no traders' boosters
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 1, at: 1, inAt: 1 });
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000;
      p.slabs = [mk('mine-v', 'michelle-iron-tuk', 10, 'wavey'), mk('mine-n', 'kannetje-melk', 9, 'normal')];
      p.slabVault = { featured: 'mine-v', open: null, cert: 3 };
    });
    const st = W.load();
    st.bots = false;
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;   // the shelf holds only what this test puts there
    st.stock = [mk('s-holo', 'coert-tech-savant', 10, 'holo'), mk('s-plain', 'gandoe-destroyer', 9, 'normal'), mk('s-wavey', 'ming-natural', 10, 'wavey')];
    st.listings = [{ id: 'l-wavey', slab: mk('x', 'binti-sharp-tongue', 10, 'wavey'), seller: 'someone-else', sellerName: 'Coert', price: 100, at: W.now(), ends: W.now() + 864e5 }];
    W.save();
  });
  return errors;
}
async function market(page) {
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('#screen .mk-today')).toBeVisible();   // 20 Dec: the filters are in a sheet (pick)
}
// The Filters sheet (20 Dec): one option per group, then "Show N cards". '' = Any.
async function pick(page, f, v) {
  await page.locator('#screen [data-filters]').click();
  await page.locator('.mk-fsheet [data-opt="' + f + '|' + (v || 'any') + '"]').click();
  await page.locator('.mk-fsheet [data-fs=show]').click();
}
const tiles = (page) => page.locator('#screen .mk-tile');

test('picking a finish or a grade shows only cards with that for sale (grade: 9 and up, 9.5 and up, only 10)', async ({ page }) => {
  const errors = await seeded(page);
  await market(page);
  await pick(page, 'finish', 'holo');
  await expect(tiles(page)).toHaveCount(1);
  await expect(tiles(page)).toHaveAttribute('data-card', 'coert-tech-savant');
  await expect(tiles(page).locator('xpath=..').locator('.mk-tags')).toContainText('1 slab');
  await pick(page, 'finish', 'confetti');
  await expect(tiles(page)).toHaveCount(0);
  await expect(page.locator('#screen .mk-board')).toContainText('No cards match these filters');
  await pick(page, 'finish', '');
  await pick(page, 'grade', '9');   // 20 Dec: "9 and up"
  await expect(tiles(page)).toHaveCount(4);
  await pick(page, 'grade', '10');   // "Only 10": the plain 9 drops out
  await expect(tiles(page)).toHaveCount(3);
  await expect(page.locator('#screen .mk-tile[data-card=gandoe-destroyer]')).toHaveCount(0);
  await pick(page, 'grade', '');
  await expect(page.locator('#screen [data-more]')).toContainText('Show');   // Any + Any: every card again
  expect(errors).toEqual([]);
});

test('Wavey is in the Market like every version: filter option, shelf slab and listing', async ({ page }) => {
  const errors = await seeded(page);
  await market(page);
  await page.locator('#screen [data-filters]').click();
  expect(await page.locator('.mk-fsheet [data-opt^="finish|"]').allTextContents()).toEqual(['Any', 'Common', 'Holo', 'Confetti', 'Wavey', 'Fuzzy']);
  await page.keyboard.press('Escape');
  await pick(page, 'finish', 'wavey');
  await expect(tiles(page)).toHaveCount(2);   // Ming on the shelf and Coert's Binti listing
  const seen = await page.evaluate(async () => {
    const M = window.MarketService;
    return { stock: (await M.getStock()).stock.map((x) => x.id), ming: (await M.getCard('ming-natural')).stock.length,
      binti: (await M.getCard('binti-sharp-tongue')).listings.length };
  });
  expect(seen.stock.sort()).toEqual(['s-holo', 's-plain', 's-wavey']);
  expect(seen.ming).toBe(1);
  expect(seen.binti).toBe(1);
  expect(errors).toEqual([]);
});

test('your own Wavey slab sells, lists and shows to friends like any other', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => window.MosjesSlabs.open('mine-v'));
  await expect(page.locator('#screen .mslab.wv')).toHaveCount(1);
  await expect(page.locator('#screen [data-do=sell]')).toHaveCount(1);
  const r = await page.evaluate(async () => {
    const M = window.MarketService, showcase = window.MosjesShare.summary(window.MosjesSave.me()).showcase.map((s) => s.finish);
    const list = (await M.listForPlayers('mine-v', 500, 1)).error || '';
    const mine = window.MosjesSave.me().slabs.find((s) => s.id === 'mine-v');
    await M.cancelListing(mine.listing);
    const coins = window.MosjesSave.me().coins, sold = await M.quickSell('mine-v');
    return { showcase, list, error: sold.error || '', paid: window.MosjesSave.me().coins - coins, left: window.MosjesSave.me().slabs.map((s) => s.id),
      shelf: (await M.getStock()).stock.some((x) => x.finish === 'wavey' && x.cardId === 'michelle-iron-tuk') };
  });
  expect(r.showcase).toContain('wavey');
  expect(r.list).toBe('');
  expect(r.error).toBe('');
  expect(r.paid).toBeGreaterThan(0);
  expect(r.left).toEqual(['mine-n']);
  expect(r.shelf).toBe(true);
  expect(errors).toEqual([]);
});

test('a trader whose booster holds a Wavey puts it on the shelf when it is the best card', async ({ page }) => {
  const errors = await seeded(page);
  const out = await page.evaluate(() => {
    const St = window.MosjesStore, roll = St.roll, cfg = window.MosjesMarketConfig.npcs;
    St.roll = () => [{ id: 'ming-natural', finish: 'wavey' }, { id: 'coert-tech-savant', finish: 'holo' }];
    cfg.boosterEveryDays = 1;
    const night = Date.parse('2026-12-07') + 22.5 * 3600e3;   // each trader opens at its own hour: by now all have
    const got = window.MosjesNpcs.pulls({ packed: {} }, [], (id, g, f) => (f === 'wavey' ? 900 : 100), Math.random, night);
    St.roll = roll;
    return got.map((x) => [x.slab.finish, x.slab.grade]);
  });
  expect(out.length).toBeGreaterThan(0);
  out.forEach(([finish, grade]) => { expect(finish).toBe('wavey'); expect([9.5, 10]).toContain(grade); });   // a trader's 10 stays a 10 (7 Dec)
  expect(errors).toEqual([]);
});
