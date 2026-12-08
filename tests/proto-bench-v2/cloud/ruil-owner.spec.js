// Only the owner's game writes what Daggoe asks (security fixes, 8 Dec 2026): it puts his coming visit up by itself,
// and a player's game cannot. Emulator only, with the real firestore.rules.
import { test, expect } from '@playwright/test';
import { wipe, plant, join, go, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
const visits = async (request) => ((await (await request.get(DOCS + '/ruilVisits', { headers: OWNER })).json()).documents || []).map((d) => d.name.split('/').pop());

test('the owner’s home screen puts up the coming visit; a player’s does not', async ({ browser, request }) => {
  const mal = await join(browser, open, 'mal@test.com', 'Mal');
  await go(mal, 'market');
  await expect(mal.locator('.mk-board .mk-tile').first()).toBeVisible();
  expect(await visits(request)).toEqual([]);

  await plant(request, 'allowlist/boss@test.com', { admin: false });
  const boss = await join(browser, open, 'boss@test.com', 'Boss');
  await go(boss, 'market');
  const week = await boss.evaluate(() => String(MosjesMarketTime.weekNo(MosjesRuil.hours(MarketService.now()).opensAt)));
  await expect.poll(() => visits(request)).toEqual([week]);
  expect(boss.errors).toEqual([]);
});
