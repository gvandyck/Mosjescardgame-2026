// Gandalf, 14 Dec 2026: players' slabs for sale had their own row on #market. 20 Dec (direction B): that row is gone;
// a friend's slab shows on its card's tile ("1 slab", the "Slab for sale" filter) and is looked at and bought on the card's page.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-players
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };

/* Gandalf plays; Coert and Binti are two more players on this device who listed slabs. The Market holds one slab too. */
async function seeded(page, { listings = true } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((listed) => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld, cfg = window.MosjesMarketConfig;
    S.reset(); W.reset();
    cfg.swing.amount = 0; cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 1, at: 1, inAt: 1 });
    const start = (slabs) => S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; p.slabs = slabs; p.slabVault = { featured: null, open: null, cert: 9 }; });
    const sellers = [['Coert', mk('c1', 'coert-tech-savant', 9, 'holo'), 1200], ['Binti Langenaam', mk('b1', 'binti-sharp-tongue', 8, 'normal'), 300]];
    const made = sellers.map(([name, slab, price]) => { const id = S.create(name).profile.id; start([slab]); return { id, name, slab, price }; });
    S.create('Gandalf');
    start([mk('g1', 'kannetje-melk', 9, 'normal')]);
    const st = W.load(), now = W.now();
    st.bots = false;
    st.stock = [mk('house', 'ming-natural', 7, 'normal')];
    st.listings = !listed ? [] : made.map((m, i) => ({ id: 'l' + i, slab: m.slab, seller: m.id, sellerName: m.name, price: m.price, at: now - 1000 + i, ends: now + 864e5 }));
    if (listed) made.forEach((m, i) => { const me = S.current().id; S.use(m.id); S.changeMe((p) => { p.slabs[0].listing = 'l' + i; }); S.use(me); });
    W.save();
  }, listings);
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('#screen .mk-today')).toBeVisible();
  return errors;
}
const tags = (page, id) => page.locator('#screen .mk-cell:has([data-card="' + id + '"]) .mk-tags');
const slabsOnly = async (page) => { await page.locator('#screen [data-filters]').click(); await page.locator('.mk-fsheet [data-opt="sale|slab"]').click(); await page.locator('.mk-fsheet [data-fs=show]').click(); };
const NO_DEV = '#coin-dev, #mk-dev { display: none !important; }';   // the dev buttons stay out of the screenshots
const noSideScroll = async (page) => {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
};

for (const [label, use] of [['phone', {}], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);

    test("friends' slabs: no row of their own; the tile counts them, the card page shows who sells; look, then buy", async ({ page }) => {
      const errors = await seeded(page);
      await expect(page.locator('#screen .mk-players')).toHaveCount(0);
      await slabsOnly(page);
      await expect(page.locator('#screen .mk-count')).toHaveText('3 cards');   // Coert's, Binti's and the Market's own slab
      await expect(tags(page, 'coert-tech-savant')).toContainText('1 slab');
      await noSideScroll(page);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/market-players-' + label + '.png', style: NO_DEV });
      await page.locator('#screen .mk-tile[data-card=coert-tech-savant]').click();
      const row = page.locator('#screen .mk-forsale li', { hasText: 'Coert' });
      await expect(row).toContainText('Buy for 1.200');
      await row.locator('[data-lookoffer]').click();
      await expect(page.locator('.mk-look')).toContainText('Coert');
      await page.keyboard.press('Escape');
      await expect(page.locator('.mk-look')).toHaveCount(0);
      await row.locator('[data-listing]').click();
      await expect(page.locator('.mk-confirm')).toContainText('Buy from Coert?');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.some((s) => s.cardId === 'coert-tech-savant'))).toBe(true);
      expect(errors).toEqual([]);
    });

    test('nobody else is selling: your own listing is under Your listings and never counts as a slab for sale on its tile', async ({ page }) => {
      const errors = await seeded(page, { listings: false });
      await page.evaluate(() => window.MarketService.listForPlayers('g1', 500, 1));
      await page.evaluate(() => { location.hash = 'dashboard'; });
      await page.evaluate(() => { location.hash = 'market'; });
      await expect(page.locator('#screen .mk-mine li')).toHaveCount(1);
      await slabsOnly(page);
      await expect(page.locator('#screen .mk-count')).toHaveText('1 card');   // only the Market's Ming
      await expect(page.locator('#screen .mk-tile[data-card=kannetje-melk]')).toHaveCount(0);
      await noSideScroll(page);
      expect(errors).toEqual([]);
    });
  });
}
