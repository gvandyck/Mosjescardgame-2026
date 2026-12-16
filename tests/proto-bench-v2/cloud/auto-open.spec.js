// The auto opener online (Gandalf, 14 Dec 2026): for the account on the admin list only (its admin switch off, as his is),
// with real saves on the emulator and the real rules. Another player gets no button and no screen.
// Run: npm run test:bench-cloud   (or with the emulators up: npx playwright test -c tests/proto-bench-v2/cloud/playwright.cloud.config.cjs auto-open)
import { test, expect } from '@playwright/test';
import { wipe, plant, join, saved, go, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => {
  await wipe(request);
  await plant(request, 'allowlist/gandalf@test.nl', { admin: false });
});
test.afterEach(async () => { while (open.length) await open.pop().close(); });

const serverMe = async (request, name) => {
  const docs = (await (await request.get(DOCS + '/players', { headers: OWNER })).json()).documents;
  const f = docs.map((d) => d.fields).find((x) => x.name.stringValue === name);
  return { coins: +f.coins.integerValue, opened: +f.stats.mapValue.fields.packsOpened.integerValue };
};

test('the admin opens packs with it and the server has it; another player does not get it', async ({ browser, request }) => {
  const boss = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await boss.evaluate(() => {
    MosjesSinks.level.packEvery = 100000;
    MosjesSave.changeMe((p) => { p.coins = 6250; });
    const roll = MosjesStore.roll;
    MosjesStore.roll = (id) => roll(id).map((c) => Object.assign(c, { finish: 'normal' }));
    window.__writes = 0;
    const api = MosjesSave.cloud.api(), real = api.savePlayer;
    api.savePlayer = (...a) => { window.__writes += 1; return real(...a); };
  });
  await saved(boss);
  await go(boss, 'store');
  await boss.locator('.ao-door a').click();
  const writes = await boss.evaluate(() => window.__writes);
  await boss.locator('[data-do=toggle]').click();   // Start: 6250 coins = 5 times the 5-deal (1250) = 25 packs, then it stops by itself
  await expect(boss.locator('.ao-count small')).toHaveText('Not enough coins', { timeout: 30000 });
  await saved(boss);
  expect(await serverMe(request, 'Gandalf')).toEqual({ coins: 0, opened: 25 });
  expect(await boss.evaluate(() => window.__writes) - writes).toBe(5);   // one upload per 5 packs, not 6
  expect(boss.errors).toEqual([]);

  const friend = await join(browser, open, 'coert@test.nl', 'Coert');
  await go(friend, 'store');
  await expect(friend.locator('.booster').first()).toBeVisible();
  await expect(friend.locator('.ao-door, a[href="#auto-open"]')).toHaveCount(0);
  await friend.evaluate(() => { location.hash = '#auto-open'; });
  await expect(friend.locator('body')).toHaveAttribute('data-route', 'store');
  await expect(friend.locator('.ao-panel')).toHaveCount(0);
});
