// Account worth online (Gandalf, 14 Dec: a fresh load showed 349k on Home and 393k on Profile): the slab prices
// need the friends' card counts, which arrive after the first screen. Home must end up on the Profile's number,
// and friends must get that number too.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go } from './emu.js';

const SHOTS = process.env.SHOT_DIR;

test.beforeEach(async ({ request }) => { await wipe(request); });

test('A fresh load shows the same worth on Home, on Profile and to friends', async ({ browser }) => {
  const open = [];
  const me = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await me.evaluate(() => MosjesSave.changeMe((p) => {
    p.slabs = ['gym', 'kannetje-melk', 'jeffrey-strongman'].map((cardId, i) => ({ id: 's' + i, cardId, grade: 10, finish: 'holo', at: i + 1 }));
  }));
  await saved(me);

  await me.reload();
  const home = me.locator('#screen .dworth-big');
  await expect(home).toHaveText(/^[\d.]+$/, { timeout: 30000 });
  await me.waitForTimeout(4000);   // everything that loads late is in
  const onHome = (await home.innerText()).trim();
  if (SHOTS) await me.screenshot({ path: SHOTS + '/live-home.png' });
  await go(me, 'profile');
  const onProfile = me.locator('#screen [data-k=total]');
  await expect(onProfile).toHaveText(/^[\d.]+$/);
  if (SHOTS) await me.screenshot({ path: SHOTS + '/live-profile.png' });
  await expect(onProfile).toHaveText(onHome);

  const friend = await join(browser, open, 'coert@test.nl', 'Coert');
  await go(friend, 'profile');
  await expect(friend.locator('.pf-friend', { hasText: 'Gandalf' }).locator('.pf-worth')).toHaveText(onHome, { timeout: 30000 });

  expect(me.errors).toEqual([]);
  for (const c of open) await c.close();
});
