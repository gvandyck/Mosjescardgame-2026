// Bench v2 screen 2: the Dashboard (Lobby, Midnight Glass). Phone (Pixel 8 Pro, 412 px) and desktop 1920x1080.
// Run: BENCH_PORT=5521 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs dashboard
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;
const PIXEL = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true };

async function loggedIn(page, name = 'Gandalf') {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((n) => { window.MosjesSave.reset(); window.MosjesSave.create(n); window.MosjesCollection.giveStarter('sterke-jongens'); }, name);
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect.poll(() => route(page)).toBe('dashboard');
  return errors;
}
/* Click Vs bot and return the first hash it asks for. */
async function botTarget(page) {
  await page.evaluate(() => { window.__hashes = []; addEventListener('hashchange', (e) => window.__hashes.push(new URL(e.newURL).hash), { once: true }); });
  await page.locator('#screen [data-do=bot]').click();
  await expect.poll(() => page.evaluate(() => window.__hashes.length)).toBeGreaterThan(0);
  return page.evaluate(() => window.__hashes[0]);
}
const route = (page) => page.evaluate(() => window.Shell.current());
const k = (page, key) => page.locator('#screen [data-k=' + key + ']');
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
/* Some saved progress, as other screens would write it (only deck.json card ids). */
async function fillSave(page) {
  await page.evaluate(() => window.MosjesSave.changeMe((p) => {
    p.coins = 1250;
    p.collection = { 'jeffrey-strongman': 2, 'kannetje-melk': 1, gym: 1, 'binti-sharp-tongue': 0 };
    p.packs = { daily: 1, booster: 2 };
    p.slabs = [{ id: 's1', cardId: 'gym', grade: 8, at: 1 }, { id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }];
    p.stats = { games: 3, wins: 2, losses: 1 };
  }));
  await page.reload();
  await expect.poll(() => route(page)).toBe('dashboard');
}

test.describe('Phone (Pixel 8 Pro)', () => {
  test.use(PIXEL);

  test('A new player sees zeros, coming soon, and the bottom nav; nothing is made up', async ({ page }) => {
    const errors = await loggedIn(page);
    await expect(page.locator('#screen .dash-hero h2')).toHaveText('Hi, Gandalf');
    await expect(page.locator('#screen .hero-big')).toHaveText('Klaar voor de strijd?');
    // Start coins come from save.js (500 since 29 Nov); the dashboard only shows what the save holds.
    const start = await page.evaluate(() => window.MosjesSave.me().coins);
    await expect(k(page, 'coins')).toHaveText(String(start).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
    await expect(k(page, 'collection')).toHaveText('19 / 152 cards'); // Sterke Jongens (152-card set now; was 20 / 150 on 2 Dec)
    await expect(k(page, 'slabs')).toHaveText('No slabs yet');
    await expect(k(page, 'packs')).toHaveText('No packs to open yet');
    await expect(k(page, 'record')).toHaveText('No games played yet');
    // Daily goals made way for the Daily spin (Gandalf, 4 Dec): a new player can spin today (tests: daily-wheel.spec.js).
    await expect(page.locator('#screen .dgoals [data-wheel=ready] [data-wheel-spin]')).toBeVisible();
    // The nav sits along the bottom of the screen, always visible.
    const nav = await page.locator('#screen .dnav').boundingBox();
    expect(nav.y + nav.height).toBeCloseTo(915, 0);
    await expect(page.locator('#screen .dnav-i')).toHaveCount(6);   // + Market (Slab Market, 2 Dec)
    await expect(page.locator('#screen .dnav-i.here')).toHaveText('Home');
    for (const b of await page.locator('#screen .btn, #screen .dnav-i, #screen a').all()) {
      if (!(await b.isVisible())) continue;
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await noSideScroll(page);
    // The last block isn't hidden behind the bottom nav when scrolled to the end.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const last = await page.locator('#screen .dslab').boundingBox();
    expect(last.y + last.height).toBeLessThanOrEqual((await page.locator('#screen .dnav').boundingBox()).y);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dash2-phone-new.png', fullPage: true });
    expect(errors).toEqual([]);
  });

  test('Saved progress shows up and survives a reload', async ({ page }) => {
    const errors = await loggedIn(page);
    await fillSave(page);
    await expect(k(page, 'coins')).toHaveText('1.250');
    await expect(k(page, 'collection')).toHaveText('3 / 152 cards');
    await expect(k(page, 'slabs')).toHaveText('2 slabs');
    await expect(k(page, 'latest')).toHaveText('Kannetje Melk · Grade 10');
    await expect(k(page, 'packs')).toHaveText('3 packs');
    await expect(k(page, 'record')).toHaveText('2 wins · 1 loss');
    await page.reload();
    await expect(k(page, 'coins')).toHaveText('1.250');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dash2-phone.png' });
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });

  test('Every link goes where it says; three play buttons; Play opens the friend screen, Vs bot starts; Switch player goes to Login', async ({ page }) => {
    const errors = await loggedIn(page);
    await fillSave(page);
    for (const [sel, to] of [['.dnav a[href="#collection"]', 'collection'], ['.dnav a[href="#store"]', 'store'], ['.dnav a[href="#slabs"]', 'slabs'],
      ['[data-tile=collection]', 'collection'], ['[data-tile=slabs]', 'slabs'], ['.dnav a[href="#deck"]', 'deck'], ['[data-tile=decks]', 'deck'], ['.dshop-go', 'store'], ['.dpacks a', 'packs'], ['.dslab', 'slabs'], ['.dnav a[href="#market"]', 'market'], ['.dmarket-go', 'market']]) {
      await page.locator('#screen ' + sel).click();
      await expect.poll(() => route(page)).toBe(to);
      await page.goBack();
      await expect.poll(() => route(page)).toBe('dashboard');
    }
    // Decks is live since the deck-builder (2 Dec): the nav link and the tile open #deck.
    await expect(page.locator('#screen .dnav .soon')).toHaveCount(0);
    // Three buttons on the Battle panel (Gandalf, 14 Dec); Edit deck is the menu's Decks, the packs a count on Shop.
    await expect(page.locator('#screen .hero-btns .btn')).toHaveText(['Play', 'Vs bot', 'Auto battle']);
    await expect(page.locator('#screen .dnav a[href="#store"] .nav-packs')).toHaveText('3');
    // Play = another player, live: the friend screen. On a save without sign-in it says it needs the online game.
    await page.locator('#screen [data-do=play]').click();
    await expect.poll(() => route(page)).toBe('play');
    await expect(page.locator('#screen .live')).toContainText('needs the online game');
    await page.goBack();
    await expect.poll(() => route(page)).toBe('dashboard');
    // fillSave left a deck without a Mosje: Vs bot says why instead of starting (deck-builder, 2 Dec). Add one, then it plays.
    await page.locator('#screen [data-do=bot]').click();
    await expect(page.locator('#screen .deck-note')).toContainText('Add at least 1 Mosje.');
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { window.MosjesCopies.add(p, 'ming-natural', 'normal'); window.MosjesDeck.ensure(p); window.MosjesDeck.add(p, 'ming-natural'); }));
    // Vs bot → #game/bot, which starts Player vs Bot straight away (screen 4, merged 29 Nov). Then home again.
    expect(await botTarget(page)).toBe('#game/bot');
    await expect.poll(() => route(page)).toBe('game');
    await expect.poll(() => page.evaluate(() => window.__bench.st.mode + ':' + !!window.__bench.st.g)).toBe('bot:true');
    await page.evaluate(() => window.Shell.go('dashboard'));
    await expect.poll(() => route(page)).toBe('dashboard');
    await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
    await page.locator('#screen [data-do=switch]').click();
    await expect.poll(() => route(page)).toBe('login');
    await expect(page.locator('#screen .profile')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
});

test.describe('Phone 390: the pack count on Shop', () => {
  test.use({ ...PIXEL, viewport: { width: 390, height: 844 } });
  test('follows your packs on every screen; Shop opens them; the Daily challenge bar starts Vs bot', async ({ page }) => {
    const errors = await loggedIn(page);
    const badge = page.locator('.dnav a[href="#store"] .nav-packs');
    await expect(badge).toHaveCount(0);
    await fillSave(page);
    await expect(badge).toHaveText('3');
    await page.locator('#screen .dnav a[href="#store"]').click();
    await expect(badge).toHaveText('3');
    await expect(page.locator('#screen .mypacks')).toContainText('3 unopened packs');
    await expect(page.locator('#screen .mypacks [data-do=open]')).toBeInViewport();
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs = { booster: 34 }; }));
    await page.evaluate(() => window.Shell.showNow('store'));
    await expect(badge).toHaveText('34');
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-phone-390.png' });
    await page.evaluate(() => window.Shell.go('dashboard'));
    await expect(badge).toHaveText('34');
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/home-phone-390.png' });
    // A deck without a Mosje: the challenge bar warns like the button does; with one it starts the game.
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { const D = window.MosjesDeck; window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').forEach((c) => { while (D.removeOne(p, c.id)); }); }));
    await page.locator('#screen [data-challenge]').click();
    await expect(page.locator('#screen .deck-note')).toContainText('Add at least 1 Mosje.');
    expect(await route(page)).toBe('dashboard');
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { window.MosjesCopies.add(p, 'ming-natural', 'normal'); window.MosjesDeck.ensure(p); window.MosjesDeck.add(p, 'ming-natural'); p.packs = {}; }));
    await page.locator('#screen [data-challenge]').click();
    await expect.poll(() => page.evaluate(() => window.__bench.st.mode + ':' + !!window.__bench.st.g)).toBe('bot:true');
    expect(errors).toEqual([]);
  });
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('Lobby layout (the simpler homepage, 7 Dec): nav in the top bar, hero + account worth left, one slab in glory + the daily spin right, fits the screen', async ({ page }) => {
    const errors = await loggedIn(page, 'Gandalf van Dyck');
    await fillSave(page);
    const top = await page.locator('#screen .dash-top').boundingBox();
    const nav = await page.locator('#screen .dnav').boundingBox();
    expect(nav.y).toBeGreaterThanOrEqual(top.y);
    expect(nav.y + nav.height).toBeLessThanOrEqual(top.y + top.height);
    await expect(page.locator('#screen .dash-logo')).toBeVisible();
    await expect(page.locator('#screen .hm-btns .btn')).toHaveText(['Play', 'Vs bot', 'Auto battle']);
    await expect(page.locator('#screen .dnav a[href="#store"] .nav-packs')).toHaveText('3');
    await expect(page.locator('#screen a.dash-logo')).toHaveAttribute('href', '#dashboard');   // the logo goes Home (7 Dec)
    const hero = await page.locator('#screen .hm-hero').boundingBox(), glory = await page.locator('#screen .hm-show').boundingBox();
    expect(glory.x).toBeGreaterThan(hero.x + hero.width);
    await expect(page.locator('#screen .hm-slab + *')).toHaveCount(0);   // no coin value under the slab (Gandalf, 8 Dec)
    const worth = await page.locator('#screen .hm-worth').boundingBox(), wheel = await page.locator('#screen [data-wheel-box]').boundingBox();
    expect(worth.y).toBeGreaterThan(hero.y + hero.height);   // the account worth line under the Battle panel
    expect(wheel.y).toBeGreaterThan(glory.y + glory.height);   // the wheel under the slab
    await expect(page.locator('#screen .dmarket, #screen .dshop, #screen .dtiles')).toHaveCount(0);   // Market and Shop are in the top menu
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size).toEqual([1920, 1080]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dash2-desktop.png' });
    await page.locator('#screen .dnav a[href="#store"]').click();
    await expect.poll(() => route(page)).toBe('store');
    await page.goBack();
    expect(await botTarget(page)).toBe('#game/bot');
    expect(errors).toEqual([]);
  });

  // The Market's news is random; on 7 Dec two banners under each other made the Lobby 1099 px tall now and then.
  test('The Lobby still fits the screen with the Daily challenge and both Market banners at once', async ({ page }) => {
    const errors = await loggedIn(page, 'Gandalf van Dyck');
    await fillSave(page);
    await page.evaluate(() => {
      const U = window.MosjesMarketUI;
      const longest = window.MOSJES_DECK.cards.map((c) => c.id).sort((a, b) => U.cardName(b).length - U.cardName(a).length)[0];
      window.MarketService.getNews = async () => ({
        now: 0, fresh: 12, sold: 3, newDeals: 3, newOffers: 2,
        hot: [{ cardId: longest, grade: 10, finish: 'confetti', price: 38610, ownerName: 'Trader Sem', rivalName: 'Trader Max', takeAt: 36e6 }],
        trending: { friend: 'Michelle', ends: 108e5 }
      });
      window.Shell.go('store');
    });
    await expect.poll(() => route(page)).toBe('store');
    await page.evaluate(() => window.Shell.go('dashboard'));
    await expect(page.locator('#screen .hm-chal')).toHaveCount(1);   // desktop Home: the Daily challenge card (22 Dec); no Market bars up top
    await page.evaluate(() => document.fonts.ready);
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dash2-banners.png', fullPage: true });
    expect(size).toEqual([1920, 1080]);
    expect(errors).toEqual([]);
  });
});

// Gandalf, 15 Dec 2026: "Count everything": own games and Auto battles are one record, on Home and on the Profile.
for (const [name, opt] of [['phone', PIXEL], ['desktop', { viewport: { width: 1920, height: 1080 } }]]) {
  test.describe('Win record, ' + name, () => {
    test.use(opt);
    test('Home and the Profile add the Auto battles', async ({ page }) => {
      const errors = await loggedIn(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.stats = { games: 1, wins: 0, losses: 1, auto: { wins: 29, losses: 13, draws: 0 } }; }));
      await page.reload();
      await expect(k(page, 'record')).toHaveText('29 wins · 14 losses');
      if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/record-home-' + name + '.png' }); }
      await page.goto(URL + '#profile');
      await expect(page.locator('#screen .pf-fact[data-k=record] b')).toHaveText('29 wins · 14 losses');
      if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/record-profile-' + name + '.png' }); }
      await noSideScroll(page);
      expect(errors).toEqual([]);
    });
  });
}
