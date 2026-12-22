// Bench v2 desktop navigation (Gandalf, 7 Dec 2026: "on desktop when clicking on the top menu, it disappears on other pages").
// The Lobby's top menu stays on every main screen with the page marked, nothing scrolls sideways, not in a battle.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs desktop-nav
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&godmode';
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(async () => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    S.changeMe((p) => { p.coins = 2000; }); await window.MosjesSlabs.seal('binti-sharp-tongue');
    window.Shell.showNow('dashboard');
  });
  return errors;
}
const marked = (page) => page.evaluate(() => [...document.querySelectorAll('.dash-top [aria-current=page]')].map((e) => (e.matches('.who') ? 'Profile' : e.textContent.replace(/\d+$/, ''))));   // the count (Shop packs, Market trades) is not the name
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('The top menu is on every main screen, marks the page, and nothing scrolls sideways', async ({ page }) => {
  const errors = await seeded(page);
  const screens = { dashboard: 'Home', deck: 'Decks', collection: 'Collection', store: 'Shop', packs: 'Shop', slabs: 'Vault', 'slabs-grade': 'Vault',
    market: 'Market', 'market-trades': 'Market', 'market-history': 'Market', profile: 'Profile', 'card-index': 'Card index', autobattle: 'Home' };
  for (const width of [1920, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, tab] of Object.entries(screens)) {
      await page.evaluate((x) => window.Shell.showNow(x), route);
      await expect(page.locator('.dash-top'), route).toHaveCount(1);
      await expect(page.locator('.dash-top nav.dnav'), route).toBeVisible();
      expect(await marked(page), route).toEqual([tab]);
      expect(await sideways(page), route + ' at ' + width).toBeLessThanOrEqual(0);
      await expect(page.locator('#screen .head-coins:visible'), route).toHaveCount(0);   // the coins are in the menu, once
    }
  }
  expect(errors).toEqual([]);
});

test('Clicking through the menu works, it stays on top when scrolling, and it is gone in a battle', async ({ page }) => {
  const errors = await seeded(page);
  for (const [label, route] of [['Collection', 'collection'], ['Shop', 'store'], ['Vault', 'slabs'], ['Market', 'market'], ['Decks', 'deck'], ['Home', 'dashboard']]) {
    await page.locator('.dash-top .dnav-i', { hasText: label }).click();
    await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe(route);
  }
  // The tab you are on takes you back to its start: out of Edit deck inside the Collection
  await page.locator('.dash-top .dnav-i', { hasText: 'Collection' }).click();
  await page.locator('#screen [data-do=deck]').click();
  await expect(page.locator('#screen .coll.deck-mode')).toHaveCount(1);
  await page.locator('.dash-top .dnav-i', { hasText: 'Collection' }).click();
  await expect(page.locator('#screen .coll.deck-mode')).toHaveCount(0);
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  expect((await page.locator('.dash-top').boundingBox()).y).toBe(0);
  await page.evaluate(() => { location.hash = 'game/bot'; });
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('.dnav:visible')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('The coins in the menu follow what happens on the page; Market banners share a row', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => window.Shell.showNow('store'));
  const coins = page.locator('.dash-top .coins');
  const before = await coins.textContent();
  await page.locator('#screen .buy .btn').first().click();
  await expect(coins).not.toHaveText(before);
  await expect.poll(async () => (await coins.textContent()).replace(/\./g, '') === String(await page.evaluate(() => window.MosjesSave.me().coins))).toBe(true);
  await page.evaluate(async () => {
    const M = window.MarketService, board = M.getBoard.bind(M), news = M.getNews.bind(M);
    M.getBoard = async (q) => { const b = await board(q); b.trending = { friend: 'Aad', starts: b.now - 1000, ends: b.now + 240000 }; return b; };
    M.getNews = async (since) => Object.assign(await news(since), { hot: [{ id: 'x', cardId: 'kannetje-melk', grade: 9, finish: 'normal', price: 500, ownerName: 'Trader Max' }] });
    window.Shell.showNow('market');
  });
  const top = page.locator('#screen .mk-top > .mk-banner');
  await expect(top).toHaveCount(3);   // Daggoe Van Obby (always on the Market), the trending friend, the hot slab
  const [a, b, c] = await top.evaluateAll((l) => l.map((e) => e.getBoundingClientRect().toJSON()));
  for (const [left, right] of [[a, b], [b, c]]) {
    expect(Math.abs(left.y - right.y)).toBeLessThan(2);
    expect(right.x).toBeGreaterThan(left.x + left.width);
  }
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/desktop-market.png' });
  await page.evaluate(() => window.Shell.showNow('collection'));
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/desktop-collection.png' });
  expect(errors).toEqual([]);
});
