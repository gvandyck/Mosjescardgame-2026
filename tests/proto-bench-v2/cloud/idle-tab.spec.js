// Bench v2, 20 Dec 2026 (the free daily reads ran out two nights running; Gandalf: "fix the always-on listeners so tabs don't
// eat reads"). A Firestore listener is billed one read for every document that changes under it, in every open tab. A tab
// nobody looks at must stop listening (js/market/fire-pause.js) and catch up when it is looked at again; moving between
// screens must never stack listeners; a second tab of the same player that is hidden costs nothing.
// On the Firebase emulator, through the real game code. Run: npm run test:bench-cloud   (READS=1 prints the numbers)
import { test, expect } from '@playwright/test';
import { install, count } from './read-counter.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const OWNER = { Authorization: 'Bearer owner' };
const say = (...a) => { if (process.env.READS) console.log(...a); };
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

const name = (path) => 'projects/' + P + '/databases/(default)/documents/' + path;
async function commit(request, writes) {
  const r = await request.post(DOCS + ':commit', { headers: OWNER, data: { writes } });
  expect(r.ok()).toBe(true);
}
/* A market of 100 Market slabs (the records need not be playable: a read is a read). */
async function market(request) {
  const w = [];
  for (let i = 0; i < 100; i++) w.push({ update: { name: name('stock/s' + i), fields: { cardId: { stringValue: 'x' + i } } } });
  await commit(request, w);
}
/* What friends do meanwhile: 40 Market slabs change, 10 sales, and the market clock document. */
async function busyFriends(request, tag) {
  const w = [];
  for (let i = 0; i < 40; i++) w.push({ update: { name: name('stock/s' + i), fields: { cardId: { stringValue: 'x' + i }, v: { stringValue: tag } } } });
  for (let i = 0; i < 10; i++) w.push({ update: { name: name('sales/' + tag + i), fields: { t: { integerValue: String(Date.now() + i) }, kind: { stringValue: 'quick' } } } });
  w.push({ update: { name: name('market/world'), fields: { poke: { stringValue: tag } } }, updateMask: { fieldPaths: ['poke'] } });
  await commit(request, w);
}
async function player(page) {
  await install(page);
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('anna@test.nl'));
  await page.fill('#name', 'Anna');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
}
async function go(page, route) {
  await page.evaluate((r) => Shell.go(r), route);
  await expect(page.locator('body')).toHaveAttribute('data-route', route);
  await page.waitForTimeout(1500);
}
/* The tab goes to the background (another tab, the phone's home screen), or comes back. */
async function hide(page, hidden) {
  await page.evaluate((h) => {
    MosjesTabPause.AFTER = 1000;   // the real wait is a minute
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}
const reads = async (page) => (await count(page)).n;

test('a hidden Market tab stops listening, and catches up when it is looked at again', async ({ page, request }) => {
  test.setTimeout(120000);
  await market(request);
  await player(page);
  await go(page, 'market');
  await expect.poll(async () => (await count(page)).open.stock || 0).toBe(1);

  await hide(page, true);
  await page.waitForTimeout(8000);   // past PAUSE_AFTER and the check after it
  const before = await reads(page);
  await busyFriends(request, 'a');
  await page.waitForTimeout(3000);
  const hidden = (await reads(page)) - before, c = await count(page);
  say('hidden tab: reads while friends played', hidden, 'listeners left', c.live, JSON.stringify(c.open));
  expect(hidden).toBeLessThan(5);   // was 51: every change, in every open tab
  expect(c.open.stock || 0).toBe(0);

  await hide(page, false);
  await expect.poll(async () => (await count(page)).open.stock || 0).toBe(1);
  await page.waitForTimeout(2000);
  const back = await reads(page);
  await busyFriends(request, 'b');
  await page.waitForTimeout(3000);
  const seen = (await reads(page)) - back;
  say('visible again: reads for the next changes', seen);
  expect(seen).toBeGreaterThanOrEqual(40);   // live again
  await expect.poll(() => page.evaluate(() => MosjesFire.world && MosjesFire.world.poke)).toBe('b');
});

test('moving between screens never stacks listeners', async ({ page, request }) => {
  test.setTimeout(120000);
  await market(request);
  await player(page);
  const at = {};
  for (let i = 0; i < 3; i++) {
    for (const r of ['market', 'collection', 'slabs', 'dashboard']) {
      await go(page, r);
      const n = (await count(page)).live;
      (at[r] = at[r] || []).push(n);
    }
  }
  say('listeners per screen, 3 rounds', JSON.stringify(at));
  for (const r of Object.keys(at)) expect(at[r][2], r).toBeLessThanOrEqual(at[r][1]);
  expect(at.market[2]).toBeLessThan(30);
});

test('two tabs of one player: the hidden one costs nothing', async ({ page, context, request }) => {
  test.setTimeout(120000);
  await market(request);
  await player(page);
  await go(page, 'market');
  const two = await context.newPage();
  await install(two);
  await two.goto(URL + '#market');
  await expect(two.locator('body')).toHaveAttribute('data-route', 'market', { timeout: 20000 });
  await expect.poll(async () => (await count(two)).open.stock || 0).toBe(1);

  await hide(page, true);
  await page.waitForTimeout(8000);
  const a0 = await reads(page), b0 = await reads(two);
  await busyFriends(request, 'c');
  await page.waitForTimeout(3000);
  const a = (await reads(page)) - a0, b = (await reads(two)) - b0;
  say('two tabs: hidden', a, 'shown', b);
  expect(a).toBeLessThan(5);
  expect(b).toBeGreaterThanOrEqual(40);
});
