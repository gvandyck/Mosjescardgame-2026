// "Cancel grading" online (Gandalf, 15 Dec 2026): the real game and the real firestore.rules on the Firebase emulator.
// One transaction on the newest save: two devices at once and a lost connection never lose or double the copy.
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go, URL } from './emu.js';

const open = [], ID = 'kannetje-melk';
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => { await wipe(request); });

const state = (page) => page.evaluate((id) => {
  const p = MosjesSave.me();
  return { coins: p.coins, graded: p.stats.graded, waiting: p.slabVault.grading.length, mine: (p.copies[id] || []).filter((c) => c.uid === 'mine').length, n: p.collection[id] || 0 };
}, ID);

test('cancel online: offline does nothing, two devices at once give one copy', async ({ browser }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna');
  const before = await anna.evaluate((id) => { MosjesSave.changeMe((p) => { p.coins = 5000; const c = MosjesCopies.add(p, id, 'holo'); c.uid = 'mine'; }); return MosjesSave.me().collection[id]; }, ID);
  const sent = await anna.evaluate((id) => { const l = MosjesSave.me().copies[id]; return MosjesSlabs.send(id, l.findIndex((c) => c.uid === 'mine')); }, ID);
  expect(sent.error).toBeUndefined();
  await saved(anna);
  const away = await state(anna);
  expect(away).toMatchObject({ waiting: 1, mine: 0, n: before - 1 });

  // The same account on a second screen.
  const phone = await open[0].newPage();
  await phone.goto(URL);
  await expect(phone.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await expect.poll(() => phone.evaluate(() => MosjesSlabs.grading().length)).toBe(1);

  await go(anna, 'slabs');
  await open[0].setOffline(true);
  await anna.locator('[data-cancel]').click();
  await anna.locator('.mk-confirm [data-c=yes]').click();
  await expect(anna.locator('#toast')).toContainText('could not be reached');
  expect(await state(anna)).toEqual(away);
  await open[0].setOffline(false);

  const both = await Promise.all([anna, phone].map((p) => p.evaluate((id) => MarketService.cancelGrading(id), sent.sent.id)));
  expect(both.filter((r) => r.cardId === ID), JSON.stringify(both)).toHaveLength(1);
  expect(both.filter((r) => r.error)).toHaveLength(1);
  const done = { coins: away.coins, graded: away.graded - 1, waiting: 0, mine: 1, n: before };
  for (const p of [anna, phone]) await expect.poll(() => state(p)).toEqual(done);
  await anna.reload();
  await expect.poll(() => anna.evaluate(() => MosjesSave.cloud.state())).toBe('ready');
  expect(await state(anna)).toEqual(done);
  expect(anna.errors).toEqual([]);
});
