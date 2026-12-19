// Bench v2, 19 Dec 2026 ("read less", after the free daily quota ran out): how many Firestore reads one page load costs, on a
// market the size of the live one (300 loose-card records, 100 Market slabs, 300 sales). The live Market (every record,
// kept up to date) is only read on the Market screens; elsewhere the game reads a handful of documents.
// On the Firebase emulator, through the real game code. Run: npm run test:bench-cloud   (READS=1 prints the numbers)
import { test, expect } from '@playwright/test';
import { install, count } from './read-counter.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const OWNER = { Authorization: 'Bearer owner' };
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

/* A market as big as the live one on 19 Dec. The records need not be playable: a read is a read. */
async function bigMarket(request) {
  const w = [];
  const doc = (path, fields) => w.push({ update: { name: 'projects/' + P + '/databases/(default)/documents/' + path, fields } });
  for (let i = 0; i < 300; i++) doc('loose/x' + i + '_normal', { list: { arrayValue: { values: [] } } });
  for (let i = 0; i < 100; i++) doc('stock/s' + i, { cardId: { stringValue: 'x' + i }, grade: { integerValue: '9' } });
  for (let i = 0; i < 300; i++) doc('sales/S' + i, { t: { integerValue: String(1000 + i) }, kind: { stringValue: 'quick' } });
  for (let i = 0; i < w.length; i += 400) {
    const r = await request.post(DOCS + ':commit', { headers: OWNER, data: { writes: w.slice(i, i + 400) } });
    expect(r.ok()).toBe(true);
  }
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
/* One page load straight onto a screen, then a quiet moment: what did it read? */
async function load(page, route) {
  await page.goto(URL + '#' + route);
  await expect(page.locator('body')).toHaveAttribute('data-route', route, { timeout: 20000 });
  await page.waitForTimeout(4000);
  const r = await count(page);
  if (process.env.READS) console.log(route.padEnd(10), r.n, JSON.stringify(Object.entries(r.by).sort((a, b) => b[1] - a[1]).slice(0, 12)));
  return r.n;
}

test('reads per page load: the big live market only on the Market screen', async ({ page, request }) => {
  test.setTimeout(120000);
  await bigMarket(request);
  await player(page);
  const n = {};
  for (const r of ['dashboard', 'collection', 'profile', 'market']) n[r] = await load(page, r);
  expect(n.dashboard).toBeLessThan(150);
  expect(n.collection).toBeLessThan(150);
  expect(n.profile).toBeLessThan(150);
  expect(n.market).toBeLessThan(560);   // 300 loose + 100 stock + 50 sales + the rest; was ~760
});
