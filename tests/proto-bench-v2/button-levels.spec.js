// Bench v2 button levels (Gandalf, 7 Dec 2026: "there's 4 red buttons, too many").
// 19 Dec 2026 ("go with B"): the main button is WHITE everywhere; at most one per screen, on the phone and on the desktop.
// Red is never a button fill any more (it reads as cancel/destroy), except a .danger tint.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs button-levels
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SCREENS = ['dashboard', 'deck', 'collection', 'store', 'packs', 'slabs', 'slabs-grade', 'market', 'market-trades', 'market-history', 'profile', 'autobattle'];

/* The labels of every visible button filled with the given colour. */
const filled = (page, rgb) => page.evaluate((c) => [...document.querySelectorAll('button, a, .btn')]
  .filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
  .filter((e) => getComputedStyle(e).backgroundColor === c)
  .map((e) => e.textContent.trim()), rgb);
const red = (page) => filled(page, 'rgb(190, 30, 44)');
const main = (page) => filled(page, 'rgb(246, 244, 251)');   /* --btn-1-bg */

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone 412', { width: 412, height: 915 }]]) {
  test(name + ': at most one white main button on every screen, and no red buttons', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize(viewport);
    await page.goto(URL);
    await page.evaluate(async () => {
      const S = window.MosjesSave;
      S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
      S.changeMe((p) => { p.coins = 90000; });
      await window.MosjesSlabs.seal('binti-sharp-tongue');
      S.changeMe((p) => {
        p.packs = { 'obby-crew': 3 };
        (p.slabVault.grading || []).forEach((g) => { g.back = Date.now() - 1000; });   // a card is back from grading
      });
    });
    const found = {}, reds = {};
    for (const route of SCREENS) {
      await page.evaluate((x) => window.Shell.showNow(x), route);
      await page.waitForTimeout(400);
      found[route] = await main(page);
      reds[route] = await red(page);
    }
    for (const [route, labels] of Object.entries(found)) expect(labels.length, route + ': ' + labels.join(' | ')).toBeLessThanOrEqual(1);
    expect(found.dashboard).toEqual(['Play']);
    expect(Object.values(reds).flat(), 'red-filled buttons').toEqual([]);
    expect(errors).toEqual([]);
  });
}
