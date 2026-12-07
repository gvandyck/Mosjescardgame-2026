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

test('A friend sees your coins change while their page stays open', async ({ browser }) => {
  const mine = await (await browser.newContext()).newPage(), theirs = await (await browser.newContext()).newPage();
  const errors = [];
  [mine, theirs].forEach((p) => p.on('pageerror', (e) => errors.push(e.message)));
  await newPlayer(mine, 'gandalf@test.nl', 'Gandalf');
  await mine.evaluate(() => Shell.go('store'));   // away from Home and Profile: the two screens that used to publish
  await newPlayer(theirs, 'coert@test.nl', 'Coert');

  await theirs.evaluate(() => Shell.go('profile'));
  const row = theirs.locator('.pf-friend', { hasText: 'Gandalf' });
  await expect(row).toBeVisible();

  // the list on Profile follows by itself
  await mine.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 90000; }));
  await expect(row.locator('.pf-worth')).toHaveText(/^9\d\.\d{3}$/, { timeout: 15000 });

  // and so does an open friend page, also under an open slab viewer
  await mine.evaluate(() => MosjesSave.changeMe((p) => { p.slabs = [{ id: 's1', cardId: Object.keys(p.copies)[0], grade: 10, finish: 'normal', at: Date.now() }]; }));
  await row.click();
  const coins = theirs.locator('.pf-stat[data-k=coins] b');
  await expect(coins).toHaveText('90.000');
  await theirs.locator('[data-pf-fslab]').first().click();
  await expect(theirs.locator('.mk-look')).toBeVisible();
  await mine.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 355; }));
  await expect(coins).toHaveText('355', { timeout: 15000 });
  await expect(theirs.locator('.mk-look')).toBeVisible();
  expect(errors).toEqual([]);
});
