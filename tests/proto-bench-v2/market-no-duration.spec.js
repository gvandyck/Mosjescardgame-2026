// Gandalf, 18 Dec 2026: "remove 'how long' you want to put a slab on market. its just like until you pull it back."
// No 1/3/7-day choice when you list a slab; a listing stays until the seller cancels it or someone buys it. Listings
// that were made with an end time (before this change) stay up too, and nothing on screen says "… left" or "until".
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-no-duration
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };
const PHONE = { viewport: { width: 412, height: 820 } };
const NO_DEV = '#coin-dev, #mk-dev { display: none !important; }';
const TIME_WORDS = /\bleft\b|until|ends|expire|\bdays?\b/i;

/* Gandalf plays; Coert listed a slab days ago with an end time that has passed (an old listing). Gandalf has his own
   old listing too, and one free slab to put up. */
async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld, cfg = window.MosjesMarketConfig;
    S.reset(); W.reset();
    cfg.swing.amount = 0; cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 1, at: 1, inAt: 1 });
    const start = (slabs) => S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; p.slabs = slabs; p.slabVault = { featured: null, open: null, cert: 9 }; });
    const coert = S.create('Coert').profile.id;
    start([Object.assign(mk('c1', 'coert-tech-savant', 9, 'holo'), { listing: 'old1' })]);
    const me = S.create('Gandalf').profile.id;
    start([mk('g1', 'kannetje-melk', 9, 'normal'), Object.assign(mk('g2', 'ming-natural', 8, 'normal'), { listing: 'old2' })]);
    const st = W.load(), now = W.now();
    st.bots = false; st.stock = [];
    st.listings = [
      { id: 'old1', slab: mk('c1', 'coert-tech-savant', 9, 'holo'), seller: coert, sellerName: 'Coert', price: 1200, at: now - 9 * 864e5, ends: now - 2 * 864e5 },
      { id: 'old2', slab: mk('g2', 'ming-natural', 8, 'normal'), seller: me, sellerName: 'Gandalf', price: 400, at: now - 8 * 864e5, ends: now - 864e5 },
    ];
    W.save();
  });
  return errors;
}

for (const [label, use] of [['phone', PHONE], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);

    test('putting a slab up asks only the price, not how long', async ({ page }) => {
      const errors = await seeded(page);
      await page.evaluate(() => window.MosjesSlabs.open('g1'));
      await page.locator('#screen [data-do=put-up]').click();
      const box = page.locator('#screen .mk-list');
      await expect(box.locator('h2')).toHaveText('Put up for sale');
      await expect(page.locator('#screen [data-days], #screen .mk-days')).toHaveCount(0);
      await page.locator('#screen [data-price]').fill('400');
      await expect(box).not.toContainText(TIME_WORDS);
      if (SHOTS) { await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/list-a-slab-' + label + '.png', style: NO_DEV }); }
      await page.locator('#screen [data-do=list]').click();
      await expect(page.locator('.mk-confirm')).not.toContainText(TIME_WORDS);
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-listed')).toContainText('Listed for players');
      await expect(page.locator('#screen .mk-listed')).not.toContainText(TIME_WORDS);
      await expect(page.locator('#screen .mk-msg')).not.toContainText(TIME_WORDS);
      const l = await page.evaluate(() => window.MosjesMarketWorld.load().listings.find((x) => x.slab.id === 'g1'));
      expect(l.ends).toBeUndefined();
      expect(errors).toEqual([]);
    });

    test('the lowest price is 1 coin (Gandalf, 18 Dec: "make 1 the minimum"): 0 is refused, 1 is listed', async ({ page }) => {
      const errors = await seeded(page);
      await page.evaluate(() => window.MosjesSlabs.open('g1'));
      await page.locator('#screen [data-do=put-up]').click();
      await expect(page.locator('#screen .mk-pricefld span')).toContainText('Your price (any price, from 1)');   // 21 Dec: no highest price any more
      await page.locator('#screen [data-price]').fill('0');
      await expect(page.locator('#screen [data-youget]')).toContainText('The lowest price is 1 coin.');
      await page.locator('#screen [data-do=list]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('The lowest price is 1 coin.');
      expect((await page.evaluate(() => window.MarketService.listForPlayers('g1', 0))).error).toMatch(/lowest price is 1 coin\./);
      await page.locator('#screen [data-price]').fill('1');
      await expect(page.locator('#screen [data-youget]')).toContainText('when someone buys it');
      await page.locator('#screen [data-do=list]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-listed')).toContainText('Listed for players at');
      const l = await page.evaluate(() => window.MosjesMarketWorld.load().listings.find((x) => x.slab.id === 'g1'));
      expect(l.price).toBe(1);
      expect(errors).toEqual([]);
    });

    test('the Vault page of a listed slab has its own Cancel listing (Gandalf, 18 Dec: "i cant seem to cancel this")', async ({ page }) => {
      const errors = await seeded(page);
      await page.evaluate(() => window.MosjesSlabs.open('g2'));
      await expect(page.locator('#screen .slab-listed')).toContainText('For sale');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-cancel-' + label + '.png', style: NO_DEV });
      await page.locator('#screen [data-do=unlist]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .slab-listed')).toHaveCount(0);
      await expect(page.locator('#screen [data-do=put-up]')).toBeVisible();
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.find((s) => s.id === 'g2').listing)).toBeUndefined();
      expect(await page.evaluate(() => window.MosjesMarketWorld.load().listings.map((l) => l.id))).toEqual(['old1']);
      expect(errors).toEqual([]);
    });

    test('old listings with an end time in the past stay up, and say nothing about time', async ({ page }) => {
      const errors = await seeded(page);
      await page.evaluate(() => window.MosjesMarketWorld.tick());
      await page.evaluate(() => { location.hash = 'market'; });
      await expect(page.locator('#screen .mh-it')).toHaveCount(2);   // New on the market: yours and Coert's
      await expect(page.locator('#screen .mh-cap')).not.toContainText(/\bleft\b|until|ends|expire/i);
      await page.evaluate(() => window.MosjesMarketScreens.open('coert-tech-savant'));   // a friend's listing: on the card's own page (20 Dec)
      const theirs = page.locator('#screen .mk-forsale li', { hasText: 'Coert' });
      await expect(theirs).toHaveCount(1);
      await expect(theirs.first()).toContainText('Coert');
      await expect(theirs.first()).not.toContainText(TIME_WORDS);
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.find((s) => s.id === 'g2').listing)).toBe('old2');

      await theirs.first().locator('[data-lookoffer]').click();
      await expect(page.locator('.mk-look')).not.toContainText(TIME_WORDS);
      await page.keyboard.press('Escape');
      await theirs.first().locator('[data-listing]').click();
      await expect(page.locator('.mk-confirm')).toContainText('Buy from Coert?');
      await expect(page.locator('.mk-confirm')).not.toContainText(TIME_WORDS);
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('Bought');

      await page.evaluate(() => window.MosjesSlabs.open('g2'));
      await page.locator('#screen [data-do=sell]').click();
      await expect(page.locator('#screen .mk-listed')).toContainText('Listed for players');
      await expect(page.locator('#screen .mk-listed')).not.toContainText(TIME_WORDS);
      expect(errors).toEqual([]);
    });
  });
}
