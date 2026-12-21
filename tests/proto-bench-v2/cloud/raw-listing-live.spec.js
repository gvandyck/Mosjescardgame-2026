// Bench v2: a raw card for sale to players at your own price (Gandalf, 21 Dec 2026), online: real accounts on the Firebase
// emulator, the real online code (js/market/fire-moves.js, fire-keep.js) and the real firestore.rules. The copy leaves the
// seller's save when listed, comes back on cancel, and lands in the buyer's save exactly as it was; the seller collects.
// Run: npm run test:bench-cloud (or emulators:exec with this file). Other ports: EMU_FS=8686 EMU_AUTH=9699.
import { test, expect } from '@playwright/test';
import { plant } from './emu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const FS_PORT = +(process.env.EMU_FS || 8080), AUTH_PORT = +(process.env.EMU_AUTH || 9099);
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:' + FS_PORT, AUTH = 'http://127.0.0.1:' + AUTH_PORT;
const SKIP = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const plain = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? +v.integerValue
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : v.stringValue);
const docs = async (request, col) => ((await (await request.get(DOCS + '/' + col + '?pageSize=300', { headers: SKIP })).json()).documents || [])
  .map((d) => Object.assign(plain({ mapValue: { fields: d.fields } }), { _id: d.name.split('/').pop() }));
const player = async (request, name) => (await docs(request, 'players')).find((p) => p.name === name);
const copies = async (request, name, cardId) => (((await player(request, name)).copies || {})[cardId] || []).map((c) => c.uid).sort();

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.post(DOCS + '/allowlist?documentId=gandalf@test.nl', { headers: SKIP, data: { fields: { admin: { booleanValue: true } } } });
  await plant(request, 'site/status', { closed: true, shut: false });   // as live: every rule also reads the switch
});

async function join(browser, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = []; page.refused = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/permission|PERMISSION/.test(m.text())) page.refused.push(m.text()); });
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return page;
}
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
const call = (page, method, ...args) => page.evaluate(([m, a]) => MarketService[m](...a), [method, args]);
const giveRaw = (page, list) => page.evaluate((l) => MosjesSave.changeMe((p) => l.forEach(([id, finish, uid]) =>
  MosjesCopies.put(p, id, { finish, scores: { centering: 9, corners: 9, surface: 8, print: 9, v: 2 }, got: 1, uid }))), list);

test('raw card for sale: listed (it leaves the save), bought (exactly that copy), the seller collects; cancel brings it back; the rules hold', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await join(browser, 'coert@test.nl', 'Coert');
  await giveRaw(a, [['ming-natural', 'holo', 'g-holo'], ['binti-sharp-tongue', 'wavey', 'g-wavey']]); await saved(a);
  const mine = ((await player(request, 'Gandalf')).copies['ming-natural'] || []).find((c) => c.uid === 'g-holo');
  const coinsA = (await player(request, 'Gandalf')).coins, coinsB = (await player(request, 'Coert')).coins;

  // list: the copy leaves Gandalf's save in the same write
  const r = await call(a, 'listCard', 'ming-natural', 'g-holo', 400);
  expect(r.error).toBeUndefined();
  await saved(a);
  expect(await copies(request, 'Gandalf', 'ming-natural')).not.toContain('g-holo');
  const [l] = await docs(request, 'listings');
  expect(l.card.copy).toEqual(mine);
  expect(l.slab).toBeUndefined();

  // Coert sees it on the card's page and buys it: exactly that copy, coins down by the price, no undo
  const card = await call(b, 'getCard', 'ming-natural');
  expect(card.listings.map((x) => x.id)).toEqual([r.listing.id]);
  const got = await call(b, 'buyListing', r.listing.id);
  expect(got.error).toBeUndefined();
  expect(got.card.copy.uid).toBe('g-holo');
  await saved(b);
  expect((await player(request, 'Coert')).copies['ming-natural'].find((c) => c.uid === 'g-holo')).toEqual(mine);
  expect((await player(request, 'Coert')).coins).toBe(coinsB - 400);
  const sale = (await docs(request, 'sales')).find((s) => s._id === 'L' + r.listing.id);
  expect(sale).toMatchObject({ kind: 'listing', raw: true, cardId: 'ming-natural', finish: 'holo', price: 400 });
  expect(sale.undoFrom).toBeUndefined();

  // Gandalf's game collects the coins by itself
  await expect.poll(async () => (await player(request, 'Gandalf')).coins, { timeout: 30000 }).toBe(coinsA + 400);
  await expect.poll(async () => (await docs(request, 'listings'))[0].paid, { timeout: 30000 }).toBe(true);

  // cancel: the copy comes back exactly as it was
  const before = ((await player(request, 'Gandalf')).copies['binti-sharp-tongue'] || []).find((c) => c.uid === 'g-wavey');
  const r2 = await call(a, 'listCard', 'binti-sharp-tongue', 'g-wavey', 100000);
  expect(r2.error).toBeUndefined();
  await saved(a);
  expect(await copies(request, 'Gandalf', 'binti-sharp-tongue')).not.toContain('g-wavey');
  expect((await call(a, 'cancelListing', r2.listing.id)).cancelled).toBe(true);
  await saved(a);
  expect(((await player(request, 'Gandalf')).copies['binti-sharp-tongue'] || []).find((c) => c.uid === 'g-wavey')).toEqual(before);
  expect((await docs(request, 'listings')).map((x) => x._id)).toEqual([r.listing.id]);

  // a copy in the deck can't be listed
  await a.evaluate(() => MosjesSave.changeMe((p) => MosjesDeck.ensure(p)));
  await saved(a);
  const deckUid = await a.evaluate(() => MosjesSave.me().deck[0]);
  const deckCard = await a.evaluate((u) => Object.keys(MosjesSave.me().copies).find((id) => MosjesSave.me().copies[id].some((c) => c.uid === u)), deckUid);
  expect((await call(a, 'listCard', deckCard, deckUid, 50)).error).toContain('deck');

  // by hand: a listing that holds a card still in the save, or a buy that does not take the copy, is refused
  const tamper = await a.evaluate(async () => {
    const F = MosjesFire, fs = F.fs(), c = MosjesSave.me().copies['binti-sharp-tongue'].find((x) => x.uid === 'g-wavey');
    try { await fs.setDoc(F.ref('listings/fake'), { card: { cardId: 'binti-sharp-tongue', copy: c }, seller: F.uid, sellerName: 'Gandalf', price: 5, at: 1, status: 'open' }); return 'written'; }
    catch (e) { return e.code; }
  });
  expect(tamper).toBe('permission-denied');
  const r3 = await call(a, 'listCard', 'binti-sharp-tongue', 'g-wavey', 10);
  expect(r3.error).toBeUndefined();
  await saved(a);
  const steal = await b.evaluate(async (id) => {
    const F = MosjesFire, fs = F.fs();
    try { await fs.updateDoc(F.ref('listings/' + id), { status: 'sold', buyer: F.uid, buyerName: 'Coert', soldAt: 1 }); return 'written'; }
    catch (e) { return e.code; }
  }, r3.listing.id);
  expect(steal).toBe('permission-denied');

  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});
