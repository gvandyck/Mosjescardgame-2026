// Bench v2 shared Slab Market (3 Dec 2026): two friends in two browsers on the Firebase emulator, through the real game code
// and the real firestore.rules. They see the same board; a listing by one shows up live for the other, who buys it; coins and
// the slab move in one transaction; the seller's game collects; two buyers racing for one slab: "Someone was faster".
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };
const plain = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? +v.integerValue
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : v.stringValue);
async function docs(request, col) {
  const r = await request.get(FS + '/v1/projects/' + P + '/databases/(default)/documents/' + col + '?pageSize=300', { headers: OWNER });
  return ((await r.json()).documents || []).map((d) => Object.assign(plain({ mapValue: { fields: d.fields } }), { _id: d.name.split('/').pop() }));
}
const SLAB = (id, cardId, grade) => ({ id, cardId, grade, finish: 'normal', holo: false, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });

const open = [];
// A friend left over from the test before would keep running the market in the emptied database (without the config below).
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

async function join(browser, email, name, slabs, before) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  if (before) await before(ctx);
  const page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate((list) => MosjesSave.changeMe((p) => { list.forEach((s) => p.slabs.push(s)); }), slabs);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  return page;
}

/* The admin's config/market: how often the traders open a booster, and how long a rival waits. */
const num = (n) => ({ integerValue: String(n) });
const range = (n) => ({ arrayValue: { values: [num(n), num(n)] } });
const tune = (request, o) => request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/config/market', { headers: OWNER,
  data: { fields: { npcs: { mapValue: { fields: { boosterEveryDays: num(o.boosterEveryDays), takeHours: { mapValue: { fields: { big: range(o.hours), other: range(o.hours) } } } } } } } } });

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  // The traders' boosters would add random slabs to the shelf and rivals would take them: off here (the admin's config/market).
  expect((await tune(request, { boosterEveryDays: 1e9, hours: 1000 })).ok()).toBe(true);
});

test('an online save from before the rename is carried over at sign-in, nothing lost', async ({ browser, request }) => {
  const old = (id, grade) => Object.assign(SLAB(id, 'michelle-iron-tuk', grade), { finish: 'vissa', holo: true });
  const anna = await join(browser, 'anna@test.nl', 'Anna', [old('o1', 10), old('o2', 9.5), SLAB('o3', 'michelle-iron-tuk', 8)]);
  await anna.evaluate(() => MosjesSave.changeMe((p) => { p.copies['michelle-iron-tuk'][0].finish = 'vissa'; }));
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const server = async () => (await docs(request, 'players'))[0];
  const before = await server();
  expect(before.slabs.map((s) => s.finish)).toEqual(['vissa', 'vissa', 'normal']);

  await anna.reload();
  await expect(anna.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await expect.poll(async () => (await server()).slabs.map((s) => [s.id, s.finish])).toEqual([['o1', 'wavey'], ['o2', 'wavey'], ['o3', 'normal']]);
  const after = await server();
  expect(after.copies['michelle-iron-tuk'].map((c) => [c.uid, c.finish])).toEqual(before.copies['michelle-iron-tuk'].map((c) => [c.uid, c.finish === 'vissa' ? 'wavey' : c.finish]));
  expect([after.coins, after.collection]).toEqual([before.coins, before.collection]);
  expect((await anna.evaluate(() => MarketService.listForPlayers('o2', 300, 3))).error).toBeUndefined();   // a Wavey sells like any slab
  expect(anna.errors).toEqual([]);
});

test('two friends: same board, a live listing, bought in real time, coins and slab move once', async ({ browser, request }) => {
  // The seller's game waits for the buyer's undo window (2 minutes) before it collects: 3 seconds here.
  await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/config/market?updateMask.fieldPaths=buyUndoMinutes', { headers: OWNER, data: { fields: { buyUndoMinutes: { doubleValue: 0.05 } } } });
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 9), SLAB('sa2', 'michelle-iron-tuk', 8)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  expect(await anna.evaluate(() => MarketService.kind)).toBe('firestore');

  // 1. The same board: both see the same prices and the same three Weekly Deals.
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deal')).toHaveCount(3);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deal')).toHaveCount(3);
  const board = (pg) => pg.evaluate(() => MarketService.getBoard({ grade: 9 }).then((b) => ({ deals: b.deals.map((d) => d.id + d.price), prices: b.cards.map((c) => c.price) })));
  const sameBoard = () => expect.poll(async () => { const a = await board(anna); return JSON.stringify(await board(bob)) === JSON.stringify(a); }).toBe(true);
  await sameBoard();   // also the supply: Anna's two extra slabs count for Bob too, without her visiting the Lobby again

  // 2. Bob looks at the card page. Anna lists her 9 for 300: it appears on Bob's screen by itself.
  await bob.evaluate(() => MosjesMarketScreens.open('michelle-iron-tuk'));
  await expect(bob.locator('.mk-forsale')).toContainText('Nobody is selling');
  const listed = await anna.evaluate(() => MarketService.listForPlayers('sa1', 300, 3));
  expect(listed.error).toBeUndefined();
  expect(await anna.evaluate(() => MosjesSave.me().slabs.find((s) => s.id === 'sa1').listing)).toBe(listed.listing.id);
  const buyBtn = bob.locator('[data-listing]');
  await expect(buyBtn).toHaveText('Buy for 300');
  await expect(bob.locator('.mk-forsale')).toContainText('Anna');

  // 3. Bob buys it (real buttons, the shared confirm dialog).
  await buyBtn.click();
  await bob.locator('.mk-confirm [data-c=yes]').click();
  await expect(bob.locator('#toast:visible')).toContainText('Bought!');
  expect(await bob.evaluate(() => MosjesSave.me().coins)).toBe(200);

  // 4. Anna's game collects by itself: +300, the slab leaves her vault.
  await anna.waitForFunction(() => MosjesSave.me().coins === 800, null, { timeout: 15000 });
  expect(await anna.evaluate(() => MosjesSave.me().slabs.map((s) => s.id))).toEqual(['sa2']);

  // 5. The server agrees: one sale row, two ledger rows, the listing sold + paid, Bob owns the slab.
  const players = await docs(request, 'players');
  const a = players.find((p) => p.name === 'Anna'), b = players.find((p) => p.name === 'Bob');
  expect([a.coins, b.coins]).toEqual([800, 200]);
  expect(b.slabs.map((s) => s.cardId + ':' + s.grade)).toEqual(['michelle-iron-tuk:9']);
  const listing = (await docs(request, 'listings'))[0];
  expect([listing.status, listing.paid, listing.buyerName]).toEqual(['sold', true, 'Bob']);
  const sales = await docs(request, 'sales');
  expect(sales.map((s) => s._id)).toEqual(['L' + listing._id]);
  const ledger = (await docs(request, 'coinLedger')).map((l) => l.delta).sort((x, y) => x - y);
  expect(ledger).toEqual([-300, 300]);

  // 6. A sale between friends moves no price (7 Dec); both still see the same board.
  await sameBoard();
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

test('two buyers race for one Market slab: one gets it, the other "Someone was faster"', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 7)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  const cara = await join(browser, 'cara@test.nl', 'Cara', []);
  const sold = await anna.evaluate(() => MarketService.quickSell('sa1'));
  expect(sold.coins).toBeGreaterThan(0);
  const stockId = (await docs(request, 'stock'))[0]._id;
  await Promise.all([bob, cara].map((pg) => pg.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }))));   // a trader asks more than the live price
  await Promise.all([bob, cara].map((pg) => pg.waitForFunction(() => MarketService.getCard('michelle-iron-tuk').then((c) => c.stock.length === 1))));
  const [rb, rc] = await Promise.all([bob, cara].map((pg) => pg.evaluate((id) => MarketService.buy(id), stockId)));
  const wins = [rb, rc].filter((r) => r.slab), loses = [rb, rc].filter((r) => r.error);
  expect(wins.length).toBe(1);
  expect(loses.map((r) => r.error)).toEqual(['Someone was faster: that slab is gone.']);
  const players = await docs(request, 'players');
  const owners = players.filter((p) => (p.slabs || []).some((s) => s.cardId === 'michelle-iron-tuk'));
  expect(owners.map((p) => p.name)).toHaveLength(1);
  expect((await docs(request, 'stock')).length).toBe(0);
  expect((await docs(request, 'sales')).map((s) => s.kind).sort()).toEqual(['market', 'quick']);
});

test('On the shelf (6 + 7 Dec): a slab one friend sold shows live for another, and the daily refresh swaps only the 3 deals', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 9)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deals .mk-deal')).toHaveCount(3);
  await expect(bob.locator('.mk-shelf')).toHaveCount(0);   // nothing sold yet
  const dealIds = () => bob.evaluate(() => MarketService.getWeeklyDeals().then((w) => w.deals.map((d) => d.id)));
  const before = await dealIds();

  // Anna quick sells her 9: it appears in Bob's list by itself, newest first, under the deals row.
  const sold = await anna.evaluate(() => MarketService.quickSell('sa1'));
  expect(sold.coins).toBeGreaterThan(0);
  await expect(bob.locator('.mk-shelf .mk-shelf-item')).toHaveCount(1);
  await expect(bob.locator('.mk-shelf .mk-shelf-item')).toContainText('Michelle');

  // The daily refresh: the shared market clock moves one day (what the admin's "+1 day" does), Bob opens the board again.
  const r = await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/market/world?updateMask.fieldPaths=offset',
    { headers: OWNER, data: { fields: { offset: { integerValue: String(24 * 3600e3) } } } });
  expect(r.ok()).toBe(true);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deals .mk-deal')).toHaveCount(3);
  await expect.poll(async () => (await dealIds()).filter((id) => before.includes(id)).length).toBe(0);   // 3 brand-new house deals
  await expect(bob.locator('.mk-shelf .mk-shelf-item')).toHaveCount(1);   // the sold slab is still there
  expect((await docs(request, 'stock')).map((s) => s.cardId)).toEqual(['michelle-iron-tuk']);

  // Bob buys it from the list: gone from the stock, in his vault.
  await bob.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 99999; }));
  await bob.locator('.mk-shelf [data-stockbuy]').click();
  await bob.locator('.mk-confirm [data-c=yes]').click();
  await expect(bob.locator('#toast:visible')).toContainText('Bought!');
  await expect(bob.locator('.mk-shelf')).toHaveCount(0);
  expect((await docs(request, 'stock')).length).toBe(0);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

// Gandalf, 6 Dec: a slab you buy is on hold (no buy-and-flip, no alt-account loops), on the live market too; 7 Dec: 1 hour.
test('one price (7 Dec): a slab bought from the Market sells at once, for less than was paid', async ({ browser }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 7), SLAB('sa2', 'michelle-iron-tuk', 8)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  expect((await anna.evaluate(() => MarketService.quickSell('sa1'))).coins).toBeGreaterThan(0);   // her own slab: no hold
  await bob.waitForFunction(() => MarketService.getCard('michelle-iron-tuk').then((c) => c.stock.length === 1));
  const stock = await bob.evaluate(() => MarketService.getCard('michelle-iron-tuk').then((c) => c.stock[0]));
  await bob.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }));
  const bought = await bob.evaluate((id) => MarketService.buy(id), stock.id);
  expect(bought.slab).toBeTruthy();
  // The price paid is kept on the slab (the older rules used it); the one Sell price is what it fetches now.
  expect(bought.slab.paid).toBe(bought.price);
  await bob.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  expect(await bob.evaluate((id) => MosjesSave.me().slabs.find((x) => x.id === id).paid, bought.slab.id)).toBe(bought.price);
  const offer = await bob.evaluate((id) => MarketService.quote(id), bought.slab.id);
  expect(offer.sell).toBeLessThan(bought.price);
  expect(offer.line.length).toBeGreaterThan(20);
  const q = await bob.evaluate((id) => MarketService.quickSell(id), bought.slab.id);
  expect(q.error).toBeFalsy();
  expect(q.coins).toBe(offer.sell);
  expect(q.coins).toBeLessThan(bought.price);
  await bob.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  expect(await bob.evaluate(() => MosjesSave.me().slabs.length)).toBe(0);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

// 7 Dec (loopholes): traders buy no player listings online, so a listing stays for friends. And the numbered toppers.
test('traders online: a cheap listing stays for the friends; every Wavey 10 gets the next number', async ({ browser, request }) => {
  const wavey = (id) => Object.assign(SLAB(id, 'michelle-iron-tuk', 10), { finish: 'wavey', holo: true });
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 9), wavey('sv1')]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', [wavey('sv2')]);
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deal')).toHaveCount(3);
  expect((await anna.evaluate(() => MarketService.listForPlayers('sa1', 50, 3))).error).toBeUndefined();
  // A day later (the admin's "+1 day") Bob opens the Market: his browser plays out the day.
  const r = await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/market/world?updateMask.fieldPaths=offset',
    { headers: OWNER, data: { fields: { offset: { integerValue: String(24 * 3600e3) } } } });
  expect(r.ok()).toBe(true);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deals .mk-deal')).toHaveCount(3);
  expect((await docs(request, 'listings')).map((l) => l.status)).toEqual(['open']);
  expect(await anna.evaluate(() => MosjesSave.me().coins)).toBe(500);

  // The number: Anna's Wavey 10 is No. 1 (asking again gives the same), Bob's is No. 2.
  const claim = (pg, id) => pg.evaluate((i) => MarketService.claimTopper(MosjesSave.me().slabs.find((s) => s.id === i)), id);
  expect(await claim(anna, 'sv1')).toEqual({ no: 1 });
  expect(await claim(anna, 'sv1')).toEqual({ no: 1 });
  expect(await claim(bob, 'sv2')).toEqual({ no: 2 });
  expect((await docs(request, 'toppers')).map((t) => [t._id, t.list])).toEqual([['michelle-iron-tuk_vissa', ['sv1', 'sv2']]]);

  // Supply: both published how many they hold (counts only), so both see the same price.
  await expect.poll(async () => (await docs(request, 'benchSupply')).map((d) => d.counts['michelle-iron-tuk|wavey']).sort()).toEqual([1, 1]);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

// The shelf fills from the traders' boosters: several slabs in one catch-up, which firestore.rules must let through whole.
test('traders online: their boosters put slabs on the shelf in the daily catch-up', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', []);
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deals .mk-deal')).toHaveCount(3);
  const patch = (doc, field, value) => request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/' + doc + '?updateMask.fieldPaths=' + field,
    { headers: OWNER, data: { fields: { [field]: value } } });
  expect((await tune(request, { boosterEveryDays: 1, hours: 1000 })).ok()).toBe(true);
  expect((await patch('market/world', 'offset', { integerValue: String(24 * 3600e3) })).ok()).toBe(true);
  await anna.goto(URL + '#dashboard');
  await expect(anna.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await anna.goto(URL + '#market');   // opening the Market plays out the day
  await expect.poll(async () => (await docs(request, 'stock')).length).toBeGreaterThanOrEqual(8);   // 10 traders, one booster each
  expect((await docs(request, 'stock')).every((x) => x.owner.startsWith('bot:npc-'))).toBe(true);
  await expect(anna.locator('.mk-shelf .mk-shelf-item').first()).toBeVisible();   // the seller's name is no longer on the row (7 Dec)
  expect(anna.errors).toEqual([]);
});

test('rivals online: a 10 one friend sold has a clock the other sees; when it runs out the trader has it, written once', async ({ browser, request }) => {
  expect((await tune(request, { boosterEveryDays: 1e9, hours: 2 })).ok()).toBe(true);
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 10)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deals .mk-deal')).toHaveCount(3);
  expect((await anna.evaluate(() => MarketService.quickSell('sa1'))).coins).toBeGreaterThan(0);
  await expect(bob.locator('.mk-shelf .mk-eye')).toContainText('👀');
  const item = (await docs(request, 'stock'))[0];
  expect(item.rival.startsWith('bot:npc-')).toBe(true);

  const r = await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/market/world?updateMask.fieldPaths=offset',
    { headers: OWNER, data: { fields: { offset: { integerValue: String(3 * 3600e3) } } } });
  expect(r.ok()).toBe(true);
  await bob.goto(URL + '#dashboard');
  await expect(bob.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await bob.goto(URL + '#market');
  await expect.poll(async () => (await bob.evaluate(() => window.MarketService.getNews(1))).away.map((s) => s.buyerName)).toContain(item.rivalName);   // "While you were away" is hidden on the board (21 Dec)
  await expect.poll(async () => (await docs(request, 'stock')).length).toBe(0);
  const sale = (await docs(request, 'sales')).find((x) => x.kind === 'market');
  expect([sale._id, sale.buyer, sale.t]).toEqual(['S' + item._id, item.rival, item.takeAt]);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

// Coert's playtest (7 Dec): an accidental buy can be taken back for 2 minutes, through the real rules.
test('undo: a Market slab, a Daily Deal and a friend’s listing go back, with the full price', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 7), SLAB('sa2', 'michelle-iron-tuk', 8)]);
  const bob = await join(browser, 'bob@test.nl', 'Bob', []);
  await anna.evaluate(() => MarketService.quickSell('sa1'));
  await bob.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }));
  await bob.waitForFunction(() => MarketService.getCard('michelle-iron-tuk').then((c) => c.stock.length === 1));
  const coins = () => bob.evaluate(() => MosjesSave.me().coins);
  const heat = async () => (await docs(request, 'market')).find((d) => d._id === 'world').heat['michelle-iron-tuk'] || 1;
  const h0 = await heat();
  const shelved = (await docs(request, 'stock'))[0];   // a trader sells Anna's slab on: with their name, maybe a rival

  // Market slab: the Undo in the toast, on the real screen.
  await bob.goto(URL + '#market');
  await bob.locator('.mk-shelf [data-stockbuy]').click();
  await bob.locator('.mk-confirm [data-c=yes]').click();
  await bob.locator('.bh-toast [data-undo]').click();
  await expect(bob.locator('.bh-toast')).toContainText('You got');
  expect(await coins()).toBe(100000);
  expect((await docs(request, 'stock'))).toEqual([shelved]);   // exactly as it stood
  expect((await docs(request, 'sales')).map((s) => s.kind)).toEqual(['quick']);
  expect(Math.abs((await heat()) - h0)).toBeLessThan(0.005);

  // It can be bought again.
  const id = (await docs(request, 'stock'))[0]._id;
  const again = await bob.evaluate((x) => MarketService.buy(x), id);
  expect(again.error).toBeUndefined();
  expect((await bob.evaluate((x) => MarketService.undoBuy(x), again.slab.id)).error).toBeUndefined();

  // A Daily Deal.
  const deal = await bob.evaluate(() => MarketService.getWeeklyDeals().then((w) => w.deals[0]));
  const d = await bob.evaluate((x) => MarketService.buyDeal(x), deal.id);
  expect(d.error).toBeUndefined();
  expect((await bob.evaluate((x) => MarketService.undoBuy(x), d.slab.id)).error).toBeUndefined();
  expect(await coins()).toBe(100000);
  expect((await docs(request, 'weeklyDeals')).find((x) => x._id === deal.id).soldTo).toBe(null);

  // Anna's listing: her game waits, so nothing moved on her side.
  const listed = await anna.evaluate(() => MarketService.listForPlayers('sa2', 300, 3));
  const annaCoins = await anna.evaluate(() => MosjesSave.me().coins);
  const l = await bob.evaluate((x) => MarketService.buyListing(x), listed.listing.id);
  expect(l.error).toBeUndefined();
  await anna.waitForTimeout(1500);
  expect((await bob.evaluate((x) => MarketService.undoBuy(x), l.slab.id)).error).toBeUndefined();
  expect(await coins()).toBe(100000);
  expect(await anna.evaluate(() => MosjesSave.me().coins)).toBe(annaCoins);
  expect(await anna.evaluate(() => MosjesSave.me().slabs.find((s) => s.id === 'sa2').listing)).toBe(listed.listing.id);
  expect((await docs(request, 'listings'))[0].status).toBe('open');
  expect((await bob.evaluate((x) => MarketService.buyListing(x), listed.listing.id)).error).toBeUndefined();
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

// Gandalf, 7 Dec: "daily deals keep switching between sshhh popo komt & kannetje melk". A tab opened before the deal mix went
// from 4 to 5 makes three other deals, and the two games kept writing theirs over each other.
const olderVersion = (ctx) => ctx.route('**/js/market/config.js*', async (route) => {
  const res = await route.fetch(), body = (await res.text()).replace(/mix: [0-9]+/, 'mix: 4');
  await route.fulfill({ response: res, body });
});
test('a friend still on an older version does not swap the Daily Deals back', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', []);
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deals .mk-deal')).toHaveCount(3);
  const ids = async () => (await docs(request, 'market')).find((d) => d._id === 'world').dealIds.join();
  const today = await ids();
  const bob = await join(browser, 'bob@test.nl', 'Bob', [], olderVersion);
  expect(await bob.evaluate(() => MosjesMarketConfig.deals.mix)).toBe(4);
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-deals .mk-deal')).toHaveCount(3);
  const seen = new Set();
  for (let i = 0; i < 25; i++) { seen.add(await ids()); await anna.waitForTimeout(200); }
  expect([...seen]).toEqual([today]);
  const shown = (page) => page.evaluate(() => MarketService.getWeeklyDeals().then((r) => r.deals.map((d) => d.id).sort().join()));
  const want = today.split(',').sort().join();
  expect(await shown(anna)).toBe(want);
  expect(await shown(bob)).toBe(want);   // the older tab sees the same three
  expect([...anna.errors, ...bob.errors]).toEqual([]);
});

// 7 Dec (one price): a Daily Deal is frozen, unless its card jumped so far that selling it straight back would earn. Then it
// asks that much more; firestore.rules must let the dearer buy through.
test('a Daily Deal whose card jumped asks more, can be bought at that price, and selling it back earns nothing', async ({ browser, request }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', []);
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deal')).toHaveCount(3);
  const deal = await anna.evaluate(() => MarketService.getWeeklyDeals().then((w) => w.deals.find((d) => d.finish !== 'confetti')));
  // Only a 10 sells for the whole price, so only a 10 can jump that far: make this deal one, then push its card up.
  expect((await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/weeklyDeals/' + deal.id + '?updateMask.fieldPaths=grade',
    { headers: OWNER, data: { fields: { grade: { integerValue: '10' } } } })).ok()).toBe(true);
  const r = await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/market/world?updateMask.fieldPaths=heat',
    { headers: OWNER, data: { fields: { heat: { mapValue: { fields: { [deal.cardId]: { integerValue: '3' } } } } } } });
  expect(r.ok()).toBe(true);
  const asks = () => anna.evaluate((id) => MarketService.getWeeklyDeals().then((w) => w.deals.find((x) => x.id === id).price), deal.id);
  await expect.poll(asks).toBeGreaterThan(deal.price);
  await anna.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 1000000; }));
  const bought = await anna.evaluate((id) => MarketService.buyDeal(id), deal.id);
  expect(bought.error).toBeUndefined();
  expect(bought.price).toBeGreaterThan(deal.price);
  const sold = await anna.evaluate((id) => MarketService.quickSell(id), bought.slab.id);
  expect(sold.error).toBeUndefined();
  expect(sold.coins).toBeLessThanOrEqual(bought.price);
  expect(anna.errors).toEqual([]);
});

// Gandalf, 7 Dec: "remove the 3 limit, drop rate decides it".
test('a list from the time of the limit goes on past 3; a tab from then is refused, so it keeps the 10', async ({ browser, request }) => {
  const seeded = await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/toppers/michelle-iron-tuk_confetti',
    { headers: OWNER, data: { fields: { finish: { stringValue: 'confetti' }, ids: { arrayValue: { values: ['a', 'b', 'c'].map((v) => ({ stringValue: v })) } } } } });
  expect(seeded.ok()).toBe(true);
  const anna = await join(browser, 'anna@test.nl', 'Anna', [Object.assign(SLAB('sa4', 'michelle-iron-tuk', 10), { finish: 'confetti', holo: true })]);
  expect(await anna.evaluate(() => MarketService.claimTopper(MosjesSave.me().slabs.find((s) => s.id === 'sa4')))).toEqual({ no: 4 });
  expect((await docs(request, 'toppers')).map((t) => [t.list, t.ids])).toEqual([[['a', 'b', 'c', 'sa4'], undefined]]);
  // What the old tab does: it reads `ids`, finds none and writes its own. Refused = it gives no number and changes no grade.
  const old = (key) => anna.evaluate(async (k) => {
    const F = MosjesFire;
    try {
      await F.fs().runTransaction(F.api().db, async (tx) => { await tx.get(F.ref('toppers/' + k)); tx.set(F.ref('toppers/' + k), { finish: 'confetti', ids: ['sz'] }); });
      return 'allowed';
    } catch (e) { return e.code || e.message; }
  }, key);
  expect([await old('michelle-iron-tuk_confetti'), await old('gym_confetti')]).toEqual(['permission-denied', 'permission-denied']);
  expect(anna.errors).toEqual([]);
});
