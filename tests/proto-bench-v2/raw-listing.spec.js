// Bench v2: "Sell to players" for a raw card (Gandalf, 21 Dec 2026: "offer it to players for X coins, any price, like 100k,
// no limits"). On one device (?local: two profiles are the two players). From the Collection's card pop-up the picked copy is
// listed at any price; it leaves the collection; the other player buys it on the card's Market page and gets exactly that copy;
// the seller gets the coins. Cancel brings it back. A copy in the deck can't be listed.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/raw-listing.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const CARD = 'michelle-iron-tuk';
test.use({ viewport: { width: 1920, height: 1080 } });

const as = async (page, name, hash) => {
  await page.evaluate(([n, h]) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = h; }, [name, hash || 'dashboard']);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', hash || 'dashboard');
};
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const copyOf = (p, uid) => (p.copies[CARD] || []).find((c) => c.uid === uid) || null;

async function setup(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((card) => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.reset(); window.MosjesMarketWorld.reset();
    const player = (name, coins, raw) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => { p.coins = coins; raw.forEach(([finish, uid]) => C.put(p, card, { finish, scores: C.scoresFor(9, Math.random), got: 1, uid })); });
    };
    player('Coert', 200000, []);
    player('Gandalf', 1000, [['holo', 'g-holo'], ['wavey', 'g-wavey']]);
  }, CARD);
  await as(page, 'Gandalf', 'collection');
  return errors;
}
async function openCard(page, foil) {
  await page.locator('#screen [data-card=' + CARD + ']').first().click();
  await expect(page.locator('.coll-view .coll-cond [data-sell]')).toBeVisible();
  await page.locator('.coll-view [data-foil=' + foil + ']').click();
}
async function list(page, price) {
  await page.locator('.coll-view [data-list-raw]').click();
  await page.locator('.mk-confirm [data-raw-price]').fill(String(price));
  await expect(page.locator('.mk-confirm [data-youget]')).toContainText('You get');
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('#toast')).toContainText('Listed for');
}

test('list a raw Holo for 100.000 from the Collection pop-up; another player buys exactly that copy; the seller gets the coins', async ({ page }) => {
  const errors = await setup(page);
  const before = copyOf(await me(page), 'g-holo');
  await openCard(page, 'holo');
  await expect(page.locator('.coll-view [data-list-raw]')).toBeEnabled();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/raw-listing-1-button.png' });
  await list(page, 100000);
  expect(copyOf(await me(page), 'g-holo')).toBeNull();

  // the Market board: From players, yours first, drawn as the card; the card's tile counts it as a loose card
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('.mk-from .mine')).toContainText('Your card');
  await expect(page.locator('.mk-from .mine')).toHaveAttribute('aria-label', /raw card/);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/raw-listing-2-mine.png' });

  // Coert buys it on the card's page
  await as(page, 'Coert', 'market');
  await page.evaluate((c) => window.MosjesMarketScreens.open(c), CARD);
  const row = page.locator('.mk-raw-offer');
  await expect(row).toContainText('Raw card · ✦ Holo');
  await expect(row).toContainText('Gandalf');
  await expect(row.locator('[data-listing]')).toHaveText('Buy for 100.000');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/raw-listing-3-for-sale.png' });
  await row.locator('[data-listing]').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('.mk-msg')).toHaveText('Bought! It is in your Collection.');
  const coert = await me(page);
  expect(coert.coins).toBe(100000);
  expect(copyOf(coert, 'g-holo')).toEqual(before);   // same uid, same scores
  const sale = await page.evaluate(() => window.MosjesMarketWorld.load().sales[0]);
  expect(sale).toMatchObject({ kind: 'listing', raw: true, cardId: CARD, finish: 'holo', price: 100000 });

  await as(page, 'Gandalf');
  expect((await me(page)).coins).toBe(101000);
  expect(errors).toEqual([]);
});

test('cancel brings the copy back exactly; a copy in the deck can not be listed', async ({ page }) => {
  const errors = await setup(page);
  const before = copyOf(await me(page), 'g-wavey');
  await openCard(page, 'wavey');
  await list(page, 7);
  expect(copyOf(await me(page), 'g-wavey')).toBeNull();
  await page.evaluate(() => { location.hash = 'market'; });
  await page.locator('.mk-from .mine').click();   // your raw card: straight to "Cancel this listing?"
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('.mk-msg')).toHaveText('Listing cancelled. The card is back in your collection.');
  expect(copyOf(await me(page), 'g-wavey')).toEqual(before);
  await expect(page.locator('.mk-from .mine')).toHaveCount(0);

  // the plain starter copy is in the deck: the button is off, and the Market says no too
  await page.evaluate(() => { location.hash = 'collection'; });
  await openCard(page, 'normal');
  await expect(page.locator('.coll-view [data-list-raw]')).toBeDisabled();
  await expect(page.locator('.coll-view .coll-cond')).toContainText('take it out first to sell it to players');
  const r = await page.evaluate((c) => { const p = window.MosjesSave.me(); const u = p.copies[c].find((x) => window.MosjesDeck.inDeck(p, x.uid)).uid; return window.MarketService.listCard(c, u, 10); }, CARD);
  expect(r.error).toContain('deck');
  expect(errors).toEqual([]);
});
