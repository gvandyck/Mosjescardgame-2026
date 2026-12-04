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
  const TAB = { dashboard: 'Play', autobattle: 'Play', deck: 'Decks', collection: 'Collection', store: 'Shop', slabs: 'Vault', market: 'Market', 'market-trades': 'Market', 'market-history': 'Market' };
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
      const kids = [...page.querySelectorAll('*')].filter((e) => e.offsetParent && getComputedStyle(e).position !== 'fixed' && !e.closest('.dnav, .coll-side'));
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
  await page.evaluate(() => window.Shell.showNow('game'));
  await expect(page.locator('nav.dnav:visible')).toHaveCount(0);   // never on the board
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Desktop keeps the Lobby menu in its top bar; other screens show no bottom bar', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer'); });
    await page.goto(URL + '#dashboard');
    await page.reload();
    await expect(page.locator('.dash-top nav.dnav')).toBeVisible();
    await page.evaluate(() => window.Shell.showNow('collection'));
    await expect(page.locator('#app-nav nav.dnav')).toBeHidden();
  });
});
