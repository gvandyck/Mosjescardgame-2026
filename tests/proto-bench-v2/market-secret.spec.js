// Gandalf, 7 Dec 2026: "selecting the vissa filter shows me options that are not actually vissa..so it doesnt even work"
// (the same for every Grade / Finish) and "keep any mention of vissa out of the UI/market for now. Vissa will only be
// availble for the one puuling it from packs". Local market (?local), the same rules as the shared one.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';

/* A player with a Vissa and a normal slab; the Market holds a Holo 10, a plain 9, a Vissa 10 and a friend's Vissa listing. */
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
      p.slabs = [mk('mine-v', 'michelle-iron-tuk', 10, 'vissa'), mk('mine-n', 'kannetje-melk', 9, 'normal')];
      p.slabVault = { featured: 'mine-v', open: null, cert: 3 };
    });
    const st = W.load();
    st.bots = false;
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;   // the shelf holds only what this test puts there
    st.stock = [mk('s-holo', 'coert-tech-savant', 10, 'holo'), mk('s-plain', 'gandoe-destroyer', 9, 'normal'), mk('s-vissa', 'ming-natural', 10, 'vissa')];
    st.listings = [{ id: 'l-vissa', slab: mk('x', 'binti-sharp-tongue', 10, 'vissa'), seller: 'someone-else', sellerName: 'Coert', price: 100, at: W.now(), ends: W.now() + 864e5 }];
    W.save();
  });
  return errors;
}
async function market(page) {
  await page.evaluate(() => { location.hash = 'market'; });
  await page.locator('#screen .mk-fold summary').click();
}
const pick = (page, f, v) => page.locator('#screen select[data-f=' + f + ']').selectOption(v);
const tiles = (page) => page.locator('#screen .mk-tile');

test('picking a finish or a grade shows only cards with exactly that for sale', async ({ page }) => {
  const errors = await seeded(page);
  await market(page);
  await pick(page, 'finish', 'holo');
  await expect(tiles(page)).toHaveCount(1);
  await expect(tiles(page)).toHaveAttribute('data-card', 'coert-tech-savant');
  await expect(tiles(page)).toContainText('1 for sale');
  await pick(page, 'finish', 'confetti');
  await expect(tiles(page)).toHaveCount(0);
  await expect(page.locator('#screen .mk-board')).toContainText('Nothing like that is for sale');
  await pick(page, 'finish', '');
  await pick(page, 'grade', '9');
  await expect(tiles(page)).toHaveCount(1);
  await expect(tiles(page)).toHaveAttribute('data-card', 'gandoe-destroyer');
  await pick(page, 'grade', '');
  await expect(page.locator('#screen [data-all]')).toContainText('Show all');   // Any + Any: every card again
  expect(errors).toEqual([]);
});

test('Vissa is nowhere in the Market: no filter option, no stock, no listing, no price line', async ({ page }) => {
  const errors = await seeded(page);
  await market(page);
  expect(await page.locator('#screen select[data-f=finish] option').allTextContents()).toEqual(['Any', 'Common', 'Holo', 'Confetti']);
  await page.locator('#screen [data-f=forSale]').check();
  await expect(tiles(page)).toHaveCount(2);   // the Holo and the plain one
  await expect(page.locator('#screen')).not.toContainText(/vissa/i);
  const seen = await page.evaluate(async () => {
    const M = window.MarketService;
    return { stock: (await M.getStock()).stock.map((x) => x.id), ming: (await M.getCard('ming-natural')).stock.length,
      binti: (await M.getCard('binti-sharp-tongue')).listings.length };
  });
  expect(seen.stock.sort()).toEqual(['s-holo', 's-plain']);
  expect(seen.ming).toBe(0);
  expect(seen.binti).toBe(0);
  expect(errors).toEqual([]);
});

test('your own Vissa slab cannot reach the Market or a friend', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => window.MosjesSlabs.open('mine-v'));
  await expect(page.locator('#screen .mslab.vs')).toHaveCount(1);   // yours still looks like a Vissa
  await expect(page.locator('#screen [data-do=sell]')).toHaveCount(0);
  const r = await page.evaluate(async () => {
    const M = window.MarketService;
    return { quick: !!(await M.quickSell('mine-v')).error, list: !!(await M.listForPlayers('mine-v', 500, 1)).error,
      asks: (await M.getTradeOffers()).offers.map((o) => o.ask), showcase: window.MosjesShare.summary(window.MosjesSave.me()).showcase.map((s) => s.finish) };
  });
  expect(r.quick).toBe(true);
  expect(r.list).toBe(true);
  expect(r.asks).not.toContain('mine-v');
  expect(r.showcase).toEqual(['normal']);
  await page.evaluate(() => window.MosjesSlabs.open('mine-n'));
  await expect(page.locator('#screen [data-do=sell]')).toHaveCount(1);   // other slabs sell as before
  expect(errors).toEqual([]);
});

test('a trader whose booster holds a Vissa never puts it on the shelf', async ({ page }) => {
  const errors = await seeded(page);
  const out = await page.evaluate(() => {
    const St = window.MosjesStore, roll = St.roll, cfg = window.MosjesMarketConfig.npcs;
    St.roll = () => [{ id: 'ming-natural', finish: 'vissa' }, { id: 'coert-tech-savant', finish: 'holo' }];
    cfg.boosterEveryDays = 1;
    const coins = Object.fromEntries(window.MosjesNpcs.list().map((t) => [t.id, 1e6]));
    const night = Date.parse('2026-12-07') + 22.5 * 3600e3;   // each trader opens at its own hour: by now all have
    const got = window.MosjesNpcs.pulls({ day: '2026-12-07', packed: {}, coins }, [], () => 100, Math.random, night);
    St.roll = roll;
    return got.map((x) => x.slab.finish);
  });
  expect(out.length).toBeGreaterThan(0);
  expect(out).not.toContain('vissa');
  expect(errors).toEqual([]);
});
