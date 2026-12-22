// Account worth is one number everywhere (Gandalf, 14 Dec: Home said 349k, Profile 393k on a fresh load).
// Online, slab prices depend on the friends' card counts, which arrive after the first screen is drawn. Here the real
// online loader (js/market/supply-fire.js) runs against a slow stand-in for the database.
// Run: BENCH_PORT=5537 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs worth.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* A player with slabs, on a screen without a worth number, with the slow online supply loader switched in. */
async function slowMarket(page, ms = 1500) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => {
      p.coins = 142398;
      p.slabs = [{ id: 's1', cardId: 'gym', grade: 10, finish: 'holo', at: 1 }, { id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 },
        { id: 's3', cardId: 'jeffrey-strongman', grade: 9, at: 3 }];
    });
  });
  await page.goto(URL + '#collection');
  await page.reload();
  await page.evaluate((wait) => {
    const S = window.MosjesSave, later = (fn) => setTimeout(fn, wait), fns = new Set();
    S.cloud = { uid: () => 'me', api: () => null, onChange() {} };
    window.MosjesFire = {
      uid: null, stock: [], loose: [], holds: [], fns, ready: null,
      onChange(fn) { fns.add(fn); return () => fns.delete(fn); },
      changed() { setTimeout(() => fns.forEach((fn) => fn()), 20); },
      col: (name) => name,
      fs: () => ({ onSnapshot(q, ok) { later(() => ok({ docs: [{ id: 'friend', data: () => ({ counts: {} }) }] })); return () => {}; } }),
      start() {
        if (!this.ready) this.ready = new Promise((res) => later(() => { this.uid = 'me'; this.changed(); res(); }));
        return this.ready;
      }
    };
    S.mode = 'cloud';
    return new Promise((res) => {
      const el = document.createElement('script');
      el.src = 'js/market/supply-fire.js';
      el.onload = () => { S.mode = 'local'; res(); };
      document.body.appendChild(el);
    });
  }, ms);
  return errors;
}
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
/* What the Lobby's Market news does online (MarketService.getNews): it starts the market, then works out prices. */
const lobbyNews = (page) => page.evaluate(() => { window.MosjesFire.start().then(() => window.MosjesMarketPrices.worth('gym', 10, 'holo')); });
const home = (page) => page.locator('#screen .hm-worth .hm-big');
const profile = (page) => page.locator('#screen [data-k=total]');
const full = (page) => page.evaluate(() => String(window.MosjesWorth.of(window.MosjesSave.me()).total).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));

test('Home and Profile show the same worth after a fresh load', async ({ page }) => {
  const errors = await slowMarket(page);
  const early = await full(page);              // worked out before the counts are in
  await go(page, '#dashboard');
  await lobbyNews(page);
  await expect(page.locator('#screen .hm-worth')).toBeVisible();
  await page.waitForTimeout(5000);             // the counts have long arrived
  const onHome = (await home(page).innerText()).trim();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/worth-home.png' });
  await go(page, '#profile');
  await expect(profile(page)).toBeVisible();
  const onProfile = (await profile(page).innerText()).trim();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/worth-profile.png' });
  expect(await full(page)).not.toBe(early);    // the counts really change the number
  expect(onHome).toBe(onProfile);
  expect(onHome).toBe(await full(page));
  expect(errors).toEqual([]);
});

test('Home shows no half-loaded number and does not write one in the history', async ({ page }) => {
  const errors = await slowMarket(page, 2500);
  await go(page, '#dashboard');
  await lobbyNews(page);
  await expect(home(page)).toHaveText('…');
  expect(await page.evaluate(() => window.MosjesSave.me().worthLog || [])).toEqual([]);
  await expect(home(page)).not.toHaveText('…', { timeout: 15000 });
  const total = await page.evaluate(() => window.MosjesWorth.of(window.MosjesSave.me()).total);
  await expect(home(page)).toHaveText(await full(page));
  expect(await page.evaluate(() => window.MosjesSave.me().worthLog.map((x) => x[1]))).toEqual([total]);
  expect(errors).toEqual([]);
});

test('A fresh load straight on Profile fills in the numbers when they arrive', async ({ page }) => {
  const errors = await slowMarket(page, 2500);
  await go(page, '#profile');                   // nobody else starts the market here
  await expect(profile(page)).toHaveText('…');
  await expect(profile(page)).not.toHaveText('…', { timeout: 15000 });
  await expect(profile(page)).toHaveText(await full(page));
  const n = await page.evaluate(() => { const w = window.MosjesWorth.of(window.MosjesSave.me()); return { slabs: w.slabs.coins, top: w.top[0].coins, show: Math.max(...window.MosjesSave.me().slabs.map(window.MosjesWorth.slabNow)) }; });   // what the Profile shows under each slab (slabNow)
  const dot = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  await expect(page.locator('#screen .pf-stat[data-k=slabs] b')).toHaveText(dot(n.slabs));
  await expect(page.locator('#screen .pf-top li .pf-worth').first()).toHaveText(dot(n.top));
  await expect(page.locator('#screen .pf-slab-worth').filter({ hasText: dot(n.show) })).not.toHaveCount(0);   // back under the slabs (Gandalf, 19 Dec)
  expect(errors).toEqual([]);
});

test('Home shows the new worth when it is drawn again after a coin change', async ({ page }) => {
  const errors = await slowMarket(page, 300);
  await go(page, '#dashboard');
  await expect(home(page)).not.toHaveText('…', { timeout: 15000 });
  await expect(home(page)).toHaveText(await full(page));
  const before = await full(page);
  // Coins are part of the worth. A save change does not redraw Home by itself, so the next draw must show the new number.
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins -= 50; }));
  await page.evaluate(() => window.Shell.showNow('dashboard'));
  await expect.poll(() => full(page)).not.toBe(before);
  await expect(home(page)).toHaveText(await full(page));
  expect(errors).toEqual([]);
});

test('With an earlier day in the history, Home draws the line and says how much it moved', async ({ page }) => {
  const errors = await slowMarket(page, 300);
  const yesterday = await page.evaluate(() => {
    const d = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');
    window.MosjesSave.changeMe((p) => { p.worthLog = [[d, 1000]]; });
    return d;
  });
  await go(page, '#dashboard');
  await expect(home(page)).not.toHaveText('…', { timeout: 15000 });
  await expect(page.locator('#screen .hm-worth-line path')).toHaveCount(1);
  await expect(page.locator('#screen .hm-worth .hm-support')).toContainText('in 1 day');
  await expect(page.locator('#screen .hm-worth .hm-support')).not.toContainText('days');
  expect(await page.evaluate(() => window.MosjesSave.me().worthLog.map((x) => x[0])[0])).toBe(yesterday);
  expect(errors).toEqual([]);
});
