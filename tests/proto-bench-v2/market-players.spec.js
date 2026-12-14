// Gandalf, 14 Dec 2026: "player offered slabs for sale should get its own highlight section on market somewhere just
// below the top cards". The "From players" section on #market: only other players' listings, look and buy from there.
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
  await expect(page.locator('#screen .mk-players')).toBeVisible();
  return errors;
}
const section = (page) => page.locator('#screen .mk-players');
const middle = (page) => section(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
const NO_DEV = '#coin-dev, #mk-dev { display: none !important; }';   // the dev buttons stay out of the screenshots
const noSideScroll = async (page) => {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
};

for (const [label, use] of [['phone', {}], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);

    test("lists only players' slabs, newest first, between the top cards and the shelf; look, then buy", async ({ page }) => {
      const errors = await seeded(page);
      const tiles = section(page).locator('li');
      await expect(tiles).toHaveCount(2);   // not the Market's own slab
      await expect(tiles.first()).toContainText('Binti Langenaam');
      await expect(tiles.nth(1)).toContainText('Coert');
      await expect(tiles.nth(1)).toContainText('Buy for 1.200');
      const top = await page.locator('#screen .mk-lead').evaluate((el) => Math.max(...[el, ...el.children].map((x) => x.getBoundingClientRect().bottom)));
      const mine = await section(page).boundingBox(), shelf = await page.locator('#screen .mk-shelf').boundingBox();
      expect(mine.y).toBeGreaterThanOrEqual(top - 1);
      expect(shelf.y).toBeGreaterThanOrEqual(mine.y + mine.height);
      await noSideScroll(page);
      if (SHOTS) { await middle(page); await page.screenshot({ path: SHOTS + '/market-players-' + label + '.png', style: NO_DEV }); }

      await tiles.nth(1).locator('[data-lookplayer]').click();
      await expect(page.locator('.mk-look')).toContainText('Coert');
      await page.keyboard.press('Escape');
      await expect(page.locator('.mk-look')).toHaveCount(0);

      await tiles.nth(1).locator('[data-buyplayer]').click();
      await expect(page.locator('.mk-confirm')).toContainText('Buy from Coert?');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
      await expect(tiles).toHaveCount(1);
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.some((s) => s.cardId === 'coert-tech-savant'))).toBe(true);
      expect(errors).toEqual([]);
    });

    test('nobody is selling: one line and a way to the Slab Vault; your own listing is not in it', async ({ page }) => {
      const errors = await seeded(page, { listings: false });
      await page.evaluate(() => window.MarketService.listForPlayers('g1', 500, 1));
      await page.evaluate(() => { location.hash = 'dashboard'; });
      await page.evaluate(() => { location.hash = 'market'; });
      await expect(page.locator('#screen .mk-mine li')).toHaveCount(1);
      await expect(section(page)).toContainText('No other player is selling a slab right now.');
      await expect(section(page).locator('li')).toHaveCount(0);
      await noSideScroll(page);
      if (SHOTS) { await middle(page); await page.screenshot({ path: SHOTS + '/market-players-empty-' + label + '.png', style: NO_DEV }); }
      await section(page).locator('[data-go=slabs]').click();
      await expect(page).toHaveURL(/#slabs/);
      expect(errors).toEqual([]);
    });
  });
}
