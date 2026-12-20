// Bench v2, 20 Dec 2026 (the free daily limits: 20,000 writes a day): how many Firestore writes an open tab and the common
// moves cost. An idle tab must write next to nothing; a move writes a handful, never one per card.
// On the Firebase emulator, through the real game code. Run: npm run test:bench-cloud   (READS=1 prints the numbers)
import { test, expect } from '@playwright/test';
import { install, count } from './read-counter.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const say = (...a) => { if (process.env.READS) console.log(...a); };
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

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
/* Writes while fn runs (and the game settles after it). */
async function writes(page, label, fn) {
  const a = await count(page);
  await fn();
  await page.waitForTimeout(5000);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const b = await count(page), by = {};
  Object.keys(b.wby).forEach((k) => { const n = b.wby[k] - (a.wby[k] || 0); if (n) by[k.replace(/\/[A-Za-z0-9]{20,}/g, '/{id}')] = n; });
  say(label.padEnd(26), b.w - a.w, JSON.stringify(by));
  return b.w - a.w;
}
const go = (page, r) => page.evaluate((x) => Shell.go(x), r);

test('writes: an idle tab, screens, a pack, a bulk sale', async ({ page }) => {
  test.setTimeout(300000);
  await player(page);
  await page.evaluate(() => MosjesSave.changeMe((p) => { p.coins += 5000; }));
  const n = {};
  n.idle = await writes(page, 'idle on Home, 2 min', () => page.waitForTimeout(120000));
  n.screens = await writes(page, '10 screen changes', async () => {
    for (const r of ['collection', 'market', 'slabs', 'profile', 'dashboard', 'collection', 'market', 'store', 'profile', 'dashboard']) { await go(page, r); await page.waitForTimeout(800); }
  });
  n.pack = await writes(page, 'buy + open 5 packs', () => page.evaluate(() => { MosjesStore.buy('obby-crew', 5); for (let i = 0; i < 5; i++) MosjesStore.open('obby-crew'); }));
  n.sell = await writes(page, 'Sell bulk', () => page.evaluate(() => MosjesSellBulk.sell(MosjesSellBulk.quote(MosjesSave.me()).uids)));
  n.idleMarket = await writes(page, 'idle on the Market, 1 min', async () => { await go(page, 'market'); await page.waitForTimeout(60000); });
  expect(n.idle).toBeLessThanOrEqual(6);        // the "I'm online" beat (1 a minute) and little else
  expect(n.idleMarket).toBeLessThanOrEqual(6);
  expect(n.screens).toBeLessThanOrEqual(15);
});
