// Gandalf, 18 Dec 2026: "bug? i cant seem to cancel this" (Slab Vault, a slab FOR SALE, button "Your listing").
// A seller can always cancel a listing, from the Vault slab page and from the Market, for a listing made by the old game
// (with an end time, like Gandalf's Flightsim Coert of 14 Dec) and one made by the new game (no end time). The slab comes
// back in the vault, the listing is gone, nothing else changes.
// Run: npm run test:bench-cloud (or emulators:exec + playwright.cloud.config.cjs market-cancel)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const SLAB = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', at: 1, cert: 141, scores: { centering: 10, corners: 8.5, surface: 9.5, print: 7, v: 3 } });

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

async function join(browser, email, name, slabs) {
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
  await page.evaluate((list) => MosjesSave.changeMe((p) => { p.coins = 5000; list.forEach((s) => p.slabs.push(s)); }), slabs);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  return page;
}
const v = (x) => (typeof x === 'string' ? { stringValue: x } : typeof x === 'boolean' ? { booleanValue: x }
  : Number.isInteger(x) ? { integerValue: String(x) } : typeof x === 'number' ? { doubleValue: x }
  : { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, y]) => [k, v(y)])) } });
/* A listing as the old game wrote it (14 Dec): with `ends`, 7 days after `at`. */
async function oldListing(request, page, slab, price) {
  const uid = await page.evaluate(() => MosjesSave.cloud.uid()), now = await page.evaluate(() => MarketService.now());
  const r = await request.post(DOCS + '/listings', { headers: OWNER,
    data: { fields: v({ slab, seller: uid, sellerName: 'Gandalf', price, at: now - 4 * 864e5, ends: now + 3 * 864e5, status: 'open' }).mapValue.fields } });
  expect(r.ok()).toBe(true);
  const id = (await r.json()).name.split('/').pop();
  await page.evaluate(([sid, lid]) => MosjesSave.changeMe((p) => { p.slabs.find((s) => s.id === sid).listing = lid; }), [slab.id, id]);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  return id;
}
const listings = async (request) => ((await (await request.get(DOCS + '/listings', { headers: OWNER })).json()).documents || []).length;
const slabOf = (page, id) => page.evaluate((x) => MosjesSave.me().slabs.find((s) => s.id === x) || null, id);

const yes = async (page) => { await page.locator('.mk-confirm [data-c=yes]').click(); };
/* The Vault slab page: a "Cancel listing" button right there (Gandalf, 18 Dec). */
async function cancelOnVaultPage(page, slabId) {
  await page.evaluate(() => { location.hash = 'slabs'; });
  await page.evaluate((id) => MosjesSlabs.open(id), slabId);
  await expect(page.locator('#screen .slab-listed')).toContainText('For sale');
  await page.locator('#screen [data-do=unlist]').click();
  await yes(page);
  await expect(page.locator('#screen .slab-listed')).toHaveCount(0, { timeout: 15000 });
  await expect(page.locator('#screen [data-do=put-up]')).toBeVisible();
}
/* "Your listing" → the sell sheet → Cancel listing. */
async function cancelOnSellSheet(page, slabId) {
  await page.evaluate(() => { location.hash = 'slabs'; });
  await page.evaluate((id) => MosjesSlabs.open(id), slabId);
  await expect(page.locator('#screen [data-do=sell]')).toHaveText('Your listing');
  await page.locator('#screen [data-do=sell]').click();
  const cancel = page.locator('#screen .mk-listed [data-do=cancel]');
  await expect(cancel).toBeVisible({ timeout: 15000 });
  await cancel.click();
  await expect(page.locator('#screen .mk-msg')).toContainText('Listing cancelled');
}
const two = (browser) => join(browser, 'gandalf@test.nl', 'Gandalf', [SLAB('coert', 'flightsim-coert', 7, 'holo'), SLAB('ron', 'ronald-master-chef', 7.5, 'holo')]);
async function listBoth(request, g) {
  await oldListing(request, g, SLAB('coert', 'flightsim-coert', 7, 'holo'), 1337);
  expect((await g.evaluate(() => MarketService.listForPlayers('ron', 50))).error).toBeUndefined();
  expect(await listings(request)).toBe(2);
}
async function allBack(request, g) {
  await expect.poll(() => listings(request)).toBe(0);
  await g.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const slabs = await g.evaluate(() => MosjesSave.me().slabs);
  expect(slabs.map((s) => s.id).sort()).toEqual(['coert', 'ron']);
  expect(slabs.filter((s) => s.listing)).toEqual([]);
}

test('the Vault page: Cancel listing right there, for an old listing (with an end time) and a new one', async ({ browser, request }) => {
  const g = await two(browser);
  await listBoth(request, g);
  await g.waitForTimeout(2000);   // the sign-in heal has run by now: it must not unlock a slab that is still listed
  expect((await slabOf(g, 'coert')).listing).toBeTruthy();
  await cancelOnVaultPage(g, 'coert');
  await cancelOnVaultPage(g, 'ron');
  await allBack(request, g);
  expect(g.errors).toEqual([]);
});

test('"Your listing" leads to the sell sheet with Cancel listing, for both', async ({ browser, request }) => {
  const g = await two(browser);
  await listBoth(request, g);
  await cancelOnSellSheet(g, 'coert');
  await cancelOnSellSheet(g, 'ron');
  await allBack(request, g);
  expect(g.errors).toEqual([]);
});

test('the Market: both your listings lead From players, and Take down works for both', async ({ browser, request }) => {
  const g = await two(browser);
  await listBoth(request, g);
  await g.evaluate(() => { location.hash = 'market'; });
  const mine = g.locator('#screen .mk-from .mine');   // From players, yours first (21 Dec)
  const down = async () => { await mine.first().click(); await g.locator('.mk-look [data-look=go]', { hasText: 'Take down' }).click(); await yes(g); };
  await expect(mine).toHaveCount(2);
  await down();
  await expect(mine).toHaveCount(1);
  await down();
  await expect(mine).toHaveCount(0);
  await allBack(request, g);
  expect(g.errors).toEqual([]);
});

test('a slab whose listing is already gone is never stuck "For sale": Cancel just frees it', async ({ browser, request }) => {
  const g = await two(browser);
  const id = await oldListing(request, g, SLAB('coert', 'flightsim-coert', 7, 'holo'), 1337);
  await g.evaluate(() => { location.hash = 'market'; });   // the Market starts and settles first: the listing is still there
  await expect(g.locator('#screen .mk-from .mine')).toHaveCount(1);
  expect((await request.delete(DOCS + '/listings/' + id, { headers: OWNER })).ok()).toBe(true);
  await cancelOnVaultPage(g, 'coert');
  expect((await slabOf(g, 'coert')).listing).toBeUndefined();
  expect(await g.evaluate(() => MosjesSave.me().slabs.length)).toBe(2);
});
