// Bench v2 Swap in the real browser, on one device (?local: two profiles are the two players). Slabs for slabs, no coins:
// put up, offer, take back, say no, swap; the slab keeps its cert, No., case colour and autograph; a Traded Slab can be
// swapped and still never sold; a swap gives no XP. Phone size (the config's default), one look at the computer.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs swap
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const ids = async (page) => (await me(page)).slabs.map((s) => s.id).sort();
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const as = async (page, name) => {
  await page.evaluate((n) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = 'dashboard'; }, name);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
};

async function twoPlayers(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    const mk = (id, cardId, grade, finish, more) => Object.assign({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 100, at: 1 }, more);
    const player = (name, slabs) => {
      S.create(name);
      S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0].id, open: null }; });
    };
    S.reset(); window.MosjesMarketWorld.reset();
    player('Gandalf', [mk('a', 'kannetje-melk', 9, 'holo', { cert: 4711, studio: { case: 'red' }, signedBy: 'player', sign: { x: .5, y: .5, r: 0, at: 1, name: 'Gandalf' } }),
      mk('b', 'gandoe-cloude-wizard', 8.5, 'normal'),
      mk('r', 'coert-tech-savant', 10, 'wavey', { cert: 4712, topper: { no: 3 }, signedBy: 'obby', sign: { x: .4, y: .6, r: 0, at: 1 }, ruil: { week: 2971, at: 1 } })]);
    player('Coert', [mk('c', 'gandoe-destroyer', 7, 'normal', { cert: 800 }), mk('d', 'kannetje-melk', 8, 'normal', { cert: 801 }), mk('e', 'gandoe-cloude-wizard', 6, 'normal', { cert: 802 })]);
  });
  await as(page, 'Coert');
  await as(page, 'Gandalf');
  return errors;
}
async function putUp(page, id) {
  await page.evaluate((x) => window.MosjesSlabs.open(x), id);
  await page.locator('#screen [data-do=swap]').click();
  await yes(page);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'market-swap');
  await expect(page.locator('#toast:visible')).toHaveText('It is up for trade.');
}
async function offer(page, slabIds) {
  await go(page, 'market-swap');
  await page.locator('#screen [data-offer]').first().click();
  for (const id of slabIds) await page.locator('.tp [data-slab="' + id + '"]').click();
  await page.locator('.tp .tp-acts .primary').click();
  await expect(page.locator('#toast:visible')).toContainText('Offer sent');
}

test('put up, offer, swap: both get told, the slabs keep everything, no coins and no XP', async ({ page }) => {
  const errors = await twoPlayers(page);
  const xp = { Gandalf: (await me(page)).xp.total };
  const before = (await me(page)).slabs.find((s) => s.id === 'a');

  await putUp(page, 'a');
  expect(await ids(page)).toEqual(['b', 'r']);
  expect((await me(page)).slabVault.featured).not.toBe('a');
  await go(page, 'slabs');
  await expect(page.locator('[data-swap-held]')).toContainText('For trade');
  await expect(page.locator('[data-swap-held] .slab-tile')).toHaveCount(1);
  await page.locator('[data-swap-held]').scrollIntoViewIfNeeded();
  await shot(page, 'swap-1-vault-phone');

  await as(page, 'Coert');
  xp.Coert = (await me(page)).xp.total;
  await go(page, 'market-swap');
  await expect(page.locator('#screen .mh-ln:has([data-offer])')).toContainText('Gandalf trades this');
  await shot(page, 'swap-2-board-phone');
  await page.locator('#screen [data-offer]').click();
  await page.locator('.tp [data-slab=c]').click();
  await page.locator('.tp [data-slab=d]').click();
  await expect(page.locator('.tp .tp-acts .primary')).toHaveText('Send: 2 for 1');
  await shot(page, 'swap-3-pick-phone');
  await page.locator('.tp .tp-acts .primary').click();
  await expect(page.locator('#toast:visible')).toContainText('Offer sent to Gandalf');
  expect(await ids(page)).toEqual(['e']);
  await expect(page.locator('#screen .sw-offer')).toContainText('Your offer is with Gandalf');
  await expect(page.locator('#screen [data-offer]')).toHaveCount(0);   // one offer per slab

  await as(page, 'Gandalf');
  await go(page, 'market');
  await expect(page.locator('.mh-tab[href="#market-swap"] .mk-dot')).toHaveText('1');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer')).toContainText('Coert makes you an offer');
  await shot(page, 'swap-4-offer-phone');
  await page.locator('#screen [data-yes]').click();
  await expect(page.locator('.mk-confirm')).toContainText('You give');
  await yes(page);
  await expect(page.locator('#toast:visible')).toContainText('Traded!');
  await expect(page.locator('#screen .mh-tile[aria-label="What happened"]')).toContainText('Traded with Coert');
  expect(await ids(page)).toEqual(['b', 'c', 'd', 'r']);
  let p = await me(page);
  expect(p.coins).toBe(3000);
  expect(p.xp.total).toBe(xp.Gandalf);
  expect(p.slabs.find((s) => s.id === 'c')).toMatchObject({ cert: 800, grade: 7 });
  await shot(page, 'swap-5-done-phone');

  await as(page, 'Coert');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .mh-tile[aria-label="What happened"]')).toContainText('Traded with Gandalf');
  expect(await ids(page)).toEqual(['a', 'e']);
  p = await me(page);
  expect(p.coins).toBe(3000);
  expect(p.xp.total).toBe(xp.Coert);
  const got = p.slabs.find((s) => s.id === 'a');
  expect(got).toMatchObject({ cert: 4711, grade: 9, finish: 'holo', studio: before.studio, signedBy: 'player', sign: before.sign, scores: before.scores });
  expect(got.swapped).toBeTruthy();
  expect(errors).toEqual([]);
});

test('take back and "no thanks" give every slab back; a Traded Slab swaps, and only players buy it', async ({ page }) => {
  const errors = await twoPlayers(page);
  await putUp(page, 'r');

  // an offer, taken back by who made it
  await as(page, 'Coert');
  await offer(page, ['c']);
  await page.locator('#screen [data-withdraw]').click();
  await expect(page.locator('#toast:visible')).toContainText('back with you');
  expect(await ids(page)).toEqual(['c', 'd', 'e']);

  // an offer, turned down by the owner
  await offer(page, ['d', 'e']);
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-no]').click();
  await yes(page);
  await expect(page.locator('#toast:visible')).toHaveText('You said no.');
  await as(page, 'Coert');
  expect(await ids(page)).toEqual(['c', 'd', 'e']);
  await go(page, 'market-swap');
  await expect(page.locator('#screen .mh-tile[aria-label="What happened"]')).toContainText('Gandalf said no');

  // the owner takes the slab back: the offer on it comes home too
  await offer(page, ['c']);
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-unpost]').click();
  await yes(page);
  expect(await ids(page)).toEqual(['a', 'b', 'r']);
  await as(page, 'Coert');
  expect(await ids(page)).toEqual(['c', 'd', 'e']);

  // the Traded Slab changes hands, with its No. and autograph, and the Market still doesn't buy it
  await as(page, 'Gandalf');
  await putUp(page, 'r');
  await as(page, 'Coert');
  await offer(page, ['c']);
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-yes]').click();
  await yes(page);
  await as(page, 'Coert');
  const r = (await me(page)).slabs.find((s) => s.id === 'r');
  expect(r).toMatchObject({ cert: 4712, topper: { no: 3 }, signedBy: 'obby', ruil: { week: 2971 } });
  expect(await page.evaluate(async () => (await MarketService.quickSell('r')).error)).toBe('The Market does not buy Daggoe’s slabs. Players do.');
  await page.evaluate(() => window.MosjesSlabs.open('r'));
  await expect(page.locator('#screen [data-do=sell]')).toHaveCount(0);
  await expect(page.locator('#screen [data-do=swap]')).toBeVisible();
  // players do (Gandalf, 1 Jan 2027: "the market doesnt want it so its players-focussed"): your own price, and a friend buys it
  await page.locator('#screen [data-do=put-up]').click();
  await expect(page.locator('#screen .mk-list')).toBeVisible();
  await expect(page.locator('#screen [data-do=quick], #screen .mk-pricebox')).toHaveCount(0);
  await expect(page.locator('#screen [data-price]')).toHaveValue('');
  await page.locator('#screen [data-price]').fill('400');
  if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/daggoe-sell.png' }); }
  await page.locator('#screen [data-do=list]').click();
  await yes(page);
  await expect(page.locator('#screen .mk-listed')).toContainText('400');
  const had = (await me(page)).coins;
  await as(page, 'Gandalf');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 1000; }));
  const bought = await page.evaluate(async () => { const l = (await MarketService.getBoard({})).players.find((x) => x.slab && x.slab.id === 'r'); return l ? MarketService.buyListing(l.id) : { error: 'not on the board' }; });
  expect(bought.error).toBeUndefined();
  const back = await me(page);
  expect(back.coins).toBe(600);
  expect(back.slabs.find((s) => s.cert === 4712)).toMatchObject({ topper: { no: 3 }, signedBy: 'obby', ruil: { week: 2971 } });
  await as(page, 'Coert');
  expect((await me(page)).coins).toBe(had + 400);
  expect((await me(page)).slabs.some((s) => s.cert === 4712)).toBe(false);
  expect(errors).toEqual([]);
});

test('a listed slab can not be swapped, and a slab that is up can not be sold', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => MarketService.listForPlayers('b', 100, 1));
  const listed = await page.evaluate(() => MarketService.swapPost('b'));
  expect(listed.error).toBe('Listed for players. Cancel the listing first.');
  await putUp(page, 'a');
  const tried = await page.evaluate(async () => [(await MarketService.quickSell('a')).error, (await MarketService.listForPlayers('a', 500, 1)).error]);
  expect(tried).toEqual(['That slab is not in your vault.', 'That slab is not in your vault.']);
  await go(page, 'market-swap');
  await page.locator('#screen [data-mh-sell]').click();
  await expect(page.locator('.tp [data-slab=b]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('.tp [data-slab=b]')).toContainText('Listed for players');
  expect(errors).toEqual([]);
});

test('put several slabs up at once: each is its own post, the room is kept to, and a post can be taken back alone', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => { window.MosjesMarketConfig.swap.maxUp = 2; });   // room for two, to see the limit
  await go(page, 'market-swap');
  await page.locator('#screen [data-mh-sell]').click();
  const go1 = page.locator('.tp [data-act="0"]');
  await expect(go1).toBeDisabled();
  await expect(go1).toHaveText('Put up for trade');
  await page.locator('.tp [data-slab="a"]').click();
  await page.locator('.tp [data-slab="b"]').click();
  await expect(page.locator('.tp [data-slab="a"]')).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'swap-multi-pick');
  await go1.click();
  await yes(page);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'market-swap');
  await expect(page.locator('#toast:visible')).toHaveText('2 slabs are up for trade.');
  expect(await ids(page)).toEqual(['r']);                                       // both left the save, the third stayed
  const posts = await page.evaluate(() => window.MarketService.getSwaps().then((d) => d.mine.map((x) => x.slab.id).sort()));
  expect(posts).toEqual(['a', 'b']);
  // the board is full now: the picker says so and takes no more
  await page.locator('#screen [data-mh-sell]').click();
  await page.locator('.tp [data-slab="r"]').click();
  await go1.click();
  await yes(page);
  await expect(page.locator('.tp .mk-msg')).toContainText('Take one back first');
  expect(await ids(page)).toEqual(['r']);
  await page.locator('.tp [data-tp-x]').click();
  // one comes back alone, the other stays up
  await go(page, 'market-swap');
  const first = await page.evaluate(() => window.MarketService.getSwaps().then((d) => d.mine.find((x) => x.slab.id === 'a').id));
  await page.evaluate((id) => window.MarketService.swapUnpost(id), first);
  expect(await ids(page)).toEqual(['a', 'r']);
  expect(await page.evaluate(() => window.MarketService.getSwaps().then((d) => d.mine.map((x) => x.slab.id)))).toEqual(['b']);
  expect(errors).toEqual([]);
});

test('the five Market tabs keep to one row on a small phone', async ({ page }) => {
  await twoPlayers(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await go(page, 'market-swap');
  await expect(page.locator('.mh-tab-t > b')).toHaveText(['New', 'Daggoe', /^Trades/, 'Sales', /^Deals/]);   // the hero's tabs (30 Dec)
  const tops = await page.locator('.mh-tab').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test.describe('computer 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('the Swap tab with an offer on it', async ({ page }) => {
    const errors = await twoPlayers(page);
    await putUp(page, 'a');
    await as(page, 'Coert');
    await offer(page, ['c', 'd']);
    await as(page, 'Gandalf');
    await go(page, 'market-swap');
    await expect(page.locator('#screen .sw-offer')).toContainText('Coert makes you an offer');
    await shot(page, 'swap-6-computer');
    // the vault: "For trade" sits under the buttons on the left, your other slabs keep the right-hand side
    await go(page, 'slabs');
    await expect(page.locator('[data-swap-held] .slab-tile')).toHaveCount(1);
    const held = await page.locator('[data-swap-held]').boundingBox(), shelf = await page.locator('.slab-shelf').boundingBox();
    expect(held.x + held.width).toBeLessThanOrEqual(shelf.x);
    await shot(page, 'swap-7-computer-vault');
    expect(errors).toEqual([]);
  });
});

test('coins on top from both sides: held with the slab, back after a no, across after a yes', async ({ page }) => {
  const errors = await twoPlayers(page);
  const coins = async () => (await me(page)).coins;
  const field = page.locator('.mk-confirm [data-swap-coins]');
  const putUpFor = async (id, n) => {
    await page.evaluate((x) => window.MosjesSlabs.open(x), id);
    await page.locator('#screen [data-do=swap]').click();
    await field.fill(String(n));
    await yes(page);
  };
  const offerFor = async (slab, n) => {
    await go(page, 'market-swap');
    await page.locator('#screen [data-offer]').click();
    await page.locator('.tp [data-slab=' + slab + ']').click();
    await page.locator('.tp [data-coin]').fill(String(n));
    await page.locator('.tp [data-coin-set]').click();
    await expect(page.locator('.tp [data-side=give] .tp-c')).toContainText(String(n));   // the coins stand with the slabs, in the total
    await shot(page, 'swap-coins-offer-phone');
    await page.locator('.tp .tp-acts .primary').click();
  };

  // more than you have: nothing is put up
  await putUpFor('a', 999999);
  await expect(page.locator('#toast:visible')).toContainText('You do not have that many coins.');
  expect(await ids(page)).toEqual(['a', 'b', 'r']);
  await putUpFor('a', 200);
  await expect(page.locator('#toast:visible')).toHaveText('It is up for trade.');
  expect(await coins()).toBe(2800);

  await as(page, 'Coert');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .mh-ln:has([data-offer])')).toContainText('200');
  await offerFor('c', 300);
  await expect(page.locator('#toast:visible')).toContainText('Offer sent');
  expect(await coins()).toBe(2700);

  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer')).toContainText('300');
  await shot(page, 'swap-coins-owner-phone');
  await page.locator('#screen [data-no]').click();
  await yes(page);
  await expect(page.locator('#toast:visible')).toContainText('You said no.');
  await as(page, 'Coert');
  expect(await coins()).toBe(3000);   // back after a no

  await offerFor('c', 300);
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-yes]').click();
  await expect(page.locator('.mk-confirm')).toContainText('300 coins');
  await expect(page.locator('.mk-confirm')).toContainText('200 coins');
  await yes(page);
  await expect(page.locator('#screen .mh-tile[aria-label="What happened"]')).toContainText('300 coins');
  expect(await coins()).toBe(3100);
  await as(page, 'Coert');
  expect(await coins()).toBe(2900);
  expect((await me(page)).ledger).toBeTruthy();
  expect(errors).toEqual([]);
});

// The worth meter (Gandalf, 21 Dec: "add a worth meter for cards when swapping, simple text"): one line under the trade,
// slabs at the Market's price, updated as you tap.
test('the worth meter: the picker updates as you tap, a fair and a lopsided trade say so, the owner sees it too', async ({ page }) => {
  const errors = await twoPlayers(page);
  await putUp(page, 'a');
  await as(page, 'Coert');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs.push(Object.assign({}, p.slabs[0], { id: 'f', cardId: 'kannetje-melk', grade: 9, finish: 'holo', holo: true, cert: 803 })); }));
  const price = (id) => page.evaluate((x) => { const s = window.MosjesSave.me().slabs.find((y) => y.id === x); return MarketService.priceNow(s); }, id);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const up = await page.evaluate(() => MarketService.priceNow({ cardId: 'kannetje-melk', grade: 9, finish: 'holo' }));
  const e = await price('e');
  expect(up).toBeGreaterThan(e * 1.2);   // the test's lopsided pick really is
  await go(page, 'market-swap');
  await page.locator('#screen [data-offer]').click();
  const line = page.locator('.tp .sw-worth');
  await expect(line).toHaveText('You give ≈ 0 · You get ≈ ' + num(up) + ' · You get more');
  await page.locator('.tp [data-slab=e]').click();
  await expect(line).toHaveText('You give ≈ ' + num(e) + ' · You get ≈ ' + num(up) + ' · You get more');
  await page.locator('.tp [data-slab=e]').click();
  await page.locator('.tp [data-slab=f]').click();
  await expect(line).toHaveText('You give ≈ ' + num(up) + ' · You get ≈ ' + num(up) + ' · Fair');
  await expect(line.locator('b')).toHaveCount(2);
  await page.locator('.tp [data-slab=d]').click();
  await expect(line).toHaveAttribute('data-worth', 'You give more');
  await page.locator('.tp [data-slab=d]').click();
  await page.locator('.tp .tp-acts .primary').click();
  await expect(page.locator('#screen .sw-offer .sw-worth')).toHaveText('You give ≈ ' + num(up) + ' · You get ≈ ' + num(up) + ' · Fair');

  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer .sw-worth')).toHaveAttribute('data-worth', 'Fair');
  await page.locator('#screen [data-counter]').click();
  await expect(page.locator('.tp .sw-worth')).toHaveAttribute('data-worth', 'Fair');
  await page.locator('.tp [data-slab=c]').click();   // ask for more: they give more, so you get more
  await expect(page.locator('.tp .sw-worth')).toHaveAttribute('data-worth', 'You get more');
  expect(errors).toEqual([]);
});

// A slab you have up can go into an offer too (Gandalf, 21 Dec: "pick from your current slabs up for swap to add to a deal").
// On the yes it leaves its own post in the same move: the post is gone and the offers on it go home.
test('a slab that is up goes into an offer; on the yes its own post comes down and the offers on it go home', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.create('Martin');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000;
      p.slabs = [{ id: 'm', cardId: 'kannetje-melk', grade: 7, finish: 'normal', holo: false, scores: C.scoresFor(7, Math.random), cert: 900, at: 1 }]; });
  });
  await as(page, 'Gandalf');
  await putUp(page, 'a');                       // Gandalf's slab up
  await as(page, 'Coert');
  await page.evaluate(() => MarketService.swapPost('c', 25));   // Coert's own slab up, with 25 coins on it
  const coertPost = await page.evaluate(async () => (await MarketService.getSwaps()).mine[0].id);
  await as(page, 'Martin');
  await go(page, 'market-swap');
  await page.locator('#screen .mh-ln', { hasText: 'Coert trades' }).locator('[data-offer]').click();
  await page.locator('.tp [data-slab=m]').click();
  await page.locator('.tp .tp-acts .primary').click();
  await expect(page.locator('#toast:visible')).toContainText('Offer sent to Coert');

  await as(page, 'Coert');
  await go(page, 'market-swap');
  await page.locator('#screen .mh-ln', { hasText: 'Gandalf trades' }).locator('[data-offer]').click();
  const up = page.locator('.tp [data-slab="post|' + coertPost + '"]');
  await expect(up).toContainText('Up for trade');
  await up.click();
  await page.locator('.tp [data-slab=d]').click();
  await expect(page.locator('.tp .tp-acts .primary')).toHaveText('Send: 2 for 1');
  await page.locator('.tp .tp-acts .primary').click();
  await expect(page.locator('#toast:visible')).toContainText('Offer sent to Gandalf');
  expect(await ids(page)).toEqual(['e']);                                     // c is still in its post, d is held
  await expect(page.locator('#screen .mh-ln', { hasText: 'Take down' })).toHaveCount(1);   // Coert's post is still up

  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer')).toContainText('Gandoe');      // the slab that is up shows in the offer
  await page.locator('#screen [data-yes]').click();
  await yes(page);
  await expect(page.locator('#toast:visible')).toContainText('Traded!');
  expect(await ids(page)).toEqual(['b', 'c', 'd', 'r']);

  await as(page, 'Coert');
  expect(await ids(page)).toEqual(['a', 'e']);
  expect((await me(page)).coins).toBe(3000);                                 // the 25 coins on the post came home
  const board = await page.evaluate(() => MarketService.getSwaps());
  expect(board.mine).toEqual([]);                                             // its own post is gone
  await as(page, 'Martin');
  expect(await ids(page)).toEqual(['m']);                                     // Martin's offer on it came home
  await go(page, 'market-swap');
  await expect(page.locator('#screen .mh-tile[aria-label="What happened"]')).toContainText('is not up any more');
  const left = await page.evaluate(() => { const w = window.MosjesMarketWorld.load(); return { posts: w.swapPosts.length, offers: w.swapOffers.length }; });
  expect(left).toEqual({ posts: 0, offers: 0 });
  expect(errors).toEqual([]);
});

// Gandalf, 1 Jan 2027: "players should be able to swap/trade/sell daggoe cards". From Sell or trade: his slab goes to the sheet for players.
for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test(name + ': Sell or trade with a slab from Daggoe offers "Sell to players", and the sheet asks only for your price', async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await twoPlayers(page);
    await as(page, 'Gandalf');
    await page.evaluate(() => { window.Shell.go('market'); });
    await page.evaluate(() => window.MosjesSwapPick.up());
    await page.locator('[data-slab="r"]').click();
    await page.getByRole('button', { name: 'Sell to players' }).click();
    await expect(page.locator('#screen .mk-list')).toBeVisible();
    await expect(page.locator('#screen [data-do=quick]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (process.env.SHOT_DIR) { await page.locator('#screen [data-price]').fill('750000'); await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/daggoe-sell-' + name + '.png' }); }
    expect(errors).toEqual([]);
  });
}
