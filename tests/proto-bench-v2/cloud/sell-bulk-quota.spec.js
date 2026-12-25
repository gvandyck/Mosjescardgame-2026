// Bench v2, 19 Dec 2026 (Gandalf: "its broke? doesnt move"): the live database ran out of its free daily quota. Every read
// and write got "Quota exceeded" (429 RESOURCE_EXHAUSTED) and the "Selling your cards… 0 of 743" panel never moved.
// Firestore's own code keeps retrying such an answer, so the game waited forever. Now a part that hears nothing in time stops:
// the panel goes, nothing was sold, and the player is told the Market can't be reached.
// On the Firebase emulator, through the real game code. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { menuButton } from '../helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

/* A player with ~740 sellable copies (like Gandalf's 743). */
async function seller(page) {
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('anna@test.nl'));
  await page.fill('#name', 'Anna');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate(() => MosjesSave.changeMe((p) => {
    MOSJES_DECK.cards.filter((c) => c.id !== 'the-protector').slice(0, 74).forEach((c) => {
      for (let i = 0; i < 11; i++) MosjesCopies.add(p, c.id, 'normal').scores = { centering: 7, corners: 7, surface: 7, print: 7, v: 3 };
    });
  }));
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await page.evaluate(() => { location.hash = '#collection'; });
  await expect(page.locator('#screen [data-filter]').first()).toBeVisible();
  return page.evaluate(() => { const q = MosjesSellBulk.quote(MosjesSave.me()); return { copies: q.copies, had: MosjesSave.me().coins }; });
}
/* From now on the database answers every request like the live one did on 19 Dec. */
const quotaGone = (page) => page.route(/127\.0\.0\.1:8080\//, (route) => route.fulfill({
  status: 429, contentType: 'application/json',
  body: JSON.stringify({ error: { code: 429, message: 'Quota exceeded.', status: 'RESOURCE_EXHAUSTED' } })
}));

test('quota exceeded: the sale stops with a message instead of hanging, and nothing is lost', async ({ page }) => {
  test.setTimeout(150000);
  page.on('dialog', (d) => d.accept());
  const q = await seller(page);
  expect(q.copies).toBeGreaterThan(700);
  await quotaGone(page);
  await menuButton(page, 'Cards', 'Sell bulk');
  await page.locator('.bulk-pop [data-c=yes]').click();
  await expect(page.locator('.sell-run')).toBeVisible();
  const t0 = Date.now();
  await expect(page.locator('.sell-run .bulk-note')).toHaveText(/Still waiting for the server/, { timeout: 15000 });
  await expect(page.locator('.sell-run')).toBeHidden({ timeout: 40000 });   // was ~56 s, ending in "(resource-exhausted)"
  expect(Date.now() - t0).toBeLessThan(40000);
  await expect(page.locator('.sell-done')).toContainText('too busy right now');
  expect(await page.evaluate(() => MosjesSellBulk.quote(MosjesSave.me()).copies)).toBe(q.copies);   // every card still yours
  expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(q.had);
  /* Trying again at once does not ask the full server again: the same answer, straight away. */
  const t1 = Date.now();
  await menuButton(page, 'Cards', 'Sell bulk');
  await page.locator('.bulk-pop [data-c=yes]').click();
  await expect(page.locator('.sell-done')).toContainText('too busy right now');
  expect(Date.now() - t1).toBeLessThan(5000);
});
