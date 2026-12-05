// Bench v2 cloud save on a shaky first connection (Gandalf, 5 Dec 2026): after clearing his cookies and signing in, the phone
// showed "Can't reach the save" until he reloaded. The first read of the save failed once, and the game gave up straight away.
// Here the database is out of reach for the first seconds after sign-in; the game must keep trying and get in by itself.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

test('The database is out of reach for a moment after sign-in: no error, the game gets in by itself', async ({ page }) => {
  await page.goto(URL + '#dashboard');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  const cut = (route) => route.abort();
  await page.route('http://127.0.0.1:8080/**', cut);   // the database: no answer
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), 'fresh@test.nl');
  await page.waitForTimeout(2500);
  await expect(page.getByText('Can’t reach the save')).toHaveCount(0);
  await page.unroute('http://127.0.0.1:8080/**', cut);  // the connection is back
  await expect(page.getByText('What’s your name?')).toBeVisible({ timeout: 20000 });
});

test('Still no database after all tries: the message has a Try again button that gets you in', async ({ page }) => {
  await page.goto(URL + '#dashboard');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  const cut = (route) => route.abort();
  await page.route('http://127.0.0.1:8080/**', cut);
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), 'fresh@test.nl');
  await expect(page.getByText('Can’t reach the save')).toBeVisible({ timeout: 30000 });
  await page.unroute('http://127.0.0.1:8080/**', cut);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('What’s your name?')).toBeVisible({ timeout: 20000 });
});
