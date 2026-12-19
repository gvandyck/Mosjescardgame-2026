// Bench v2 (Gandalf, 15 Dec 2026): a rented effect around a profile picture is "visible to all players": another signed-in
// player sees it in the Friends list, on the friend's profile and on Play a friend, and no longer once the rent has ended,
// also when the friend never opens the game again. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go, plant } from './emu.js';

const WEEK = 7 * 24 * 3600e3;
test.beforeEach(async ({ request }) => { await wipe(request); });

test('Coert’s Wavey shows to Gandalf, and goes when the rent ends', async ({ browser, request }) => {
  const open = [];
  const coert = await join(browser, open, 'coert@test.nl', 'Coert');
  const flexOf = (page, uid) => page.evaluate(async (u) => (await window.MosjesFlexShare.get(u)) || {}, uid);
  const due = await coert.evaluate(() => {
    window.MosjesSave.changeMe((p) => {
      p.coins = 100000;
      window.MosjesFlexShop.get(p, 'frame-wavey', { level: 99, now: Date.now() });
      window.MosjesFlexShop.equip(p, 'frame', 'frame-wavey');
    });
    return window.MosjesSave.me().flex.rent['frame-wavey'].due;
  });
  await saved(coert);
  const uid = await coert.evaluate(() => window.MosjesSave.cloud.uid());
  await expect.poll(async () => (await flexOf(coert, uid)).updatedAt, { timeout: 20000 }).toBe(due - WEEK);   // the rules take it

  // A new paid week is shared too.
  await coert.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex.rent['frame-wavey'].due += 1000; }));
  await expect.poll(async () => (await flexOf(coert, uid)).updatedAt, { timeout: 20000 }).toBe(due + 1000 - WEEK);

  const gandalf = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await go(gandalf, 'friends');
  const row = gandalf.locator('.pf-friend', { hasText: 'Coert' });
  await expect(row.locator('.av.fr-wavey .av-plain')).toHaveText('C', { timeout: 20000 });
  await row.click();
  await expect(gandalf.locator('.pf-hero .av')).toHaveClass(/fr-wavey/);
  await go(gandalf, 'play');
  await expect(gandalf.locator('.live-friend', { hasText: 'Coert' }).locator('.av')).toHaveClass(/fr-wavey/);

  // Coert closes the game for good; their paid week passes.
  await open.shift().close();
  await plant(request, 'benchFlex/' + uid, { pic: '', frame: 'frame-wavey', picNo: 0, sleeve: '', mat: '', trophies: {}, mos: 0, slots: 3, updatedAt: Date.now() - WEEK - 1000 });
  await gandalf.reload();
  await expect(gandalf.locator('body')).toHaveAttribute('data-route', 'play', { timeout: 20000 });   // signed in again, same page
  await expect(gandalf.locator('.live-friend', { hasText: 'Coert' }).locator('.av')).not.toHaveClass(/fr-/, { timeout: 20000 });
  await go(gandalf, 'friends');
  await expect(row.locator('.av .av-plain')).toHaveText('C', { timeout: 20000 });
  await expect(row.locator('.av')).not.toHaveClass(/fr-/);
  expect(gandalf.errors).toEqual([]);
  await Promise.all(open.map((c) => c.close()));
});
