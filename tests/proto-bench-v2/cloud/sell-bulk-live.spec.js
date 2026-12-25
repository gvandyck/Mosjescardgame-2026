// Bench v2, a big "Sell bulk" online (Gandalf, 17 Dec 2026: the popup said 60k, he got 39k). It is sold in parts of 20 cards;
// a reload halfway threw the rest away without a word. Now: a reload finishes the sale, a failed part is tried again, and
// what could not be sold is said. On the Firebase emulator, through the real game code and rules.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { menuButton } from '../helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

/* A player with two plain 7s of 70 different cards: at least four parts. Returns what the popup promises. */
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
    MOSJES_DECK.cards.filter((c) => c.id !== 'the-protector').slice(0, 70).forEach((c) => {
      for (let i = 0; i < 2; i++) MosjesCopies.add(p, c.id, 'normal').scores = { centering: 7, corners: 7, surface: 7, print: 7, v: 3 };
    });
  }));
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await page.evaluate(() => { location.hash = '#collection'; });
  await expect(page.locator('#screen [data-filter]').first()).toBeVisible();
  return page.evaluate(() => { const q = MosjesSellBulk.quote(MosjesSave.me()); return { copies: q.copies, coins: q.coins, had: MosjesSave.me().coins }; });
}
/* For the reports: SHOT_DIR=folder. */
const SHOTS = process.env.SHOT_DIR;
const coins = (page) => page.evaluate(() => (window.MosjesSave && MosjesSave.me() ? MosjesSave.me().coins : -1));
const sell = async (page) => {
  await menuButton(page, 'Cards', 'Sell bulk');
  await page.locator('.bulk-pop [data-c=yes]').click();
};
/* The nth part and later parts fail, `times` in all (like a connection that drops). */
const breakAt = (page, nth, times) => page.evaluate(({ nth, times }) => {
  const act = MosjesFire.act; let n = 0, left = times;
  MosjesFire.act = function () { n += 1; if (n >= nth && left > 0) { left -= 1; return Promise.resolve({ error: 'That did not work (unavailable). Try again.' }); } return act.apply(this, arguments); };
}, { nth, times });

test('a reload halfway: the rest of the sale still goes, and you are paid for all of it', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const q = await seller(page);
  expect(q.copies).toBeGreaterThan(80);
  await sell(page);
  await expect.poll(() => coins(page), { intervals: [20] }).toBeGreaterThan(q.had);
  expect(await coins(page)).toBeLessThan(q.had + q.coins);   // really halfway
  await expect(page.locator(".sell-run")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: SHOTS + "/selling.png" });
  await page.reload();
  await expect.poll(() => coins(page), { timeout: 30000 }).toBe(q.had + q.coins);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  expect(await page.evaluate(() => MosjesSellBulk.quote(MosjesSave.me()).copies)).toBe(0);
  await expect(page.locator('#toast')).toContainText('Sold');
});

test('a part that fails once is tried again', async ({ page }) => {
  const q = await seller(page);
  await breakAt(page, 2, 1);
  await sell(page);
  await expect(page.locator('.sell-done')).toContainText('Sold ' + q.copies + ' copies for ' + q.coins + ' coins', { timeout: 30000 });
  expect(await coins(page)).toBe(q.had + q.coins);
});

test('the connection stays gone: it says how many cards were not sold', async ({ page }) => {
  const q = await seller(page);
  await breakAt(page, 2, 99);
  await sell(page);
  await expect(page.locator('.sell-done')).toContainText('still in your collection', { timeout: 30000 });
  const left = await page.evaluate(() => MosjesSellBulk.quote(MosjesSave.me()).copies);
  expect(left).toBeGreaterThan(0);
  await expect(page.locator('.sell-done')).toContainText(left + ' cards');
  expect(await coins(page)).toBeLessThan(q.had + q.coins);
});
