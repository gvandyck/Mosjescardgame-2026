// Bench v2 (Gandalf, 7 Dec 2026: "is the account not live updated? left is coerts screenshare, right is mine").
// What a friend sees of you follows your save by itself: no visit to Home or Profile needed, and no reload on their side.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';

async function newPlayer(page, email, name) {
  await page.goto(URL + '#dashboard');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
}

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

/* What friends should see of you: cards + slabs, without the coins (Gandalf, 14 Dec), as the list and the page write it. */
const collection = (page) => page.evaluate(() => {
  const w = MosjesWorth.of(MosjesSave.me());
  return String(w.cards.coins + w.slabs.coins).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
});
const addSlab = (page, id) => page.evaluate((id) => MosjesSave.changeMe((p) => {
  p.slabs = (p.slabs || []).concat({ id, cardId: Object.keys(p.copies)[0], grade: 10, finish: 'normal', at: Date.now() });
}), id);

test('A friend sees your collection worth change while their page stays open, never your coins', async ({ browser }) => {
  const mine = await (await browser.newContext()).newPage(), theirs = await (await browser.newContext()).newPage();
  const errors = [];
  [mine, theirs].forEach((p) => p.on('pageerror', (e) => errors.push(e.message)));
  await newPlayer(mine, 'gandalf@test.nl', 'Gandalf');
  await mine.evaluate(() => Shell.go('store'));   // away from Home and Profile: the two screens that used to publish
  await newPlayer(theirs, 'coert@test.nl', 'Coert');
  // 21 Dec: a half hour between writes and between looks, not live (js/app/profile-poll.js); 2 s here to keep the test short
  for (const p of [mine, theirs]) await p.evaluate(() => { MosjesShare.every = 2000; });

  await theirs.evaluate(() => Shell.go('friends'));
  const row = theirs.locator('.pf-friend', { hasText: 'Gandalf' });
  await expect(row).toBeVisible();

  // the Friends list follows by itself
  await mine.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 1000000; }));
  await addSlab(mine, 's1');
  const first = await collection(mine);
  await expect(row.locator('.pf-worth')).toHaveText(first + 'collection', { timeout: 15000 });

  // and so does an open friend page, also under an open slab viewer
  await row.click();
  const total = theirs.locator('.pf-total [data-k=total]');
  await expect(total).toHaveText(first);
  await expect(theirs.locator('.pf-stat[data-k=coins]')).toHaveCount(0);
  await theirs.locator('[data-pf-fslab]').first().click();
  await expect(theirs.locator('.mk-look')).toBeVisible();
  await addSlab(mine, 's2');
  // a second copy moves the slab price too (supply), so compare with your own number once it has settled
  await expect.poll(async () => { const now = await total.innerText(); return now !== first && now === (await collection(mine)); }, { timeout: 15000 }).toBe(true);
  await expect(theirs.locator('.mk-look')).toBeVisible();

  // the copy online holds no coins
  const worth = await theirs.evaluate(async () => (await MosjesShare.list()).find((f) => f.name === 'Gandalf').worth);
  expect(worth.coins).toBe(0);
  expect(worth.total).toBe(worth.cards + worth.slabs);
  expect(errors).toEqual([]);
  await mine.context().close();   // left open they keep writing to the database the next test starts from
  await theirs.context().close();
});
