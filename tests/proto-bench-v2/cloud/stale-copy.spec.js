// An old copy of your save never overwrites a newer one (16 Dec 2026: Coert lost 824 cards, 9 slabs and 815 packs when a
// device opened with last night's copy and sent it). js/app/cloud/save-sync.js + followsOn() in firestore.rules.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, plant, join, saved, URL, DOCS, OWNER, FS, AUTH } from './emu.js';

const open = [];
const HOST = FS + '/**', cut = (r) => r.abort();
test.beforeEach(async ({ request }) => { await wipe(request); await plant(request, 'site/status', { closed: false }); });
test.afterEach(async () => { while (open.length) await open.pop().close(); });

const server = async (request) => {
  const f = (await (await request.get(DOCS + '/players', { headers: OWNER })).json()).documents[0].fields;
  return { coins: +f.coins.integerValue, frosty: +(f.packs?.mapValue.fields?.frosty?.integerValue || 0) };
};
const ready = (page) => page.waitForFunction(() => MosjesSave.cloud.state() === 'ready', null, { timeout: 60000 });
const frosty = (page) => page.evaluate(() => MosjesSave.me().packs.frosty || 0);
const buy = (page, n) => page.evaluate((x) => { MosjesSave.changeMe((p) => { p.packs.frosty = (p.packs.frosty || 0) + x; }); }, n);
/* The same account on a second device. */
async function second(browser) {
  const ctx = await browser.newContext(); open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS.split(':').pop()) });
  });
  const page = await ctx.newPage();
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('c@test.nl'));
  await ready(page);
  return page;
}

test('Coert, 16 Dec: an old device opens on a bad connection and shows the newest save', async ({ browser, request }) => {
  const old = await join(browser, open, 'c@test.nl', 'Tester');
  await saved(old);
  const ctx = old.context();
  await old.close();
  const pc = await second(browser);
  await buy(pc, 723); await saved(pc); await pc.close();

  await ctx.route(HOST, cut);
  const again = await ctx.newPage();
  await again.goto(URL);
  await again.waitForTimeout(5000);
  expect(await again.evaluate(() => MosjesSave.cloud.state())).not.toBe('ready');   // waits: no old copy on screen
  await ctx.unroute(HOST, cut);
  await ready(again); await saved(again);
  expect(await frosty(again)).toBe(723);
  expect((await server(request)).frosty).toBe(723);
});

test('A tab that missed the newer save can not overwrite it: it takes the newest one over', async ({ browser, request }) => {
  const old = await join(browser, open, 'c@test.nl', 'Tester');
  await saved(old);
  await old.evaluate(() => { const a = MosjesSave.cloud.api(); window.__send = a.savePlayer; a.savePlayer = async (...x) => { await new Promise((r) => { window.__go = r; }); return window.__send(...x); }; });
  await buy(old, 1);                       // made from the old save, still on its way
  const pc = await second(browser);
  await buy(pc, 723); await saved(pc);
  await old.evaluate(() => window.__go());
  await saved(old);
  expect(await frosty(old)).toBe(723);
  await expect(old.locator('#toast')).toContainText('newest save');
  expect((await server(request)).frosty).toBe(723);
  await old.evaluate(() => { MosjesSave.cloud.api().savePlayer = window.__send; });
  await buy(old, 2); await saved(old);     // and goes on from there
  expect((await server(request)).frosty).toBe(725);
  await expect.poll(() => frosty(pc)).toBe(725);
});

test('A change that had not arrived goes on at the next start, unless the save is newer by then', async ({ browser, request }) => {
  for (const newer of [false, true]) {
    await wipe(request); await plant(request, 'site/status', { closed: false });
    const page = await join(browser, open, 'c@test.nl', 'Tester');
    await saved(page);
    await page.evaluate(() => { MosjesSave.cloud.api().savePlayer = () => new Promise(() => {}); });
    await buy(page, 5); await buy(page, 2);
    const ctx = page.context();
    await page.close();
    expect((await server(request)).frosty).toBe(0);
    if (newer) { const pc = await second(browser); await buy(pc, 100); await saved(pc); }
    const again = await ctx.newPage();
    await again.goto(URL); await ready(again); await saved(again);
    expect((await server(request)).frosty).toBe(newer ? 100 : 7);
    expect(await frosty(again)).toBe(newer ? 100 : 7);
  }
});

test('Many quick changes all arrive', async ({ browser, request }) => {
  const page = await join(browser, open, 'c@test.nl', 'Tester');
  for (let i = 0; i < 40; i++) { await buy(page, 1); if (i % 7 === 0) await page.waitForTimeout(40); }
  await saved(page);
  expect((await server(request)).frosty).toBe(40);
  expect(await page.evaluate(() => MosjesSave.cloud.failed())).toBe(false);
  expect(page.errors).toEqual([]);
});
