// Bench v2, 19 Dec 2026 (Gandalf: "add a 'sell multiple' multi select for vault slab sales"). In the Slab Vault: Select,
// tick slabs, then "Sell to the shop" (each at today's shop price) or "List on the Market" (each with its own price).
// Every slab goes through the same one-slab transaction as before (MarketService.quickSell / listForPlayers), one by one.
// On the Firebase emulator, through the real game code and the real firestore.rules. Run: npm run test:bench-cloud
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
const SLAB = (id, cardId, grade, finish) => ({ id, cardId, grade, finish: finish || 'normal', holo: !!finish, at: 1 + id.length, cert: 1,
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 } });
const SLABS = [SLAB('v1', 'michelle-iron-tuk', 9), SLAB('v2', 'jeffrey-strongman', 8), SLAB('v3', 'kannetje-melk', 10, 'holo'),
  SLAB('v4', 'gandoe-cloude-wizard', 7), SLAB('v5', 'michelle-iron-tuk', 8.5), SLAB('v6', 'jeffrey-strongman', 9)];

const num = (n) => ({ integerValue: String(n) });
const range = (n) => ({ arrayValue: { values: [num(n), num(n)] } });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  // No traders' boosters or rivals here: they would add or take slabs on their own.
  await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/config/market', { headers: OWNER,
    data: { fields: { npcs: { mapValue: { fields: { boosterEveryDays: num(1e9), takeHours: { mapValue: { fields: { big: range(1000), other: range(1000) } } } } } } } } });
});

async function player(page) {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('anna@test.nl'));
  await page.fill('#name', 'Anna');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate((list) => MosjesSave.changeMe((p) => { list.forEach((s) => p.slabs.push(s)); p.slabVault = Object.assign({}, p.slabVault, { featured: 'v3' }); }), SLABS);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await page.evaluate(() => { location.hash = '#slabs'; });
  await expect(page.locator('#screen .slab-grid')).toBeVisible();
}
const tick = (page, id) => page.locator('#screen .slab-tile[data-tick="' + id + '"]').click();
const server = async (request) => (await docs(request, 'players'))[0];

test('select 3 slabs and sell them to the shop: coins in once, slabs gone, the showcase one too', async ({ page, request }) => {
  await player(page);
  const before = await page.evaluate(() => MosjesSave.me().coins);
  await page.locator('#screen [data-do=select]').click();
  await expect(page.locator('.vs-bar')).toBeVisible();
  await expect(page.locator('.vs-bar .vs-n')).toHaveText('0 slabs');
  for (const id of ['v1', 'v3', 'v4']) await tick(page, id);   // v3 is the showcase slab, a holo 10: no guarding
  await expect(page.locator('#screen .slab-tile[data-tick="v1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.vs-bar .vs-n')).toHaveText('3 slabs');
  await page.locator('.vs-bar [data-vs=shop]').click();
  const pop = page.locator('.mk-confirm.vs-pop');
  await expect(pop.locator('h3')).toHaveText('Sell 3 slabs to the shop?');
  await expect(pop.locator('.vs-list li')).toHaveCount(3);
  const total = +(await pop.locator('.vs-total').getAttribute('data-coins'));
  expect(total).toBeGreaterThan(0);
  await pop.locator('[data-c=yes]').click();
  await expect(page.locator('#screen .vs-done')).toContainText('Sold 3 slabs');
  const p = await page.evaluate(() => { const p = MosjesSave.me(); return { coins: p.coins, ids: p.slabs.map((s) => s.id), featured: p.slabVault.featured }; });
  expect(p.ids.sort()).toEqual(['v2', 'v5', 'v6']);
  expect(p.coins).toBe(before + total);
  expect(p.featured).not.toBe('v3');
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const s = await server(request);
  expect(s.slabs.map((x) => x.id).sort()).toEqual(['v2', 'v5', 'v6']);
  expect(s.coins).toBe(before + total);
  const sales = (await docs(request, 'sales')).filter((x) => x.kind === 'quick');
  expect(sales.length).toBe(3);   // one sale row per slab: never paid twice
  expect(sales.reduce((a, x) => a + x.price, 0)).toBe(total);
  expect(page.errors).toEqual([]);
});

test('select 3 slabs and list them on the Market, each at its own edited price', async ({ page, request }) => {
  await player(page);
  const before = await page.evaluate(() => MosjesSave.me().coins);
  await page.locator('#screen [data-do=select]').click();
  for (const id of ['v2', 'v5', 'v6']) await tick(page, id);
  await page.locator('.vs-bar [data-vs=market]').click();
  const pop = page.locator('.mk-confirm.vs-pop');
  await expect(pop.locator('h3')).toHaveText('List 3 slabs on the Market?');
  const field = (id) => pop.locator('[data-vs-price="' + id + '"]');
  for (const id of ['v2', 'v5', 'v6']) expect(+(await field(id).inputValue())).toBeGreaterThanOrEqual(1);   // the suggested price
  await field('v2').fill('0');
  await expect(pop.locator('[data-c=yes]')).toBeDisabled();   // the lowest price is 1 coin
  const want = { v2: 11, v5: 22, v6: 33 };
  for (const id of Object.keys(want)) await field(id).fill(String(want[id]));
  await expect(pop.locator('[data-c=yes]')).toBeEnabled();
  await pop.locator('[data-c=yes]').click();
  await expect(page.locator('#screen .vs-done')).toContainText('Listed 3 slabs');
  const mine = await page.evaluate(() => MosjesSave.me().slabs.filter((s) => s.listing).map((s) => s.id).sort());
  expect(mine).toEqual(['v2', 'v5', 'v6']);
  expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(before);
  const listings = (await docs(request, 'listings')).filter((l) => l.status === 'open');
  expect(Object.fromEntries(listings.map((l) => [l.slab.id, l.price]))).toEqual(want);
  await expect(page.locator('#screen .slab-tile[data-open="v2"] .pin.sale')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('quota exceeded halfway: the queue stops with a plain message, nothing paid twice or lost', async ({ page, request }) => {
  await player(page);
  const before = await page.evaluate(() => MosjesSave.me().coins);
  await page.locator('#screen [data-do=select]').click();
  for (const id of ['v1', 'v2', 'v4']) await tick(page, id);
  await page.locator('.vs-bar [data-vs=shop]').click();
  const pop = page.locator('.mk-confirm.vs-pop');
  await expect(pop.locator('.vs-list li')).toHaveCount(3);
  // From the first sale on, every request is refused like the live database on 19 Dec.
  await page.route(/127\.0\.0\.1:8080\//, (route) => route.fulfill({ status: 429, contentType: 'application/json',
    body: JSON.stringify({ error: { code: 429, message: 'Quota exceeded.', status: 'RESOURCE_EXHAUSTED' } }) }));
  await pop.locator('[data-c=yes]').click();
  await expect(page.locator('#screen .vs-done')).toContainText('too busy right now', { timeout: 60000 });
  await expect(page.locator('.vs-run')).toBeHidden();
  const p = await page.evaluate(() => ({ coins: MosjesSave.me().coins, n: MosjesSave.me().slabs.length }));
  expect(p).toEqual({ coins: before, n: 6 });
  await page.unroute(/127\.0\.0\.1:8080\//);
  expect((await server(request)).slabs.length).toBe(6);
});

test('a reload halfway: the rest still goes after the reload, each slab sold and paid once', async ({ page, request }) => {
  page.on('dialog', (d) => d.accept());
  await player(page);
  const before = await page.evaluate(() => MosjesSave.me().coins);
  // Each move waits a little, so there is time to reload in the middle.
  await page.evaluate(() => { const act = MosjesFire.act; MosjesFire.act = function () { const a = arguments; return new Promise((go) => setTimeout(go, 1200)).then(() => act.apply(this, a)); }; });
  await page.locator('#screen [data-do=select]').click();
  for (const id of ['v1', 'v2', 'v4', 'v6']) await tick(page, id);
  await page.locator('.vs-bar [data-vs=shop]').click();
  await page.locator('.mk-confirm.vs-pop [data-c=yes]').click();
  await expect(page.locator('.vs-run')).toBeVisible();
  await expect.poll(() => page.evaluate(() => MosjesSave.me().slabs.length), { intervals: [20], timeout: 20000 }).toBeLessThan(6);
  expect(await page.evaluate(() => MosjesSave.me().slabs.length)).toBeGreaterThan(2);   // really halfway
  await page.reload();
  await expect.poll(async () => (await server(request)).slabs.map((x) => x.id).sort(), { timeout: 30000 }).toEqual(['v3', 'v5']);
  await expect(page.locator('#toast')).toContainText('Sold');
  const sales = (await docs(request, 'sales')).filter((x) => x.kind === 'quick');
  expect(sales.map((x) => x.grade).length).toBe(4);   // four slabs, four sale rows
  await expect.poll(async () => (await server(request)).coins).toBe(before + sales.reduce((a, x) => a + x.price, 0));
});
