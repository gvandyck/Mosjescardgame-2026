// Gandalf, 8 Dec 2026: every slab has its own cert, and every grade 10 gets a "No." per card
// (docs/proto-bench-v2/FIX-slab-numbers-8-dec-2026.md).
// Run: BENCH_PORT=5547 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'slab-numbers\.spec'
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* A new player on this device grades one Kannetje Melk 10 in `finish`, with the game's own send → reveal. */
async function gradeTen(page, name, finish) {
  return page.evaluate(async ([name, finish]) => {
    const S = window.MosjesSave, C = window.MosjesCopies, id = 'kannetje-melk';
    if (!S.me()) { S.create(name); S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); }
    S.changeMe((p) => {
      p.coins = 10000;
      C.add(p, id, finish);
      const list = p.copies[id];
      list[list.length - 1].scores = C.scoresFor(10, Math.random);
    });
    const r = window.MosjesSlabs.send(id, S.me().copies[id].length - 1);
    const sent = (await r).sent;
    window.MosjesSlabs.rush(sent.id);
    return window.MosjesSlabs.reveal(sent.id);
  }, [name, finish]);
}

test('one player\'s second slab gets a new cert', async ({ page }) => {
  await page.goto(URL);
  const certs = [];
  for (let i = 0; i < 3; i++) certs.push((await gradeTen(page, 'Gandalf', 'normal')).cert);
  expect(new Set(certs).size).toBe(3);
});

// ?local: the players are the profiles on one device, and they share that device's market. Two real accounts: cloud/slab-numbers.spec.js.
test('two players never get the same cert', async ({ page }) => {
  await page.goto(URL);
  const certs = [];
  for (const name of ['Gandalf', 'Coert']) {
    await page.evaluate(() => window.MosjesSave.logout());
    certs.push((await gradeTen(page, name, 'normal')).cert);
  }
  expect(certs[0]).not.toBe(certs[1]);
});

test('two Normal 10s of one card are No. 1 and No. 2', async ({ page }) => {
  await page.goto(URL);
  const first = await gradeTen(page, 'Gandalf', 'normal');
  const second = await gradeTen(page, 'Gandalf', 'normal');
  expect([first.grade, second.grade]).toEqual([10, 10]);
  await page.evaluate(() => window.Shell.go('slabs'));
  if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/slab-numbers-normal-1920.png' }); }
  expect([first.topper?.no, second.topper?.no]).toEqual([1, 2]);
});

test('the third Normal 10 is No. 3; the Holo 10 of that card has its own No. 1', async ({ page }) => {
  await page.goto(URL);
  const nos = [];
  for (const finish of ['normal', 'normal', 'normal', 'holo']) nos.push((await gradeTen(page, 'Gandalf', finish)).topper?.no);
  expect(nos).toEqual([1, 2, 3, 1]);
});

test('one counter for everything: graded, a Daily Deal, graded again', async ({ page }) => {
  await page.goto(URL);
  const first = await gradeTen(page, 'Gandalf', 'normal');
  const deal = await page.evaluate(async () => {
    const { deals } = await window.MarketService.getWeeklyDeals();
    return (await window.MarketService.buyDeal(deals[0].id)).slab;
  });
  const last = await gradeTen(page, 'Gandalf', 'normal');
  // strictly rising (the traders' boosters draw from the same counter, so not back to back)
  expect(deal.cert).toBeGreaterThan(first.cert);
  expect(last.cert).toBeGreaterThan(deal.cert);
});

test('a Normal 10 Daily Deal gets the next No., and keeps it when undone and bought again', async ({ page }) => {
  await page.goto(URL);
  await gradeTen(page, 'Gandalf', 'normal');
  const r = await page.evaluate(async () => {
    const M = window.MarketService, W = window.MosjesMarketWorld;
    await M.getWeeklyDeals();
    const d = W.load().deals[0];
    Object.assign(d, { cardId: 'kannetje-melk', finish: 'normal', grade: 10, price: 100, scores: window.MosjesCopies.scoresFor(10, Math.random) });
    W.save();
    window.MosjesSave.changeMe((p) => { p.coins = 1000000; });
    const a = (await M.buyDeal(d.id)).slab;
    await M.undoBuy(a.id);
    const b = (await M.buyDeal(d.id)).slab;
    return [a.topper?.no, b.topper?.no];
  });
  expect(r).toEqual([2, 2]);
});

test('the No. shows on the Market (the card’s page) and on a friend’s profile', async ({ page }) => {
  await page.goto(URL);
  const slab = await gradeTen(page, 'Gandalf', 'normal');
  const kept = await gradeTen(page, 'Gandalf', 'holo');
  await page.evaluate((id) => window.MarketService.quickSell(id), slab.id);
  await page.evaluate((id) => window.MosjesMarketScreens.open(id), slab.cardId);   // 20 Dec: no shelf row on the board
  await expect(page.locator('#screen .mk-forsale .sl-no').first()).toHaveText('No. 1');
  await page.evaluate(() => { window.MosjesSave.logout(); window.MosjesSave.create('Coert'); window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); window.Shell.go('friends'); });
  expect(kept.topper?.no).toBe(1);
  await page.locator('#screen [data-pf-friend]').first().click();
  await expect(page.locator('#screen .pf-show .sl-no')).toHaveText('No. 1');
});
