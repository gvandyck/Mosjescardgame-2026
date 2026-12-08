// Coin sinks phases 0 and 1 in the real app: buying, opening and grading write the coin totals and XP, and the dev panel
// shows them. No other screen shows XP yet.
// Run: BENCH_PORT=5531 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs ledger-level
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('coins and XP are written by the game itself and shown in the dev panel', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL + '&dev');
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.coins = 5000; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.reload();
  await page.evaluate(() => { window.Shell.go('dashboard'); });
  await expect.poll(() => page.evaluate(() => !!window.MosjesSave.me().xp)).toBe(true);

  const done = await page.evaluate(async () => {
    const bought = window.MosjesStore.buy('obby-crew', 1);
    const pulled = window.MosjesStore.open('obby-crew').cards;
    const sealed = await window.MosjesSlabs.seal(pulled[0].id, 0);
    const me = window.MosjesSave.me();
    return { bought, own: sealed.slab && sealed.slab.own, coins: me.coins, by: window.MosjesLedger.sum(me.ledger, 7).by, xp: me.xp };
  });
  expect(done.bought.ok).toBe(true);
  expect(done.own).toBe(true);
  expect(done.by.pack + done.by.grading).toBe(done.coins - 5000);
  expect([115, 140]).toContain(done.xp.total);   // 5 new cards × 20, the booster 5, the grading 10 (+25 for a 10)
  expect(done.xp.road.collector).toBe(done.xp.total);

  await page.evaluate(() => { window.Shell.go('profile'); });
  await page.locator('#coin-dev [data-coin=open]').click();
  await expect(page.locator('#coin-dev [data-coin-level]')).toContainText('Level 2');
  await page.locator('#coin-dev [data-coin=all]').click();
  await expect(page.locator('#coin-dev')).toContainText('Gandalf');
  expect(errors).toEqual([]);
});
