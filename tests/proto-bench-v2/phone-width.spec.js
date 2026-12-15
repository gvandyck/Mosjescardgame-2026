// Bench v2 on a phone (Gandalf, 3 Dec 2026: "you messed up the mobile view, it's super small"):
// nothing on a screen may make the page wider than the phone, or Chrome zooms the whole page out (and stays zoomed out).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });

test('No screen on a Pixel is wider than the phone (no zoomed-out page)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Sander'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    const W = window.MosjesMarketWorld, st = W.load(), C = window.MosjesCopies;   // a Prime slab on the Market, like the live board
    st.stock.push({ id: 'prime1', cardId: 'coert-tech-savant', grade: 10, finish: 'holo', holo: true, scores: C.scoresFor(10, Math.random), cert: 90002, at: 1, inAt: 1 });
    W.save(); });
  await page.goto(URL + '#dashboard');
  await page.reload();
  const list = ['dashboard', 'collection', 'deck', 'store', 'packs', 'slabs', 'market', 'market-trades', 'market-history', 'autobattle', 'auto-fight'];
  const bad = [];
  for (const n of list) {
    if (n === 'login' || n === 'starter' || n === 'game') continue;
    if (n === 'auto-fight') await page.locator('#screen .ab-opp').first().click();   // an Auto battle on the board
    else await page.evaluate((x) => window.Shell.showNow(x), n);
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      return { route: window.Shell.current(), page: document.documentElement.scrollWidth, screen: w, inner: window.innerWidth,
        culprits: [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > w + 1)
          .slice(0, 4).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right)) };
    });
    if (r.page > r.screen || r.inner !== 412) bad.push(r.route + ': ' + r.culprits.join(' | '));
  }
  expect(bad).toEqual([]);
});

test('The bottom menu is on every screen, with the right tab lit, and covers nothing (Gandalf, 4 Dec)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer'); });
  await page.goto(URL + '#dashboard');
  await page.reload();
  const TAB = { dashboard: 'Home', autobattle: 'Home', deck: 'Decks', collection: 'Collection', store: 'Shop', slabs: 'Vault', market: 'Market', 'market-trades': 'Market', 'market-history': 'Market' };
  for (const [route, tab] of Object.entries(TAB)) {
    await page.evaluate((x) => window.Shell.showNow(x), route);
    await page.waitForTimeout(500);
    const nav = page.locator('nav.dnav:visible');
    await expect(nav, route).toHaveCount(1);
    await expect(nav.locator('.dnav-i.here'), route).toHaveText(tab);
    const r = await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      const navTop = document.querySelector('nav.dnav:not([hidden])').getBoundingClientRect().top;
      const page = document.querySelector('#screen > .shell-page');
      const kids = [...page.querySelectorAll('*')].filter((e) => e.offsetParent && getComputedStyle(e).position !== 'fixed' && !e.closest('.dnav, .coll-side') && !e.closest('details:not([open]) > :not(summary)'));   // folded parts take no room
      const bottom = Math.max(...kids.map((e) => e.getBoundingClientRect().bottom));
      const drawer = document.querySelector('.deck-mode .coll-side');
      return { navTop, bottom, drawerBottom: drawer ? drawer.getBoundingClientRect().bottom : null };
    });
    expect(r.bottom, route + ': the end of the page is behind the menu').toBeLessThanOrEqual(r.navTop + 1);
    if (r.drawerBottom !== null) expect(r.drawerBottom, 'the deck drawer sits above the menu').toBeLessThanOrEqual(r.navTop + 1);
  }
  // Nothing that sticks to the bottom of a screen hides under the menu (the Seal & grade panel, the deck drawer)
  for (const route of ['slabs-grade', 'deck']) {
    await page.evaluate((x) => window.Shell.showNow(x), route);
    await page.waitForTimeout(400);
    const under = await page.evaluate(() => {
      const top = document.querySelector('nav.dnav:not([hidden])').getBoundingClientRect().top;
      return [...document.querySelectorAll('#screen *')].filter((e) => ['sticky', 'fixed'].includes(getComputedStyle(e).position) && !e.closest('.dnav'))
        .filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > top + 1 && r.top < innerHeight; }).map((e) => e.className);
    });
    expect(under, route).toEqual([]);
  }
  // The game's address with no game running goes Home since 14 Dec (no start screen), with the menu
  await page.evaluate(() => window.Shell.showNow('game'));
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await expect(page.locator('nav.dnav:visible')).toHaveCount(1);
});

test('No menu on the board, and it is back after the battle: Vs bot and Auto battle, 412 and 360 wide', async ({ page }) => {
  await gandalf(page);
  const nav = page.locator('nav.dnav:visible');
  const onBoard = async (what) => {
    await expect.poll(() => page.evaluate(() => window.Shell.current() + ' ' + !!window.UI.st.g), what).toBe('game true');
    await expect(page.locator('#app'), what).toBeVisible();
    await expect(nav, what).toHaveCount(0);
    expect(await page.evaluate(() => document.body.classList.contains('has-nav')), what + ': no room kept for a menu').toBe(false);
    if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/' + what.replace(/ /g, '-') + '.png' }); }
  };
  for (const width of [412, 360]) {
    await page.setViewportSize({ width, height: width === 412 ? 915 : 740 });
    await page.locator('#screen [data-do=bot]').click();
    await onBoard('bot game ' + width);
    await page.evaluate(() => window.UI.toDashboard());
    await expect(nav).toHaveCount(1);
    await page.locator('#screen [data-do=auto]').click();
    await expect(page.locator('#screen .ab-opp').first()).toBeVisible();
    await expect(nav, 'picking an opponent').toHaveCount(1);
    await page.locator('#screen .ab-opp').first().click();
    await onBoard('auto battle ' + width);
    await page.evaluate(() => window.UI.toDashboard());
    await expect(nav).toHaveCount(1);
  }
});

async function gandalf(page) {
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    S.changeMe((p) => { p.coins = 2000; }); return window.MosjesSlabs.seal('binti-sharp-tongue'); });
  await page.goto(URL + '#dashboard');
  await page.reload();
}
const tall = (loc) => loc.evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));

test('One header on every screen: ‹ back · the whole title · coins, nothing else on the phone (Gandalf, 4 Dec)', async ({ page }) => {
  await gandalf(page);
  for (const route of ['collection', 'deck', 'store', 'packs', 'slabs', 'slabs-grade', 'slab', 'market', 'market-trades', 'market-history', 'autobattle']) {
    if (route === 'slab') await page.evaluate(() => window.MosjesSlabs.open(window.MosjesSave.me().slabs[0].id));
    else await page.evaluate((x) => window.Shell.showNow(x), route);
    await expect(page.locator('#screen header.app-head'), route).toHaveCount(1);
    const r = await page.evaluate(() => {
      const hd = document.querySelector('#screen header.app-head'), back = hd.querySelector('.app-back'), h1 = hd.querySelector('.app-title');
      const b = back.getBoundingClientRect();
      const others = [...hd.querySelectorAll('button, a')].filter((e) => e !== back && e.offsetParent).map((e) => e.textContent);
      return { w: b.width, h: b.height, label: back.getAttribute('aria-label'), cut: h1.scrollWidth > h1.clientWidth + 1, title: h1.textContent,
        right: hd.querySelector('.app-head-r').textContent.trim(), others };
    });
    expect(r.w, route).toBeGreaterThanOrEqual(44);
    expect(r.h, route).toBeGreaterThanOrEqual(44);
    expect(r.label, route).toMatch(/^Back to /);
    expect(r.label, route).not.toMatch(/dashboard|Lobby/i);
    expect(r.cut, route + ': "' + r.title + '" is cut off').toBe(false);
    expect(r.right, route).not.toBe('');
    expect(r.others, route + ': no extra buttons in the bar').toEqual([]);
  }
  // Back from a screen goes Home; from a page inside a section, back to that section
  await page.evaluate(() => window.Shell.showNow('market-trades'));
  await page.locator('#screen .app-back').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('market');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  // The home screen is called Home (Gandalf, 7 Dec; was Play): no "Dashboard" or "Lobby" on any button or link
  for (const route of ['collection', 'deck', 'packs', 'autobattle']) {
    await page.evaluate((x) => window.Shell.showNow(x), route);
    await page.waitForTimeout(300);
    const words = await page.evaluate(() => [...document.querySelectorAll('#screen button, #screen a, #app-nav a')].map((e) => e.textContent + ' ' + (e.getAttribute('aria-label') || '')).join(' | '));
    expect(words, route).not.toMatch(/dashboard|lobby/i);
  }
});

test('Deck page: the drawer starts folded above the menu with a clear Show, opens with a clear Hide, 44px taps (Gandalf, 4 Dec)', async ({ page }) => {
  await gandalf(page);
  await page.evaluate(() => window.Shell.showNow('deck'));
  const panel = page.locator('.deck-panel');
  await expect(panel).not.toHaveAttribute('open', '');
  const folded = await page.evaluate(() => {
    const p = document.querySelector('.deck-panel').getBoundingClientRect(), nav = document.querySelector('#app-nav nav.dnav').getBoundingClientRect();
    return { h: p.height, bottom: p.bottom, navTop: nav.top };
  });
  expect(folded.h, 'a bar, not a big sheet').toBeLessThan(90);
  expect(folded.bottom).toBeLessThanOrEqual(folded.navTop + 1);
  await expect(panel.locator('summary')).toContainText('Your deck');
  await expect(panel.locator('summary')).toContainText(/\d+ cards/);
  await expect(panel.locator('.dp-show')).toBeVisible();
  await expect(panel.locator('.dp-show')).toHaveText(/Show/);
  expect((await tall(panel.locator('.dp-tog')))[0][1]).toBeGreaterThanOrEqual(44);
  // Open: Hide shows, the list is there, every row and −/+ is at least 44px
  await panel.locator('summary').click();
  await expect(panel).toHaveAttribute('open', '');
  await expect(panel.locator('.dp-hide')).toBeVisible();
  await expect(panel.locator('.dp-show')).toBeHidden();
  for (const [w, h] of await tall(panel.locator('.dr-btn'))) { expect(w).toBeGreaterThanOrEqual(44); expect(h).toBeGreaterThanOrEqual(44); }
  for (const [, h] of await tall(panel.locator('.dr-card'))) expect(h).toBeGreaterThanOrEqual(44);
  for (const [w, h] of await tall(page.locator('.deck-ctl button'))) { expect(w).toBeGreaterThanOrEqual(44); expect(h).toBeGreaterThanOrEqual(44); }
  // + and − keep it open; Hide folds it again
  const n = await page.evaluate(() => window.MosjesDeck.size(window.MosjesSave.me()));
  await panel.locator('[data-deck-rm]').first().click();
  await expect(page.locator('.deck-panel')).toHaveAttribute('open', '');
  await expect(page.locator('[data-n=deck-size]')).toHaveText((n - 1) + ' cards');
  await page.locator('.deck-panel .dp-tog').click();
  await expect(page.locator('.deck-panel')).not.toHaveAttribute('open', '');
  // Done is there, outside the header, and does not cut the title
  await expect(page.locator('#screen .head-act [data-do=done]')).toBeVisible();
  await page.locator('#screen .head-act [data-do=done]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  // Next visit: folded again
  await page.evaluate(() => window.Shell.showNow('deck'));
  await expect(page.locator('.deck-panel')).not.toHaveAttribute('open', '');
});

test('Market on a phone: 4 on the shelf, the 3 deals in one row you swipe, with a slice of the third (Gandalf, 15 Dec)', async ({ page }) => {
  await gandalf(page);
  for (const width of [412, 360]) {
    await page.setViewportSize({ width, height: width === 412 ? 915 : 740 });
    await page.evaluate(() => window.Shell.showNow('market'));
    const deals = page.locator('#screen .mk-deal'), row = page.locator('#screen .mk-deal-row');
    await expect(deals).toHaveCount(3);
    const third = await deals.nth(2).boundingBox();
    expect(width - third.x, 'a slice of the third deal shows').toBeGreaterThanOrEqual(28);
    expect(third.x + third.width, 'the row goes on').toBeGreaterThan(width);
    for (const t of await deals.evaluateAll((l) => l.map((d) => [...d.querySelectorAll('.mk-deal-t b, .mk-deal-t small, .btn')].every((e) => e.scrollWidth <= e.clientWidth + 1)))) expect(t, 'no cut text').toBe(true);
    // a finger swipes the row, not the page
    await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const b = await row.boundingBox(), y = Math.round(b.y + b.height / 2), cdp = await page.context().newCDPSession(page);
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y }] });
    await touch('touchStart', width - 40);
    for (let x = width - 60; x > 20; x -= 20) await touch('touchMove', x);
    await touch('touchEnd', null);
    await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeGreaterThan(80);
    expect(await page.evaluate(() => [window.scrollX, document.documentElement.scrollWidth])).toEqual([0, width]);
    // the keyboard reaches every deal
    await row.evaluate((e) => { e.scrollLeft = 0; });
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 999999; }));
    await page.evaluate(() => { window.Shell.showNow('market'); });
    await expect(page.locator('#screen .mk-deal .btn:enabled')).toHaveCount(3);
    await deals.nth(0).locator('button').first().focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
    await expect(deals.nth(2).locator('.btn')).toBeFocused();
    await expect.poll(async () => { const r = await deals.nth(2).locator('.btn').boundingBox(); return r.x >= 0 && r.x + r.width <= width; }).toBe(true);
    // the shelf: 4, then Show all
    const all = page.locator('#screen .mk-shelf [data-shelf]').first();
    await expect(page.locator('#screen .mk-shelf-item')).toHaveCount(4);
    const n = +(await all.textContent()).replace(/\D/g, '');
    await all.click();
    await expect(page.locator('#screen .mk-shelf-item')).toHaveCount(n);
    // nobody sells: the button beside the text
    const none = page.locator('#screen .mk-players-none');
    const [p, btn] = [await none.locator('p').boundingBox(), await none.locator('.btn').boundingBox()];
    expect(btn.x).toBeGreaterThanOrEqual(p.x + p.width);
    await page.evaluate(() => window.Shell.showNow('dashboard'));
  }
});

test('Long pages are shorter and taps are 44px: Market, Collection, Shop, slab page, Lobby (Gandalf, 4 Dec)', async ({ page }) => {
  await gandalf(page);
  // Market: the first cards, then Show all; the filters folded; tabs 44px
  await page.evaluate(() => window.Shell.showNow('market'));
  await expect(page.locator('#screen .mk-tile').first()).toBeVisible();
  expect(await page.locator('#screen .mk-tile').count()).toBeLessThanOrEqual(12);
  await expect(page.locator('#screen .mk-fold')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(5100);   // about 4400 px since 15 Dec (the deals in one row, 4 on the shelf)
  for (const [, h] of await tall(page.locator('#screen .mk-tabs .chip'))) expect(h).toBeGreaterThanOrEqual(44);
  await page.locator('#screen [data-all]').click();
  await expect(page.locator('#screen .mk-tile')).toHaveCount(await page.evaluate(() => window.MOSJES_DECK.cards.length));
  await page.evaluate(() => window.Shell.showNow('market-history'));
  await expect(page.locator('#screen .mk-tabs.sub .chip').first()).toBeVisible();
  for (const [, h] of await tall(page.locator('#screen .mk-tabs .chip'))) expect(h).toBeGreaterThanOrEqual(44);
  // Collection: your cards come before the Slab Vault
  await page.evaluate(() => window.Shell.showNow('collection'));
  const order = await page.evaluate(() => ({ grid: document.querySelector('.coll-grid').getBoundingClientRect().top, vault: document.querySelector('.vault').getBoundingClientRect().top }));
  expect(order.grid).toBeLessThan(order.vault);
  expect(order.grid, 'the grid starts on the first screen').toBeLessThan(915);
  // Shop: the list of card names is hidden since 9 Dec (players stay surprised)
  await page.evaluate(() => window.Shell.showNow('store'));
  await expect(page.locator('#screen .booster').first()).toBeVisible();
  await expect(page.locator('#screen .inside')).toHaveCount(0);
  // A slab’s page: the seven buttons (showcase, sell, put up for sale, put up for trade, Slab Studio, how grading works, zoom) one under the other, each on one line
  await page.evaluate(() => window.MosjesSlabs.open(window.MosjesSave.me().slabs[0].id));
  const btns = await page.locator('#screen .detail-actions .btn').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { t: r.top, h: r.height, one: e.scrollWidth <= e.clientWidth + 1 }; }));
  expect(btns.length).toBe(7);
  btns.forEach((b, i) => { expect(b.h).toBeLessThan(64); expect(b.h).toBeGreaterThanOrEqual(44); expect(b.one).toBe(true); if (i) expect(b.t).toBeGreaterThan(btns[i - 1].t + 40); });
  // The Lobby's Market and Shop panels: one way in each (7 Dec: no second link in the heading), a 44px tap
  await page.evaluate(() => window.Shell.showNow('dashboard'));
  await expect(page.locator('#screen .dpanel-hd a')).toHaveCount(0);
  const open = await tall(page.locator('#screen .dmarket .dmarket-go'));
  expect(open[0][0]).toBeGreaterThanOrEqual(44);
  expect(open[0][1]).toBeGreaterThanOrEqual(44);
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Desktop has the menu in a top bar on every screen (7 Dec), no bottom bar', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer'); });
    await page.goto(URL + '#dashboard');
    await page.reload();
    await expect(page.locator('.dash-top nav.dnav')).toBeVisible();
    await page.evaluate(() => window.Shell.showNow('collection'));
    await expect(page.locator('#app-nav .dash-top nav.dnav')).toBeVisible();
    expect(await page.locator('#app-nav nav.dnav').evaluate((e) => getComputedStyle(e).position)).toBe('static');
    // The Collection keeps Edit deck in its header (the Shop is in the menu); the deck column is always open
    await expect(page.locator('#screen .app-head [data-do=deck]')).toBeVisible();
    await expect(page.locator('#screen .app-head [data-do=store]')).toHaveCount(0);
    await page.evaluate(() => window.Shell.showNow('deck'));
    await expect(page.locator('.deck-panel')).toHaveAttribute('open', '');
    await expect(page.locator('.deck-panel .dp-tog')).toBeHidden();
    await expect(page.locator('.deck-list')).toBeVisible();
  });
});

test('Clean pages: the explainer texts Gandalf crossed out stay gone (5 Dec)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer'); });
  await page.goto(URL + '#dashboard');
  await page.reload();
  const GONE = ['Earn coins by winning battles', 'Cards come out lowest first', 'Drag along the top', 'Play: pick a mode', 'The bot plays both sides',
    'Tap + to add a card', 'first come, first served', 'Every copy already has a secret grade',
    // 7 Dec: "remove all explanatory texts"
    'Mostly 10 to 50 coins', 'free spin', 'Live slab prices', 'free pack every week', 'best slab for sale', 'before a rival does', 'Dashed outline',
    'Open them now or later', 'can be shiny', 'Pick a card to send off', 'Loose cards count at', 'Every day the Market makes'];
  for (const n of ['dashboard', 'autobattle', 'deck', 'collection', 'store', 'slabs', 'slabs-grade', 'market', 'market-trades', 'profile']) {
    await page.evaluate((x) => window.Shell.showNow(x), n);
    await page.waitForTimeout(300);
    const text = await page.locator('#screen').innerText();
    for (const g of GONE) expect(text, n + ' still says "' + g + '"').not.toContain(g);
  }
});
