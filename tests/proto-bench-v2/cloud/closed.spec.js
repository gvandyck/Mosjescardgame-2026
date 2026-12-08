// Bench v2 "Take a break" (Gandalf, 7 Dec 2026), on the Firebase emulator: with site/status.closed = true a player only gets
// the break page and the Market refuses their writes; the account on the allowlist (admin switch off, like Gandalf's)
// gets the whole game and can trade; setting closed = false opens it again, also on a page that is already showing it.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const SKIP_RULES = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };   // the emulator's "skip the rules" key
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const SLAB = { id: 'sa1', cardId: 'michelle-iron-tuk', grade: 9, finish: 'normal', holo: false, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } };

/* What Gandalf does in the Firebase console. */
const setClosed = async (request, closed) => expect((await request.patch(DOCS + '/site/status',
  { headers: SKIP_RULES, data: { fields: { closed: { booleanValue: closed }, shut: { booleanValue: closed } } } })).ok()).toBe(true);
const count = async (request, col) => ((await (await request.get(DOCS + '/' + col, { headers: SKIP_RULES })).json()).documents || []).length;
const signIn = (page, email) => page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
const route = (page, name) => expect(page.locator('body')).toHaveAttribute('data-route', name);

async function join(page, email, name) {
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await signIn(page, email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await route(page, 'dashboard');
  await page.evaluate((s) => MosjesSave.changeMe((p) => { p.slabs.push(s); }), SLAB);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
}
async function onlyTheBreakPage(page) {
  await route(page, 'closed');
  await expect(page.getByRole('heading', { name: 'Take a break, people.' })).toBeVisible();
  await expect(page.getByText('We will be back shortly.')).toBeVisible();
  await expect(page.locator('#screen a')).toHaveCount(0);
  await expect(page.locator('#app-nav a')).toHaveCount(0);
}

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.post(DOCS + '/allowlist?documentId=gandalf@test.nl', { headers: SKIP_RULES, data: { fields: { admin: { booleanValue: false } } } });
});

test('closed: a player gets only the break page, a tab left open cannot trade; open again: back in', async ({ page, browser, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  // A tab on older code does not watch the switch (so it never reloads itself): take the watcher out of this one.
  await page.route('**/js/app/cloud/cloud.js', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('watchSite: (cb) =>', 'watchSite: () => {}, unused: (cb) =>') });
  });
  await page.goto(URL);
  await join(page, 'anna@test.nl', 'Anna');
  expect((await page.evaluate(() => MarketService.listForPlayers('sa1', 300, 3))).error).toBeUndefined();

  await setClosed(request, true);
  const listings = await count(request, 'listings');
  await page.evaluate((s) => MosjesSave.changeMe((p) => { p.slabs.push(Object.assign({}, s, { id: 'sa2' })); }), SLAB);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);   // the save itself is not locked
  expect((await page.evaluate(() => MarketService.listForPlayers('sa2', 300, 3))).error).toContain('no permission');
  expect(await count(request, 'listings')).toBe(listings);
  const refused = await page.evaluate(async () => {
    const a = MosjesSave.cloud.api(), no = (job) => job.then(() => 'allowed', (e) => e.code);
    return [await no(a.fs.setDoc(a.fs.doc(a.db, 'market/world'), { heat: {}, offset: 0, lastTick: 1, bots: false })),
      await no(a.fs.setDoc(a.fs.doc(a.db, 'site/status'), { closed: false })),
      await a.fs.getDocs(a.fs.collection(a.db, 'listings')).then((s) => s.size)];   // reading stays open
  });
  expect(refused).toEqual(['permission-denied', 'permission-denied', listings]);

  await page.unroute('**/js/app/cloud/cloud.js');   // now on the new code
  await page.reload();
  await onlyTheBreakPage(page);
  for (const hash of ['dashboard', 'market', 'game', 'game/bot', 'collection']) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await onlyTheBreakPage(page);
  }
  // Someone new, not signed in: the same page, with only the small sign-in.
  const other = await (await browser.newContext()).newPage();
  await other.goto(URL + '#market');
  await onlyTheBreakPage(other);
  await expect(other.getByRole('button', { name: 'Owner sign-in' })).toBeVisible();
  await signIn(other, 'stranger@test.nl');
  await expect(other.getByRole('button', { name: 'Use another account' })).toBeVisible();
  await onlyTheBreakPage(other);

  await setClosed(request, false);   // the one switch
  await route(page, 'dashboard');
  await expect(other.getByText('What’s your name?')).toBeVisible();
  expect((await page.evaluate(() => MarketService.listForPlayers('sa2', 300, 3))).error).toBeUndefined();
  expect(errors).toEqual([]);
  await other.context().close();
});

test('closed: the owner signs in on the break page and gets the whole game, Market included', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await setClosed(request, true);
  await page.goto(URL);
  await onlyTheBreakPage(page);
  await joinOwner(page);
  expect((await page.evaluate(() => MarketService.listForPlayers('sa1', 300, 3))).error).toBeUndefined();
  await page.evaluate(() => { location.hash = 'market'; });
  await route(page, 'market');
  await expect(page.locator('.mk-deal')).toHaveCount(3);   // the catch-up wrote the world and the deals
  const bought = await page.evaluate(async () => {
    MosjesSave.changeMe((p) => { p.coins = 100000; });
    const board = await MarketService.getBoard({ grade: 9 });
    return MarketService.buyDeal(board.deals[0].id);
  });
  expect(bought.error).toBeUndefined();
  expect(errors).toEqual([]);
});

/* The planned break (8 Dec 2026): the times are timestamps in site/status. */
const plan = async (request, fields) => expect((await request.patch(DOCS + '/site/status', { headers: SKIP_RULES, data: { fields } })).ok()).toBe(true);
const bool = (v) => ({ booleanValue: v });
const at = (inMs) => ({ timestampValue: new Date(Date.now() + inMs).toISOString() });
/* A mark that only a reload takes away. */
const mark = (page) => page.evaluate(() => { window.oldPage = true; });
const isOld = (page) => page.evaluate(() => window.oldPage === true);

test('a planned break closes by itself, counts down, and OPEN loads the page afresh with confetti', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await join(page, 'anna@test.nl', 'Anna');
  await plan(request, { closed: bool(true), from: at(5000), opens: at(16000) });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'closed', { timeout: 15000 });   // by itself, at `from`
  await onlyTheBreakPage(page);
  await expect(page.locator('.closed-count')).toHaveText(/^00:\d\d$/);
  await mark(page);
  const open = page.getByRole('button', { name: 'OPEN' });
  await expect(open).toBeVisible({ timeout: 25000 });
  await open.click();
  await expect(page.locator('.open-party')).toBeAttached({ timeout: 15000 });
  await route(page, 'dashboard');
  expect(await isOld(page)).toBe(false);
  expect(errors).toEqual([]);
});

test('on the day: shut with a countdown; it stays closed past the time until shut goes off, then OPEN', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await join(page, 'anna@test.nl', 'Anna');
  await plan(request, { shut: bool(true), closed: bool(true), opens: at(15000) });
  const t0 = Date.now();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'closed', { timeout: 15000 });
  console.log('closed after ' + (Date.now() - t0) + ' ms');
  await onlyTheBreakPage(page);
  await expect(page.locator('.closed-count')).toBeVisible();
  await mark(page);
  await page.waitForTimeout(Math.max(0, t0 + 17000 - Date.now()));   // the time has passed, the work is not done: still closed, no button
  await onlyTheBreakPage(page);
  await expect(page.getByRole('button', { name: 'OPEN' })).toBeHidden();
  await plan(request, { shut: bool(false), closed: bool(true), opens: at(-1000) });
  await page.getByRole('button', { name: 'OPEN' }).click();
  await route(page, 'dashboard');
  expect(await isOld(page)).toBe(false);
  expect(errors).toEqual([]);
});

test('a page that missed the whole break loads itself again', async ({ page, request }) => {
  await page.goto(URL);
  await join(page, 'anna@test.nl', 'Anna');
  await mark(page);
  await page.waitForTimeout(3000);
  await plan(request, { closed: bool(false), opens: at(0) });   // it never saw the game closed
  await expect.poll(() => isOld(page).catch(() => true), { timeout: 15000 }).toBe(false);
  await route(page, 'dashboard');
});

async function joinOwner(page) {
  await signIn(page, 'gandalf@test.nl');
  await page.fill('#name', 'Gandalf');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await route(page, 'dashboard');
  await page.evaluate((s) => MosjesSave.changeMe((p) => { p.slabs.push(s); }), SLAB);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
}
