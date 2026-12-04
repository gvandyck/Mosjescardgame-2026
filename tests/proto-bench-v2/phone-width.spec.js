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
