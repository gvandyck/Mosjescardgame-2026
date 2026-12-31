// Selling an expensive slab to the shop online (31 Dec 2026): from 100,000 coins the shop bargains (js/market/bargain.js).
// The real game and the real firestore.rules on the emulator. The new finishes (Elite, Trippy) go through the same move.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };
const SLAB = (id, cardId, finish) => ({ id, cardId, grade: 10, finish, holo: finish !== 'normal', at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
const saved = async (request, col) => (await (await request.get(FS + '/v1/projects/' + P + '/databases/(default)/documents/' + col, { headers: OWNER })).json()).documents || [];

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

test('a slab above 100,000 coins sells online for the offer you saw; a changed offer is refused first', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('anna@test.nl'));
  await page.fill('#name', 'Anna');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  const slabs = [SLAB('p', 'protector', 'coderegen'), SLAB('e', 'elites', 'holo'), SLAB('t', 'dikke-jonko', 'normal')];
  await page.evaluate((list) => MosjesSave.changeMe((p) => { list.forEach((s) => p.slabs.push(s)); }), slabs);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);

  const out = await page.evaluate(async () => {
    const r = {};
    for (const id of ['p', 'e', 't']) {
      const q = await MarketService.quote(id), before = MosjesSave.me().coins;
      const wrong = q.sell > 100000 ? await MarketService.quickSell(id, q.sell * 2) : null;
      const sold = await MarketService.quickSell(id, q.sell);
      r[id] = { sell: q.sell, wrong: wrong && wrong.error, coins: sold.coins, error: sold.error, up: MosjesSave.me().coins - before };
    }
    return r;
  });
  expect(out.p.sell).toBeGreaterThan(1000000);
  expect(out.p.wrong).toMatch(/changed its offer/);
  for (const id of ['p', 'e', 't']) {
    expect(out[id].error).toBeUndefined();
    expect(Math.abs(out[id].coins / out[id].sell - 1)).toBeLessThan(0.001);   // prices move by the second: a coin more or less on millions
    expect(out[id].up).toBeGreaterThanOrEqual(out[id].coins);   // a level-up may pay on top
  }
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const ids = (await saved(request, 'players'))[0].fields.slabs.arrayValue.values || [];
  expect(ids).toHaveLength(0);
  expect((await saved(request, 'sales')).map((d) => +d.fields.price.integerValue).sort((a, b) => a - b)).toEqual(['p', 'e', 't'].map((id) => out[id].coins).sort((a, b) => a - b));
  expect(errors).toEqual([]);
});
