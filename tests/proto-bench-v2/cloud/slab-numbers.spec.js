// Bench v2 slab numbers online (Gandalf, 8 Dec 2026): two friends' accounts on the Firebase emulator, the real game and the
// real firestore.rules. One cert counter for everything; a "No." for every 10; a refused claim is never silent.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };
const BASE = FS + '/v1/projects/' + P + '/databases/(default)/documents/';
const plain = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? +v.integerValue
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : v.stringValue);
async function docs(request, col) {
  const r = await request.get(BASE + col + '?pageSize=300', { headers: OWNER });
  return ((await r.json()).documents || []).map((d) => Object.assign(plain({ mapValue: { fields: d.fields } }), { _id: d.name.split('/').pop() }));
}

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});
const tune = (request, everyDays) => request.patch(BASE + 'config/market', { headers: OWNER,
  data: { fields: { npcs: { mapValue: { fields: { boosterEveryDays: { integerValue: String(everyDays) } } } } } } });

async function join(browser, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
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
  return page;
}
/* Grade one Kannetje Melk 10 in `finish` with the game's own send → reveal. */
const gradeTen = (page, finish) => page.evaluate(async (fin) => {
  const C = MosjesCopies, id = 'kannetje-melk';
  MosjesSave.changeMe((p) => { p.coins = 100000; C.add(p, id, fin); const l = p.copies[id]; l[l.length - 1].scores = C.scoresFor(10, Math.random); });
  const r = await MosjesSlabs.send(id, MosjesSave.me().copies[id].length - 1);
  if (r.error) return r;
  MosjesSlabs.rush(r.sent.id);
  return MosjesSlabs.reveal(r.sent.id);
}, finish);

test('two accounts share one cert counter and one No. list per version', async ({ browser, request }) => {
  expect((await tune(request, 1e9)).ok()).toBe(true);
  const anna = await join(browser, 'anna@test.nl', 'Anna'), bob = await join(browser, 'bob@test.nl', 'Bob');
  const made = [await gradeTen(anna, 'normal'), await gradeTen(bob, 'normal'), await gradeTen(anna, 'normal'), await gradeTen(bob, 'holo')];
  expect(made.map((s) => s.cert)).toEqual([1, 2, 3, 4]);
  expect(made.map((s) => s.topper.no)).toEqual([1, 2, 3, 1]);

  // A Daily Deal turned into a Normal 10: the next cert and the next No.; undone and bought again it keeps the No.
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deal')).toHaveCount(3);
  const deal = await anna.evaluate(() => MarketService.getWeeklyDeals().then((w) => w.deals[0]));
  const fields = { cardId: { stringValue: 'kannetje-melk' }, finish: { stringValue: 'normal' }, grade: { integerValue: '10' } };
  expect((await request.patch(BASE + 'weeklyDeals/' + deal.id + '?updateMask.fieldPaths=cardId&updateMask.fieldPaths=finish&updateMask.fieldPaths=grade', { headers: OWNER, data: { fields } })).ok()).toBe(true);
  await expect.poll(() => anna.evaluate((id) => MarketService.getWeeklyDeals().then((w) => w.deals.find((d) => d.id === id).grade), deal.id)).toBe(10);
  const first = await anna.evaluate((id) => MarketService.buyDeal(id), deal.id);
  expect([first.error, first.slab.cert, first.slab.topper.no]).toEqual([undefined, 5, 4]);
  expect((await anna.evaluate((id) => MarketService.undoBuy(id), first.slab.id)).error).toBeUndefined();
  const again = await anna.evaluate((id) => MarketService.buyDeal(id), deal.id);
  expect([again.error, again.slab.cert, again.slab.topper.no]).toEqual([undefined, 6, 4]);

  // The No. is on the Market shelf, and on the friend's profile.
  expect((await anna.evaluate((id) => MarketService.quickSell(id), made[0].id)).error).toBeUndefined();
  await bob.goto(URL + '#market');
  await expect(bob.locator('.mk-shelf-item .sl-no').first()).toHaveText('No. 1');
  await expect.poll(async () => (await docs(request, 'benchProfiles')).flatMap((p) => p.showcase.map((s) => s.no)).length).toBeGreaterThanOrEqual(4);
  await anna.goto(URL + '#profile');
  await anna.locator('#screen [data-pf-friend]').first().click();
  await expect(anna.locator('#screen .pf-show .sl-no').first()).toBeVisible();
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

test('the traders’ boosters take their certs one by one from the same counter', async ({ browser, request }) => {
  expect((await tune(request, 1e9)).ok()).toBe(true);
  const anna = await join(browser, 'anna@test.nl', 'Anna');
  await anna.goto(URL + '#market');
  await expect(anna.locator('.mk-deals .mk-deal')).toHaveCount(3);
  expect((await tune(request, 1)).ok()).toBe(true);
  expect((await request.patch(BASE + 'market/world?updateMask.fieldPaths=offset', { headers: OWNER, data: { fields: { offset: { integerValue: String(24 * 3600e3) } } } })).ok()).toBe(true);
  await anna.goto(URL + '#dashboard');
  await expect(anna.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await anna.goto(URL + '#market');
  await expect.poll(async () => (await docs(request, 'stock')).length).toBeGreaterThanOrEqual(8);
  const stock = await docs(request, 'stock'), certs = stock.map((x) => x.cert);
  expect(new Set(certs).size).toBe(certs.length);
  expect((await docs(request, 'market')).find((d) => d._id === 'certs').n).toBe(Math.max(...certs));
  expect(anna.errors).toEqual([]);
});

test('a claim the rules refuse is shown, and the card waits at the grader', async ({ browser, request }) => {
  expect((await tune(request, 1e9)).ok()).toBe(true);
  const anna = await join(browser, 'anna@test.nl', 'Anna');
  const id = await anna.evaluate(async () => {
    const C = MosjesCopies, card = 'kannetje-melk';
    MosjesSave.changeMe((p) => { p.coins = 1000; C.add(p, card, 'normal'); const l = p.copies[card]; l[l.length - 1].scores = C.scoresFor(10, Math.random); });
    const r = await MosjesSlabs.send(card, MosjesSave.me().copies[card].length - 1);
    // a slab id longer than the rules allow in a list: this claim is refused
    MosjesSave.changeMe((p) => { const g = p.slabVault.grading[0]; g.id = g.slab.id = 's'.repeat(61); });
    MosjesSlabs.rush();
    return 's'.repeat(61);
  });
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  expect(await anna.evaluate((x) => MosjesSlabs.reveal(x), id)).toBe(null);
  await expect(anna.getByText('The grader could not be reached. Try again in a moment.')).toBeVisible();
  expect(await anna.evaluate(() => [MosjesSlabs.grading().length, MosjesSave.me().slabs.length])).toEqual([1, 0]);

  // Shut game: no cert, so nothing is paid and the card stays yours.
  expect((await request.patch(BASE + 'site/status', { headers: OWNER, data: { fields: { shut: { booleanValue: true } } } })).ok()).toBe(true);
  const refused = await anna.evaluate(async () => {
    const C = MosjesCopies, card = 'kannetje-melk';
    MosjesSave.changeMe((p) => { C.add(p, card, 'normal'); });
    const before = [MosjesSave.me().coins, MosjesSave.me().collection[card]];
    const r = await MosjesSlabs.send(card, 0);
    return { error: r.error, same: JSON.stringify(before) === JSON.stringify([MosjesSave.me().coins, MosjesSave.me().collection[card]]) };
  }).catch((e) => ({ reloaded: String(e) }));
  if (!refused.reloaded) expect(refused).toEqual({ error: 'The grader could not be reached. Try again in a moment.', same: true });
});
