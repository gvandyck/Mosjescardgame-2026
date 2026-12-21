// Gandalf, 14 Dec 2026: players' slabs for sale get their own row on #market. 21 Dec (option A · Rij): "From players", right
// under Today: every slab or raw card a player put up, for coins or for a trade (a "Trade" tag), yours first ("Your slab"),
// then newest first. A tap opens the Look dialog: Buy, Offer a trade or Take down. A friend's slab also shows on its card's
// tile ("1 slab", the "Slab for sale" filter) and on the card's page.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-players
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };

/* Gandalf plays; Coert and Binti are two more players on this device who listed slabs. The Market holds one slab too. */
async function seeded(page, { listings = true, trade = false } = {}) {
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
    st.listings = !listed.listings ? [] : made.map((m, i) => ({ id: 'l' + i, slab: m.slab, seller: m.id, sellerName: m.name, price: m.price, at: now - 1000 + i, ends: now + 864e5 }));
    if (listed.listings) made.forEach((m, i) => { const me = S.current().id; S.use(m.id); S.changeMe((p) => { p.slabs[0].listing = 'l' + i; }); S.use(me); });
    // Binti also put a slab up on Swap (for a trade, no price)
    if (listed.trade) st.swapPosts = [{ id: 'w1', owner: made[1].id, ownerName: made[1].name, slab: mk('b2', 'jisca-maestro', 9.5, 'confetti'), at: now - 500, status: 'open' }];
    W.save();
  }, { listings, trade });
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

const from = (page) => page.locator('#screen .mk-from .mk-from-it');

for (const [label, use] of [['phone', {}], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);

    test("From players: friends' slabs newest first, under Today; look, then buy; the tile counts them too", async ({ page }) => {
      const errors = await seeded(page);
      await expect(page.locator('#screen .mk-today + .mk-from')).toBeVisible();   // right under Today
      await expect(page.locator('#screen .mk-from h2')).toHaveText('From players');
      await expect(page.locator('#screen .mk-from .mk-hd small')).toHaveCount(0);   // no help text under the title
      await expect(from(page)).toHaveCount(2);
      await expect(from(page).nth(0)).toContainText('Binti Langenaam');   // listed last = newest = first
      await expect(from(page).nth(1)).toContainText('Coert');
      await expect(from(page).nth(1)).toContainText('1.200');
      await expect(page.locator('#screen .mk-from .btn')).toHaveCount(0);   // no buttons on the tiles: a tap opens the Look
      await noSideScroll(page);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/market-from-' + label + '.png', style: NO_DEV });
      await from(page).nth(1).click();
      const look = page.locator('.mk-look');
      await expect(look).toContainText('Coert');
      await expect(look).toContainText('Listed');
      await look.locator('[data-look=go]').click();
      await expect(page.locator('.mk-confirm')).toContainText('Buy from Coert?');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.some((s) => s.cardId === 'coert-tech-savant'))).toBe(true);
      await expect(from(page)).toHaveCount(1);   // a sold slab leaves the row
      await slabsOnly(page);
      await expect(page.locator('#screen .mk-count')).toHaveText('2 cards');   // Binti's and the Market's own slab
      await expect(tags(page, 'binti-sharp-tongue')).toContainText('1 slab');
      expect(errors).toEqual([]);
    });

    test('From players: your own listing comes first ("Your slab", mint) and Take down puts it back in your vault', async ({ page }) => {
      const errors = await seeded(page);
      await page.evaluate(() => window.MarketService.listForPlayers('g1', 500, 1));
      await page.evaluate(() => { location.hash = 'dashboard'; });
      await page.evaluate(() => { location.hash = 'market'; });
      await expect(from(page)).toHaveCount(3);
      await expect(from(page).nth(0)).toHaveClass(/mine/);
      await expect(from(page).nth(0)).toContainText('Your slab');
      await expect(page.locator('#screen .mk-mine')).toHaveCount(0);   // no separate "Your listings" block any more
      await from(page).nth(0).click();
      await page.locator('.mk-look [data-look=go]', { hasText: 'Take down' }).click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(page.locator('#screen .mk-msg')).toContainText('back in your vault');
      await expect(from(page)).toHaveCount(2);
      await expect(page.locator('#screen .mk-from .mine')).toHaveCount(0);
      expect(await page.evaluate(() => window.MosjesSave.me().slabs.find((s) => s.id === 'g1').listing || null)).toBe(null);
      await noSideScroll(page);
      expect(errors).toEqual([]);
    });

    test('From players: a Swap post shows a Trade tag; Offer a trade opens the Swap picker for it', async ({ page }) => {
      const errors = await seeded(page, { trade: true });
      const post = page.locator('#screen .mk-from [data-from="w:w1"]');
      await expect(post.locator('.mk-from-tag')).toHaveText('Trade');
      await expect(post).toContainText('Binti Langenaam');
      await post.click();
      await expect(page.locator('.mk-look')).toContainText('Up for trade');
      await page.locator('.mk-look [data-look=go]', { hasText: 'Offer a trade' }).click();
      await expect(page.locator('#screen .sw-target')).toContainText('Binti Langenaam');
      expect(errors).toEqual([]);
    });

    test('nobody is selling or trading: no From players section at all', async ({ page }) => {
      const errors = await seeded(page, { listings: false });
      await expect(page.locator('#screen .mk-from')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

/* 21 Dec (Gandalf): trade posts on a card's own page, and a trade post may be the Prime slab (ranked by worth, never yours). */
const postUp = (page, who, slab) => page.evaluate(([w, s]) => {
  const S = window.MosjesSave, W = window.MosjesMarketWorld, st = W.load(), owner = w === 'me' ? S.current().id : S.profiles().find((p) => p.name === w).id;
  st.swapPosts = (st.swapPosts || []).concat([{ id: 'w-' + s.id, owner, ownerName: w === 'me' ? 'Gandalf' : w, slab: Object.assign({ holo: s.finish !== 'normal', scores: window.MosjesCopies.scoresFor(s.grade, Math.random), cert: 1, at: 1, inAt: 1 }, s), at: W.now(), status: 'open' }]);
  W.save();
}, [who, slab]);
const reopen = async (page) => { await page.evaluate(() => { location.hash = 'dashboard'; }); await page.evaluate(() => { location.hash = 'market'; }); await expect(page.locator('#screen .mk-today')).toBeVisible(); };

test("a card's Market page lists its trade posts under For trade; Offer a trade opens the Swap picker", async ({ page }) => {
  const errors = await seeded(page, { trade: true });
  await page.evaluate(() => window.MosjesMarketScreens.open('jisca-maestro'));
  const box = page.locator('#screen .mk-fortrade');
  await expect(box.locator('h2')).toHaveText('For trade');
  await expect(box.locator('li')).toHaveCount(1);
  await expect(box).toContainText('Binti Langenaam');
  await box.locator('[data-tradeoffer]').click();
  await expect(page.locator('#screen .sw-target')).toContainText('Binti Langenaam');
  await page.evaluate(() => window.MosjesMarketScreens.open('coert-tech-savant'));
  await expect(page.locator('#screen .mk-forsale h2', { hasText: 'For sale' })).toBeVisible();
  await expect(page.locator('#screen .mk-fortrade')).toHaveCount(0);   // nothing up for trade: no section
  expect(errors).toEqual([]);
});

test('your own trade post: For trade on its page says You, Take down brings it back', async ({ page }) => {
  const errors = await seeded(page);
  await postUp(page, 'me', { id: 'g9', cardId: 'dikke-jonko', grade: 10, finish: 'dubbel' });
  await page.evaluate(() => window.MosjesMarketScreens.open('dikke-jonko'));
  const box = page.locator('#screen .mk-fortrade');
  await expect(box).toContainText('You');
  await box.locator('[data-tradedown]').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('#screen .mk-fortrade')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a friend's trade post worth more than any slab for sale is the Prime slab: Trade tag, Look → Offer a trade; yours never is", async ({ page }) => {
  const errors = await seeded(page);
  await postUp(page, 'me', { id: 'g9', cardId: 'dikke-jonko', grade: 10, finish: 'dubbel' });   // the dearest slab of all, but yours
  await reopen(page);
  await expect(page.locator('#screen .mk-t-prime .mk-from-tag')).toHaveCount(0);   // your own post never takes the spot
  await postUp(page, 'Coert', { id: 'c9', cardId: 'gandoe-destroyer', grade: 10, finish: 'wavey' });
  await reopen(page);
  const prime = page.locator('#screen .mk-t-prime');
  await expect(prime).toContainText('Gandoe');
  await expect(prime.locator('.mk-from-tag')).toHaveText('Trade');
  await prime.click();
  await expect(page.locator('.mk-look')).toContainText('Coert');
  await page.locator('.mk-look [data-look=go]', { hasText: 'Offer a trade' }).click();
  await expect(page.locator('#screen .sw-target')).toContainText('Coert');
  expect(errors).toEqual([]);
});
