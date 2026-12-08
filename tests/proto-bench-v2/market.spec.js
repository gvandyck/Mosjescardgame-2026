// Bench v2 Slab Market in the real browser (Gandalf's prompt, 2 Dec 2026): grade check, sell (quick + list), the lock, buy back,
// a Weekly Deal, a Trade offer, the dev panel (time + Trending) and the lobby. Desktop 1920x1080 and phone.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market
// Screenshots: SHOT_DIR=<folder> (board, sell sheet, trade offers).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.swing.amount = 0;   // prices stand still here (the swing: market.test.ts)
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;   // the shelf holds only what a test puts there (traders' boosters: own test)
    window.MosjesMarketConfig.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };   // no rival strikes mid-test (rivals: own test)
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000;
      const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 1, at: 1 });
      p.slabs = [mk('a', 'kannetje-melk', 9, 'normal'), mk('b', 'gandoe-cloude-wizard', 8.5, 'normal')];
      p.slabVault = { featured: 'a', open: null, cert: 2 };
      C.add(p, 'gandoe-destroyer', 'normal');
    });
  });
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const go = (page, r) => page.evaluate((x) => { location.hash = x; }, r);
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();

test.describe('desktop 1920x1080', () => {
  test.use(DESK);

  test('Prime slab spot: the best slab for sale sits on top of the board, and you can buy it there', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(() => {
      const W = window.MosjesMarketWorld, st = W.load(), C = window.MosjesCopies;
      st.stock.push({ id: 'prime1', cardId: 'coert-tech-savant', grade: 10, finish: 'holo', holo: true, scores: C.scoresFor(10, Math.random), cert: 90002, at: 1, inAt: 1 });
      st.stock.push({ id: 'cheap1', cardId: 'kannetje-melk', grade: 7, finish: 'normal', holo: false, scores: C.scoresFor(7, Math.random), cert: 90003, at: 1, inAt: 1 });
      W.save();
      window.MosjesSave.changeMe((p) => { p.coins = 999999; });
    });
    await go(page, 'market');
    const prime = page.locator('.mk-prime');
    await expect(prime).toBeVisible();
    await expect(prime).toContainText('Coert');
    await expect(prime).toContainText('Holo');
    const box = await prime.boundingBox(), deals = await page.locator('.mk-deals').boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(deals.x);   // desktop (7 Dec): first on the row, the Daily Deals beside it
    expect(Math.abs(box.y - deals.y)).toBeLessThan(2);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-prime.png' });
    await prime.locator('[data-buyprime]').click();
    await yes(page);
    await expect(page.locator('.mk-msg')).toContainText('Bought');
    expect((await me(page)).slabs.some((s) => s.cardId === 'coert-tech-savant' && s.grade === 10)).toBe(true);
    await expect(page.locator('.mk-prime')).not.toContainText('Coert');   // the next best (Kannetje Melk) takes the spot
    expect(errors).toEqual([]);
  });

  test('sell from the vault: one number; the slab shows up on the board; buy it back for the price + a fifth', async ({ page }) => {
    const errors = await seeded(page);
    // Only one copy of it exists on this device, so the supply bonus counts, for selling and for buying.
    const { g9, few } = await page.evaluate(() => ({ g9: window.MosjesMarketPrices.gradePrice('kannetje-melk', 9), few: window.MosjesSupply.factor('kannetje-melk', 'normal') }));
    expect(few).toBe(1.3);
    const quick = Math.floor(Math.round(g9 * few) * 0.25);   // a 9 sells for a quarter of the price
    await page.evaluate(() => window.MosjesSlabs.open('a'));
    await expect(page.locator('#screen [data-do=sell]')).toHaveText('Sell for ' + quick);
    await page.locator('#screen [data-do=sell]').click();
    await expect(page.locator('#screen [data-do=quick]')).toHaveText('Sell for ' + quick);
    await expect(page.locator('#screen .sell-page')).toContainText('Last 7 days');
    await expect(page.locator('#screen .sell-page')).not.toContainText(/offers|Live price|% over/);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-sell-sheet-1920.png' });
    await page.locator('#screen [data-do=quick]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-done')).toContainText('you got');
    let p = await me(page);
    expect(p.coins).toBe(3000 + quick);
    expect(p.slabs.map((s) => s.id)).toEqual(['b']);
    expect(p.slabVault.featured).toBe(null);
    await go(page, 'market');
    await page.locator('#screen .mk-fold summary').click();   // the filters sit folded behind "Filter & sort" (4 Dec)
    await page.locator('#screen [data-f=forSale]').check();
    await expect(page.locator('#screen .mk-tile')).toHaveCount(1);
    await page.locator('#screen .mk-tile').click();
    await page.locator('#screen [data-stock]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
    p = await me(page);
    expect(p.slabs.length).toBe(2);
    expect(p.coins).toBe(3000 + quick - Math.round(Math.round(g9 * 0.94 * few) * 1.2));   // Heat ×0.94 on the sale; the shop asks + a fifth
    expect(errors).toEqual([]);
  });

  test('with a daily limit switched on (off since 7 Dec): the sheet counts the quick sells, the 6th is blocked, listing still works', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(() => { window.MosjesMarketConfig.dailySellLimit = 5; });
    await page.evaluate(() => window.MosjesSlabs.open('a'));
    await page.locator('#screen [data-do=sell]').click();
    await expect(page.locator('#screen [data-quick-left]')).toHaveText('5 of 5 sales left today.');
    // Four sold already today: one left.
    await page.evaluate(() => {
      const W = window.MosjesMarketWorld, st = W.load();
      st.quickSells[window.MosjesSave.me().id] = { day: window.MosjesMarketTime.dayKey(W.now()), n: 4 };
      W.save();
    });
    await page.evaluate(() => window.MosjesSlabs.open('a'));
    await page.locator('#screen [data-do=sell]').click();
    await expect(page.locator('#screen [data-quick-left]')).toHaveText('1 of 5 sales left today.');
    await page.locator('#screen [data-do=quick]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-done')).toContainText('you got');
    // The 6th today: no Quick sell, but listing for players still works.
    await page.evaluate(() => window.MosjesSlabs.open('b'));
    await page.locator('#screen [data-do=sell]').click();
    await expect(page.locator('#screen [data-do=quick]')).toBeDisabled();
    await expect(page.locator('#screen [data-quick-left]')).toContainText('You sold 5 slabs today.');
    await expect(page.locator('#screen [data-do=list]')).toBeEnabled();
    expect(await page.evaluate(() => window.MarketService.quickSell('b'))).toMatchObject({ error: 'You can sell 5 slabs to the Market per day.' });
    expect(errors).toEqual([]);
  });

  test('list for players locks the slab: For sale tag, no showcase, no quick sell; cancel frees it', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(() => window.MosjesSlabs.open('a'));
    await page.locator('#screen [data-do=put-up]').click();
    await expect(page.locator('#screen .mk-list h2')).toHaveText('Put up for sale');
    await expect(page.locator('#screen [data-price]')).toBeVisible();
    await page.locator('#screen [data-price]').fill('40');
    await expect(page.locator('#screen [data-youget]')).toContainText('lowest price is 50');
    await page.locator('#screen [data-price]').fill('400');
    await expect(page.locator('#screen [data-youget]')).toContainText('You get');
    await page.locator('#screen [data-days="7"]').click();
    await page.locator('#screen [data-do=list]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-listed')).toContainText('Listed for players');
    await expect(page.locator('#screen [data-do=quick]')).toHaveCount(0);
    expect((await me(page)).slabs.find((s) => s.id === 'a').listing).toBeTruthy();
    await go(page, 'slabs');
    await expect(page.locator('#screen .slab-tile .pin.sale')).toHaveCount(1);
    await page.evaluate(() => window.MosjesSlabs.open('a'));
    await expect(page.locator('#screen [data-do=feature]')).toBeDisabled();
    await expect(page.locator('#screen [data-do=put-up]')).toHaveCount(0);
    await expect(page.locator('#screen [data-do=sell]')).toHaveText('Your listing');
    await go(page, 'market');
    await expect(page.locator('#screen .mk-mine li')).toHaveCount(1);
    await page.locator('#screen [data-cancel]').click();
    await yes(page);
    expect((await me(page)).slabs.find((s) => s.id === 'a').listing).toBeUndefined();
    await expect(page.locator('#screen .mk-mine')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Daily Deals: 3, no striped outline, Buy off without the coins, one "Buy for" price each; buying one puts it in the vault', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 0; }));
    await go(page, 'market');
    await expect(page.locator('#screen [data-deal]:disabled')).toHaveCount(3);
    await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.coins = 99999; }); window.MosjesSave.changeMe((p) => { p.marketSeen = 0; }); });
    await go(page, 'dashboard');
    await go(page, 'market');
    await expect(page.locator('#screen .mk-deal')).toHaveCount(3);
    await expect(page.locator('#screen [data-deal]:enabled')).toHaveCount(3);
    expect(await page.locator('#screen .mk-deal').first().evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
    await expect(page.locator('#screen .mk-deal [data-deal]').first()).toHaveText(/^Buy for [\d.]+$/);
    await expect(page.locator('#screen .market-page')).not.toContainText(/live price|% over|% under/);
    await expect(page.locator('#screen .mk-deal .mk-price')).toHaveCount(0);   // the price once, on the button (7 Dec)
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-board-1920.png' });
    await page.locator('#screen [data-deal]').first().click();
    await yes(page);
    await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
    expect((await me(page)).slabs.length).toBe(3);
    await expect(page.locator('#screen .mk-sold')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('Sold to the Market (6 Dec): slabs friends sold stay in a list under the 3 Daily Deals; the daily refresh only swaps the deals', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(async () => { await window.MarketService.quickSell('a'); await window.MarketService.quickSell('b'); });
    await go(page, 'market');
    const dealIds = () => page.locator('#screen .mk-deals [data-deal]').evaluateAll((els) => els.map((e) => e.dataset.deal));
    await expect(page.locator('#screen .mk-deals .mk-deal')).toHaveCount(3);
    const shelf = page.locator('#screen .mk-shelf');
    await expect(shelf).toContainText('On the shelf');
    expect((await page.evaluate(() => window.MarketService.getStock())).stock[0].ownerName).toMatch(/^Trader /);   // who has it now (no longer on the row, 7 Dec)
    await expect(shelf.locator('.mk-shelf-item')).toHaveCount(2);
    await expect(shelf.locator('.mk-shelf-item').first()).toContainText('Gandoe');   // newest first: slab b (Gandoe Cloude Wizard) went in last
    await expect(shelf.locator('.mk-shelf-item').nth(1)).toContainText('Kannetje');
    const deals = await shelf.evaluate((el) => el.getBoundingClientRect().top - document.querySelector('.mk-deals').getBoundingClientRect().bottom);
    expect(deals).toBeGreaterThanOrEqual(0);   // below the Daily Deals, not inside the row
    const before = await dealIds();
    // The daily refresh: one day later at 00:00 the 3 house deals are rolled again.
    await page.locator('#mk-dev [data-dev=open]').click();
    await page.locator('#mk-dev [data-dev=mon]').click();
    await go(page, 'dashboard'); await go(page, 'market');
    await expect(page.locator('#screen .mk-deals .mk-deal')).toHaveCount(3);
    const after = await dealIds();
    expect(after.filter((id) => before.includes(id))).toEqual([]);   // all 3 deals are new
    await expect(page.locator('#screen .mk-shelf .mk-shelf-item')).toHaveCount(2);   // the sold slabs are still there
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-sold-shelf-1920.png', fullPage: true });
    // Buy one from the list.
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 99999; }));
    await go(page, 'dashboard'); await go(page, 'market');
    await page.locator('#screen .mk-shelf [data-stockbuy]').first().click();
    await yes(page);
    await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
    await expect(page.locator('#screen .mk-shelf .mk-shelf-item')).toHaveCount(1);
    expect((await me(page)).slabs.some((s) => s.cardId === 'gandoe-cloude-wizard')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Traders (7 Dec): their boosters put slabs on the shelf with their name, all at the price + a fifth', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(async () => { window.MosjesMarketConfig.npcs.boosterEveryDays = 1; window.MosjesSave.changeMe((p) => { p.coins = 999999; });
      await window.MarketService.dev.jump(24 * 3600e3); });   // a day of boosters, each trader at its own hour
    await go(page, 'market');
    const shelf = page.locator('#screen .mk-shelf');
    await expect(shelf.locator('.mk-shelf-item').first()).not.toContainText('ago');   // room to read (7 Dec): no seller, no "x min ago"
    expect((await page.evaluate(() => window.MarketService.getStock())).stock.some((x) => /^Trader /.test(x.ownerName))).toBe(true);
    expect((await page.evaluate(() => window.MarketService.getStock())).stock.length).toBeGreaterThanOrEqual(10);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-traders-1920.png', fullPage: true });
    const shown = await shelf.locator('[data-stockbuy]').first().getAttribute('data-stockbuy');   // big ones come first, only 6 show
    const item = await page.evaluate((id) => window.MarketService.getStock().then((r) => r.stock.find((x) => x.id === id)), shown);
    expect(item.price).toBe(await page.evaluate((x) => window.MosjesMarketPrices.buyFor(window.MosjesMarketWorld.price(x.cardId, x.grade, x.finish)), item));
    await page.locator('#screen .mk-shelf [data-stockbuy="' + item.id + '"]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-msg')).toContainText('Bought');
    expect((await me(page)).coins).toBe(999999 - item.price);
    expect(errors).toEqual([]);
  });

  test('Rivals (7 Dec): a 10 for sale is announced with a clock; wait too long and "while you were away" says who took it', async ({ page }) => {
    const errors = await seeded(page);
    await go(page, 'market');
    await expect(page.locator('#screen .mk-deals .mk-deal')).toHaveCount(3);
    await page.evaluate(async () => {
      window.MosjesMarketConfig.npcs.takeHours = { big: [2.5, 2.5], other: [2.5, 2.5] };
      await window.MarketService.dev.jump(60e3);
      window.MosjesSave.changeMe((p) => { p.slabs.push(Object.assign({}, p.slabs[0], { id: 'z', grade: 10 })); });
      await window.MarketService.quickSell('z');
    });
    const rival = (await page.evaluate(() => window.MarketService.getStock())).stock[0].rivalName;
    await go(page, 'dashboard');
    const banner = page.locator('#screen .mk-banner.hot');
    await expect(banner).toContainText('Grade 10 is for sale');
    await expect(banner).toContainText('👀 ' + rival.replace(/^Trader /, '') + ' · 2 h left');
    const tab = page.locator('#screen .dash-top .dnav a[href="#market"]');   // the wide Lobby: the news is a count on the menu's Market item
    await expect(tab).toHaveAttribute('title', /^\d+ new Trade offers?$/);   // the menu counts Trade offers only (8 Dec): nothing about the new slab on the shelf
    await expect(tab.locator('[data-market-news]')).toHaveText(/^\d+$/);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(1080);   // the lobby still fits the screen
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dashboard-hot-1920.png' });
    await go(page, 'market');
    await expect(page.locator('#screen .mk-shelf .mk-new')).toHaveText('New');
    await expect(page.locator('#screen .mk-shelf .mk-eye')).toContainText('👀 ' + rival.replace(/^Trader /, '') + ' · ');
    await expect(page.locator('#screen .mk-prime .mk-eye')).toContainText('👀 ' + rival.replace(/^Trader /, '') + ' · ');   // it is the Prime slab too
    await expect(page.locator('#screen .mk-away')).toHaveCount(0);   // your own quick sell is no news
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-hot-1920.png', fullPage: true });
    await go(page, 'dashboard');
    await page.evaluate(() => window.MarketService.dev.jump(3 * 3600e3));
    await go(page, 'market');
    await expect(page.locator('#screen .mk-away')).toContainText(rival + ' bought it');
    await expect(page.locator('#screen .mk-shelf')).toHaveCount(0);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-away-1920.png', fullPage: true });
    expect(errors).toEqual([]);
  });

  test('Trade offers: give / get with days left; accept swaps the slab and pays the coins', async ({ page }) => {
    const errors = await seeded(page);
    await go(page, 'market-trades');
    await expect(page.locator('#screen .mk-trade').first()).toContainText('You give');
    const n = await page.locator('#screen .mk-trade').count();
    expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(2);
    await expect(page.locator('#screen .mk-trade').first()).toContainText(' left');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/market-trade-offers-1920.png' });
    const before = await me(page);
    const o = await page.evaluate(async () => (await window.MarketService.getTradeOffers()).offers[0]);
    await page.locator('#screen [data-accept="' + o.id + '"]').click();
    await yes(page);
    await expect(page.locator('#screen .mk-msg')).toContainText('Traded');
    const p = await me(page);
    expect(p.coins).toBe(before.coins + o.coins);
    expect(p.slabs.some((s) => s.id === o.ask)).toBe(false);
    expect(p.slabs.length).toBe(2);
    expect(errors).toEqual([]);
  });

  test('no grade check on the Slab page (6 Dec); dev panel jumps time and starts Trending; the lobby shows it', async ({ page }) => {
    const errors = await seeded(page);
    await page.evaluate(() => window.MosjesSlabs.gradeCopy('gandoe-destroyer', 0));
    await expect(page.locator('#screen .seal-panel')).toBeVisible();
    await expect(page.locator('#screen .grade-check')).toHaveCount(0);
    await go(page, 'market');
    await page.locator('#mk-dev [data-dev=open]').click();
    const t0 = await page.evaluate(() => window.MarketService.now());
    await page.locator('#mk-dev [data-dev=d1]').click();
    expect(await page.evaluate(() => window.MarketService.now()) - t0).toBeGreaterThanOrEqual(24 * 3600e3);
    await page.locator('#mk-dev [data-dev-friend]').selectOption('Gandoe');
    await page.locator('#mk-dev [data-dev=trend]').click();
    await expect(page.locator('#screen .mk-banner.trend')).toContainText('Gandoe is trending');
    await go(page, 'dashboard');
    await expect(page.locator('#screen .mk-banner.trend')).toContainText('Gandoe is trending');   // the lobby banner
    await go(page, 'market');
    await page.locator('#mk-dev [data-dev=mon]').click();   // 'Next deals': the next cycle start (a day; the panel stays open across screens)
    expect(await page.evaluate(() => { const T = window.MosjesMarketTime, n = window.MarketService.now(); return n - T.dayStart(n); })).toBeLessThan(5 * 60e3);
    await go(page, 'dashboard');
    await expect(page.locator('#screen .dnav a[href="#market"]')).toHaveCount(1);
    await expect(page.locator('#screen .dash-top .dnav a[href="#market"]')).toHaveAttribute('title', /^\d+ new Trade offers?$/);   // A new day: fresh offers (the board redrew, so they are made); the hover names nothing else
    const dot = page.locator('#screen .dash-top .dnav a[href="#market"] .mk-dot');
    expect(+(await dot.textContent())).toBe(await page.evaluate(async () => (await window.MarketService.getTradeOffers()).offers.filter((o) => o.isNew).length));
    await go(page, 'market-trades');
    await expect(page.locator('#screen .mk-trades')).toBeVisible();
    await go(page, 'dashboard');
    await expect(page.locator('#screen .mk-banners')).toBeVisible();
    await page.waitForTimeout(500);   // the news arrives after the screen
    await expect(dot).toHaveCount(0);   // seen: no number
    expect(errors).toEqual([]);
  });
});

test('phone: the board, the sell sheet and trade offers fit without side scroll', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => window.MarketService.quickSell('a'));   // one slab in the "Sold to the Market" list
  for (const r of ['market', 'market-trades', 'market-history']) {
    await go(page, r);
    await page.waitForTimeout(300);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, r).toBeLessThanOrEqual(cw);
  }
  await page.evaluate(() => window.MosjesMarketSell.open('b'));
  await expect(page.locator('#screen [data-do=quick]')).toBeVisible();
  expect(errors).toEqual([]);
});
