// Account worth online (Gandalf, 14 Dec: a fresh load showed 349k on Home and 393k on Profile): the slab prices
// need the friends' card counts, which arrive after the first screen. Home must end up on the Profile's number,
// and friends must get that number too.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go, plant, DOCS, OWNER, URL } from './emu.js';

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
  // friends get the same worth without the coins (Gandalf, 14 Dec)
  const coins = await me.evaluate(() => MosjesSave.me().coins);
  const collection = String(Number(onHome.replace(/\./g, '')) - coins).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  await expect(friend.locator('.pf-friend', { hasText: 'Gandalf' }).locator('.pf-worth')).toHaveText(collection + 'collection', { timeout: 30000 });

  expect(me.errors).toEqual([]);
  for (const c of open) await c.close();
});

const day = (ago) => new Date(Date.now() - ago * 86400000).toLocaleDateString('en-CA');
/* The history as the database holds it: { date: coins }. */
async function stored(request, uid) {
  const res = await request.get(DOCS + '/benchWorth/' + uid, { headers: OWNER });
  if (!res.ok()) return {};
  const days = (await res.json()).fields.days.mapValue.fields || {};
  return Object.fromEntries(Object.entries(days).map(([k, v]) => [k, +v.integerValue]));
}

test('The history is saved online: it survives a reload and another device draws the same line', async ({ browser, request }) => {
  const open = [];
  const me = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  const uid = await me.evaluate(() => MosjesSave.cloud.uid());
  const home = me.locator('#screen .dworth-big');
  await expect(home).toHaveText(/^[\d.]+$/, { timeout: 30000 });
  await expect.poll(async () => Object.keys(await stored(request, uid))).toEqual([day(0)]);

  await plant(request, 'benchWorth/' + uid, { days: { [day(1)]: 100 } });   // as if written yesterday
  await me.reload();
  await expect(home).toHaveText(/^[\d.]+$/, { timeout: 30000 });
  await expect(me.locator('#screen .dworth-line path')).toHaveCount(1);
  await expect(me.locator('#screen .dworth-diff')).toContainText('in 1 day');
  const total = await me.evaluate(() => MosjesWorth.of(MosjesSave.me()).total);
  await expect.poll(() => stored(request, uid)).toEqual({ [day(1)]: 100, [day(0)]: total });

  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  const phone = await ctx.newPage();
  await phone.goto(URL + '#dashboard');
  await expect(phone.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await phone.evaluate(() => MosjesSave.cloud.testSignIn('gandalf@test.nl'));
  await expect(phone.locator('#screen .dworth-line path')).toHaveCount(1, { timeout: 30000 });
  await expect(phone.locator('#screen .dworth-line path')).toHaveAttribute('d', await me.locator('#screen .dworth-line path').getAttribute('d'));
  if (SHOTS) await phone.screenshot({ path: SHOTS + '/live-history.png' });

  expect(me.errors).toEqual([]);
  for (const c of open) await c.close();
});
