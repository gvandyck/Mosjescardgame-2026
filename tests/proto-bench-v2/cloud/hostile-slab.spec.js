// Security fix, 8 Dec 2026: what a seller writes on their own slab must never run in the buyer's game. The seller changes
// the grade report of a slab in their own save (the database lets anyone write their own), lists it, and a friend buys it
// through the real screens. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, plant, join, saved, go, bad, pwned } from './emu.js';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => { await wipe(request); });

const CARD = 'michelle-iron-tuk';

test('a seller\'s grade report cannot run code on the buyer\'s slab page', async ({ browser, request }) => {
  const eve = await join(browser, open, 'eve@test.nl', 'Eve');
  await eve.evaluate(([cardId, p]) => MosjesSave.changeMe((me) => {
    me.slabs.push({ id: 'se1', cardId, grade: 9, finish: 'normal', holo: false, at: 1, cert: 1,
      scores: { centering: p.centering, corners: p.corners, surface: p.surface, print: p.print, v: 3 } });
  }), [CARD, { centering: bad('centering'), corners: bad('corners'), surface: bad('surface'), print: bad('print') }]);
  await saved(eve);
  /* Rules that check the scores refuse this listing, older ones take it. Either way the game must cope with one that is
     there, so when it is refused it is put there by hand, as an old one would be. */
  const listed = await eve.evaluate(async () => { await MarketService.getStock(); return MarketService.listForPlayers('se1', 100, 3); });
  if (listed.error) {
    const mine = await eve.evaluate(() => ({ uid: MosjesSave.cloud.uid(), slab: MosjesSave.me().slabs.find((s) => s.id === 'se1') }));
    await plant(request, 'listings/old1', { slab: mine.slab, seller: mine.uid, sellerName: 'Eve', price: 100, at: Date.now(), ends: Date.now() + 36e5, status: 'open' });
  }

  const bob = await join(browser, open, 'bob@test.nl', 'Bob');
  const got = await bob.evaluate(async (cardId) => {
    const c = await MarketService.getCard(cardId);
    return MarketService.buyListing(c.listings[0].id);
  }, CARD);
  expect(got.error).toBeUndefined();
  await saved(bob);
  await go(bob, 'slabs');
  await bob.locator('#screen [data-open="se1"]').first().click();
  await expect(bob.locator('body')).toHaveAttribute('data-route', 'slab');
  await expect(bob.locator('#screen .report .part')).toHaveCount(4);
  await bob.waitForTimeout(500);   // a planted picture fails to load, then its code runs
  expect(await pwned(bob)).toEqual([]);
  await expect(bob.locator('#screen .report img')).toHaveCount(0);
  for (const b of await bob.locator('#screen .report .part b').allTextContents()) expect(b).toMatch(/^(10|\d(\.5)?)$/);
  expect(bob.errors).toEqual([]);
});

test('a bad slab that is already in your vault (bought before the fix) is shown as plain numbers', async ({ browser }) => {
  const bob = await join(browser, open, 'bob@test.nl', 'Bob');
  await bob.evaluate(([cardId, junk]) => MosjesSave.changeMe((me) => {
    me.slabs.push({ id: 'old1', cardId, grade: 8, finish: 'normal', at: 1, cert: 2, scores: { centering: junk, corners: { a: 1 }, surface: 9, print: 99, v: 3 } });
  }), [CARD, bad('old')]);
  await saved(bob);
  await go(bob, 'slabs');
  await bob.locator('#screen [data-open="old1"]').first().click();
  await expect(bob.locator('#screen .report .part b')).toHaveText(['8', '8', '9', '8']);
  await expect(bob.locator('#screen .report img')).toHaveCount(0);
  expect(await pwned(bob)).toEqual([]);
  expect(bob.errors).toEqual([]);
});

test('the page itself refuses code in onerror= / onclick= (a backstop for every screen)', async ({ browser }) => {
  const bob = await join(browser, open, 'bob@test.nl', 'Bob');
  await bob.evaluate((junk) => document.body.insertAdjacentHTML('beforeend', '<div id="planted">' + junk + '</div>'), bad('backstop'));
  await expect(bob.locator('#planted img')).toHaveCount(1);
  await bob.waitForTimeout(500);
  expect(await pwned(bob)).toEqual([]);
});
