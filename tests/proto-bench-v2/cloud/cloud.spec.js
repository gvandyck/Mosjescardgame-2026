// Bench v2 cloud save on the Firebase emulator (FIREBASE-PLAN.md F4/F5; Gandalf's answers 2 Dec 2026):
// Google sign-in (anyone can make an account), start fresh, the player follows you to another device, godmode only for Gandalf.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { openAdmin } from '../helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };   // the emulator's "skip the rules" key

async function resetCloud(request) {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  for (const [email, admin] of [['gandalf@test.nl', true]]) {   // only the admin is listed; everyone else just signs up
    await request.post(FS + '/v1/projects/' + P + '/databases/(default)/documents/allowlist?documentId=' + email,
      { headers: OWNER, data: { fields: { admin: { booleanValue: admin } } } });
  }
}
/* The player documents as the server has them (read past the rules). */
async function serverPlayers(request) {
  const r = await request.get(FS + '/v1/projects/' + P + '/databases/(default)/documents/players', { headers: OWNER });
  const docs = (await r.json()).documents || [];
  return docs.map((d) => ({ name: d.fields.name.stringValue, coins: +d.fields.coins.integerValue, starter: !!d.fields.starterDeck }));
}
const signIn = (page, email) => page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
async function newPlayer(page, email, name) {
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();   // Firebase is loaded
  await signIn(page, email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'starter');   // new account: pick a starter deck first (2 Dec)
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
}

test.beforeEach(async ({ request }) => { await resetCloud(request); });

test('Sign in with Google makes your account: the name once', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL + '#dashboard');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'login');

  await expect(page.getByText('New here? Signing in makes your account.')).toBeVisible();
  await signIn(page, 'stranger@test.nl');   // not on any list: still gets an account
  await expect(page.getByText('What’s your name?')).toBeVisible();
  await page.getByRole('button', { name: 'Use another account' }).click();
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();

  await signIn(page, 'gandalf@test.nl');
  await expect(page.getByText('What’s your name?')).toBeVisible();
  await page.fill('#name', 'Gandalf');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'starter');   // new account: pick a starter deck first (2 Dec)
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.locator('[data-me-menu]').click();   // Sign out is in your menu (js/app/me-menu.js)
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await page.keyboard.press('Escape');
  await saved(page);
  expect(await serverPlayers(request)).toEqual([{ name: 'Gandalf', coins: 500, starter: true }]);   // start fresh: 500 + the starter deck
  expect(errors).toEqual([]);
});

test('The save follows you: buy a pack, reload, another device, sign out', async ({ page, browser, request }) => {
  await page.goto(URL);
  await newPlayer(page, 'friend@test.nl', 'Friend');
  expect(await page.evaluate(() => MosjesStore.buy('obby-crew', 1).ok)).toBe(true);
  await saved(page);
  expect((await serverPlayers(request))[0].coins).toBe(200);

  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');   // still signed in
  expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(200);

  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const other = await ctx.newPage();
  await other.goto(URL);
  await expect(other.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await signIn(other, 'friend@test.nl');
  await expect(other.locator('body')).toHaveAttribute('data-route', 'dashboard');   // no name asked again
  expect(await other.evaluate(() => { const m = MosjesSave.me(); return { name: m.name, coins: m.coins, packs: m.packs['obby-crew'] }; }))
    .toEqual({ name: 'Friend', coins: 200, packs: 1 });
  await ctx.close();

  await page.locator('[data-me-menu]').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.goto(URL + '#collection');
  await expect(page.locator('body')).toHaveAttribute('data-route', 'login');
});

test('Godmode online only for Gandalf', async ({ page, request }) => {
  await page.goto(URL + '&godmode');
  await newPlayer(page, 'friend@test.nl', 'Friend');
  await page.evaluate(() => { location.hash = '#store'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'store');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(500);

  await page.evaluate(() => MosjesSave.cloud.signOut());
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await newPlayer(page, 'gandalf@test.nl', 'Gandalf');
  await page.evaluate(() => { location.hash = '#store'; });
  await expect.poll(() => page.evaluate(() => MosjesSave.me().coins)).toBe(9999);
  await saved(page);
  expect((await serverPlayers(request)).find((p) => p.name === 'Gandalf').coins).toBe(9999);
});

// Gandalf, 7 Dec: their admin switch is off (they playtest without powers), the Card index must still show for them.
test('Card index: on the admin list with the switch off shows it, without any powers; friends never see it', async ({ page, request }) => {
  await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/allowlist/gandalf@test.nl',
    { headers: OWNER, data: { fields: { admin: { booleanValue: false } } } });
  await page.goto(URL + '&godmode');
  await newPlayer(page, 'friend@test.nl', 'Friend');
  await page.locator('[data-me-menu]:visible').first().click();
  await expect(page.locator('#me-menu [data-me=admin]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#card-index'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');

  await page.evaluate(() => MosjesSave.cloud.signOut());
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await newPlayer(page, 'gandalf@test.nl', 'Gandalf');
  await openAdmin(page, 'Card index');
  await expect(page.locator('.ci-list tbody tr')).toHaveCount(await page.evaluate(() => MOSJES_DECK.cards.length));
  expect(await page.evaluate(() => [MosjesSave.cloud.isAdmin(), MosjesGodmode.on(), MosjesSave.me().coins])).toEqual([false, false, 500]);
});
