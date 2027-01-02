// Bench v2 loose cards online (7 Dec 2026): two friends on the Firebase emulator, through the real game code and rules.
// Anna sells (Sell bulk and one copy), Bob sees them as loose cards and buys; two at once get the last copy only once.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const ID = 'michelle-iron-tuk';
const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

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
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  return page;
}
const me = (page) => page.evaluate(() => MosjesSave.me());

test('sell, see, buy: the real copy moves once', async ({ browser }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna'), bob = await join(browser, 'bob@test.nl', 'Bob');
  await anna.evaluate((ID) => MosjesSave.changeMe((p) => {
    for (let i = 0; i < 4; i++) MosjesCopies.add(p, ID, 'normal').scores = { centering: 7, corners: 7.5, surface: 8, print: 10, v: 3 };
    MosjesCopies.add(p, ID, 'holo');
  }), ID);
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const before = await me(anna);

  const bulk = await anna.evaluate(() => MosjesSellBulk.sell(MosjesSellBulk.quote(MosjesSave.me()).uids));
  expect(bulk.error).toBeUndefined();
  expect(bulk.copies).toBeGreaterThanOrEqual(3);
  const holo = await anna.evaluate((ID) => MosjesSellRaw.sell(ID, MosjesCopies.list(MosjesSave.me(), ID).findIndex((c) => c.finish === 'holo')), ID);
  expect(holo.error).toBeUndefined();
  await expect.poll(async () => (await me(anna)).coins).toBe(before.coins + bulk.coins + holo.coins);

  await bob.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }));
  await bob.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await bob.goto(URL + '#market');
  await bob.evaluate((ID) => MosjesMarketScreens.open(ID), ID);   // loose cards stand on the card's own page
  await expect(bob.locator('.mk-loose li')).toHaveCount(2);
  await bob.locator('.mk-loose [data-loosebuy="' + ID + '|holo"]').click();
  await bob.locator('.mk-confirm [data-c=yes]').click();
  await expect(bob.locator('#toast:visible')).toContainText('Bought');
  const sold = before.copies[ID].find((c) => c.finish === 'holo');
  const got = (await me(bob)).copies[ID].find((c) => c.finish === 'holo');
  expect([got.uid, got.scores]).toEqual([sold.uid, sold.scores]);
  await expect(bob.locator('.mk-loose li')).toHaveCount(1);

  /* Leave one plain copy in the shop, then both click at the same time. */
  let left = bulk.copies;
  while (left > 1) { expect((await bob.evaluate((ID) => MarketService.buyRaw(ID, 'normal'), ID)).error).toBeUndefined(); left--; }
  await anna.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }));
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const race = await Promise.all([anna, bob].map((pg) => pg.evaluate((ID) => MarketService.buyRaw(ID, 'normal'), ID)));
  expect(race.filter((r) => !r.error)).toHaveLength(1);
  expect(race.find((r) => r.error).error).toMatch(/faster|went up/);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});
