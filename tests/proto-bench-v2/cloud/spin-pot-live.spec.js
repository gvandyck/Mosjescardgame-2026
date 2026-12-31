// The Daily spin's shared jackpot online (Gandalf, 14 Dec 2026): every friend's bought pack grows one pot, everybody sees
// it, and the winner takes it all in one write with their own save. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved, DOCS, OWNER } from './emu.js';

const SHOTS = process.env.SHOT_DIR;
test.beforeEach(async ({ request }) => { await wipe(request); });

const potInDb = async (request) => {
  const res = await request.get(DOCS + '/spinPot/pot', { headers: OWNER });
  return res.ok() ? +(await res.json()).fields.coins.integerValue : null;
};

test('Two players, one pot: packs grow it, the winner takes it, it starts again', async ({ browser, request }) => {
  const open = [];
  const me = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  const friend = await join(browser, open, 'coert@test.nl', 'Coert');
  const pot = (page) => page.locator('#screen .dwheel [data-pot]');
  await expect(pot(me)).toHaveText('5.000');

  for (const page of [me, friend]) await page.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 2000; }));
  expect(await me.evaluate(() => MosjesStore.buy('obby-crew', 5).cost)).toBe(1250);
  await expect.poll(() => potInDb(request)).toBe(5125);
  expect(await friend.evaluate(() => MosjesStore.buy('alt-art', 1).cost)).toBe(500);
  await expect.poll(() => potInDb(request)).toBe(5175);
  await expect(pot(me)).toHaveText('5.175');   // the friend's pack, live on my screen
  await saved(me);

  await friend.evaluate(() => { MosjesWheel.rng = () => 0.845; MosjesWheel.SPIN_MS = 1500; });
  const before = await friend.evaluate(() => MosjesSave.me().coins);
  await friend.locator('#screen [data-wheel-spin]').click();
  await friend.locator('.wspin [data-wspin=spin]').click();
  await expect(friend.locator('.wspin')).toHaveAttribute('data-state', 'won', { timeout: 20000 });
  await expect(friend.locator('.wspin .wspin-big')).toHaveText('+5175');
  if (SHOTS) { await friend.waitForTimeout(900); await friend.screenshot({ path: SHOTS + '/live-jackpot.png' }); }
  expect(await potInDb(request)).toBe(5000);
  await saved(friend);
  expect(await friend.evaluate(() => MosjesSave.me().coins)).toBe(before + 5175);
  await friend.reload();   // really in the database
  await expect(friend.locator('#screen [data-wheel-won]')).toContainText('the jackpot: 5.175 coins', { timeout: 30000 });
  expect(await friend.evaluate(() => MosjesSave.me().coins)).toBe(before + 5175);
  await expect(pot(me)).toHaveText('5.000');

  expect(me.errors.concat(friend.errors)).toEqual([]);
  for (const c of open) await c.close();
});

/* The rules let the pot grow by at most 5000 at a time; 7 booster boxes at once owe it 7000 (Gandalf, 26 Dec 2026). */
test('Several booster boxes at once: saved online, and the pot gets its whole share', async ({ browser, request }) => {
  const open = [];
  const me = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await expect(me.locator('#screen .dwheel [data-pot]')).toHaveText('5.000');
  await me.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 71000; }));
  const r = await me.evaluate(() => { const b = MosjesBox.buy('frosty', 7); return [b.cost, b.count, b.cards.length]; });
  expect(r).toEqual([70000, 350, 7]);
  await expect.poll(() => potInDb(request)).toBe(12000);
  await saved(me);
  await me.reload();
  await expect.poll(() => me.evaluate(() => window.MosjesSave && MosjesSave.me() && [MosjesSave.me().coins, MosjesSave.me().packs.frosty]), { timeout: 30000 }).toEqual([1000, 350]);
  expect(me.errors).toEqual([]);
  for (const c of open) await c.close();
});
