// Bench v2 online: a trade offer pops up at the other player while they are on any page, without a reload (Gandalf, 1 Jan
// 2027: "give the other player a notification. i keep missing it lol"). Real accounts on the Firebase emulator, the real rules.
// Run: npm run test:bench-cloud. On one device and how it looks: ../offer-alert.spec.js.
import { test, expect } from '@playwright/test';
import { plant } from './emu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const FS_PORT = +(process.env.EMU_FS || 8080), AUTH_PORT = +(process.env.EMU_AUTH || 9099);
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:' + FS_PORT, AUTH = 'http://127.0.0.1:' + AUTH_PORT;
const SKIP = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.post(DOCS + '/allowlist?documentId=gandalf@test.nl', { headers: SKIP, data: { fields: { admin: { booleanValue: true } } } });
  /* As live: the open / closed switch exists, so every rule also reads it (it counts towards a rule's 1000 steps). */
  await plant(request, 'site/status', { closed: true, shut: false });
});

const route = (page) => page.locator('body');
async function join(browser, email, name, slabs) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = []; page.refused = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/permission|PERMISSION|\[swap\]|swap not readable/.test(m.text())) page.refused.push(m.text()); });
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(route(page)).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate((list) => {
    const mk = (s) => Object.assign({ grade: 9, finish: 'normal', holo: false, at: 1, scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } }, s);
    MosjesSave.changeMe((p) => { p.slabs = list.map(mk); });
  }, slabs);
  await saved(page);
  return page;
}
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
const call = (page, method, ...args) => page.evaluate(([m, a]) => MarketService[m](...a), [method, args]);
const go = async (page, r) => { await page.evaluate((x) => Shell.go(x), r); await expect(route(page)).toHaveAttribute('data-route', r); };

test('the offer, the counter and the take-back reach the other player at once', async ({ browser }) => {
  /* Not the admin's address: an admin also gets the usage alert here, over the bottom of the page. */
  const a = await join(browser, 'mil@test.nl', 'Gandalf', [{ id: 'a', cardId: 'kannetje-melk', cert: 4711 }, { id: 'b', cardId: 'gandoe-cloude-wizard', cert: 4712 }]);
  const b = await join(browser, 'coert@test.nl', 'Coert', [{ id: 'c', cardId: 'gandoe-destroyer', cert: 801 }, { id: 'd', cardId: 'kannetje-melk', cert: 802 }]);
  const post = (await call(a, 'swapPost', 'a')).post.id;
  await saved(a);
  /* A page opened straight away, not Home: it listens there too. */
  await a.goto(URL + '#collection');
  await a.reload();
  await expect(route(a)).toHaveAttribute('data-route', 'collection', { timeout: 20000 });
  await expect(a.locator('.of-bar')).toHaveCount(0);

  await call(b, 'getSwaps');
  const r = await call(b, 'swapOffer', post, ['c']);
  expect(r.error).toBeUndefined();
  await expect(a.locator('.of-bar')).toContainText('Coert makes you an offer', { timeout: 20000 });
  await expect(b.locator('.of-bar')).toHaveCount(0);   // not for the one who sent it

  /* Coert takes it back: nothing to look at any more. Then offers again. */
  expect((await call(b, 'swapWithdraw', r.offer.id)).error).toBeUndefined();
  await expect(a.locator('.of-bar')).toHaveCount(0, { timeout: 20000 });
  const again = await call(b, 'swapOffer', post, ['c']);
  expect(again.error).toBeUndefined();
  await a.locator('.of-bar [data-of=see]').click({ timeout: 20000 });
  await expect(a.locator('.sw-offer')).toContainText('Coert makes you an offer', { timeout: 20000 });
  await expect(a.locator('.of-bar')).toHaveCount(0);

  await go(b, 'deck');
  expect((await call(a, 'swapCounter', again.offer.id, { slabs: ['c', 'd'], coins: 0, topUp: 0, cards: false, more: [] })).error).toBeUndefined();
  await expect(b.locator('.of-bar')).toContainText('Gandalf sends a counter offer', { timeout: 20000 });
  await go(a, 'collection');
  await a.waitForTimeout(1000);
  await expect(a.locator('.of-bar')).toHaveCount(0);   // seen, and now it is Coert's turn
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]); expect(b.refused).toEqual([]);
});
