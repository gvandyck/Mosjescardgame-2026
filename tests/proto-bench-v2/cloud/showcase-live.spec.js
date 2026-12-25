// Bench v2 display case and trophy cabinet online (8 Dec 2026): two friends on the Firebase emulator, through the real
// screens and the real firestore.rules. One buys the case up to 12, with slabs that carry every extra, places a trophy
// and buys De Gouden Mos; nothing is refused, and the friend sees it all.
// Run: npm run test:bench-cloud. On other emulator ports (when 8080 / 9099 are in use): EMU_FS=8383 EMU_AUTH=9399.
import { test, expect } from '@playwright/test';
import { menuButton } from '../helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const FS_PORT = +(process.env.EMU_FS || 8080), AUTH_PORT = +(process.env.EMU_AUTH || 9099);
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:' + FS_PORT, AUTH = 'http://127.0.0.1:' + AUTH_PORT;

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

async function join(browser, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = []; page.refused = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/permission|PERMISSION|\[flex\]|\[numbered\]|\[profile\]/i.test(m.text())) page.refused.push(m.text()); });
  await page.goto(URL + '#dashboard');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return page;
}
const yes = (page) => page.locator('.mk-confirm [data-c=yes]');

test('buy the case, place a trophy and De Gouden Mos: the rules take it and a friend sees it', async ({ browser }) => {
  const mine = await join(browser, 'gandalf@test.nl', 'Gandalf'), theirs = await join(browser, 'coert@test.nl', 'Coert');
  await mine.evaluate(async () => {
    MosjesSave.changeMe((p) => {
      const ids = Object.keys(p.copies);
      p.coins = 2000000;
      p.xp = { total: 200000, road: { duelist: 200000, trader: 0, collector: 0 }, rewarded: 200, seen: 200, firsts: {} };
      p.stats = Object.assign({}, p.stats, { wins: 612 });
      // every slab carries everything a slab can carry
      p.slabs = Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, cardId: ids[i % ids.length], grade: 10, finish: 'wavey', at: i + 1, cert: 100 + i,
        topper: { no: i + 1 }, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, studio: { case: 'frost' },
        signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0.2, at: 1, name: 'Gandalf van Dyck', ink: 'gold' }, ruil: { week: 1, at: 1 } }));
    });
    await MosjesSave.cloud.flush();
  });
  await mine.evaluate(() => Shell.go('profile'));
  for (const id of ['vitrine-6', 'vitrine-9', 'vitrine-12']) {
    await mine.locator('#screen [data-pf-buy=' + id + ']').click();
    await yes(mine).click();
  }
  await expect(mine.locator('#screen .vf.c4 .vf-slab')).toHaveCount(12);
  await mine.locator('#screen .rentcard [data-rent=auto]').click();
  await mine.locator('#screen .cab [data-tr=wins]').click();
  await yes(mine).click();
  await menuButton(mine, 'Showcase', 'All trophies');   // it is bought from All trophies since 20 Dec
  await mine.locator('.sc-sheet [data-tr-mos]').click();
  await yes(mine).click();
  await expect(mine.locator('#screen .cab-top')).toContainText('No. 1');
  await mine.evaluate(async () => { await MosjesSave.cloud.flush(); await MosjesShare.publish(); await MosjesFlexShare.publish(); });

  await theirs.evaluate(() => Shell.go('friends'));
  await theirs.locator('.pf-friend', { hasText: 'Gandalf' }).click();
  await expect(theirs.locator('#screen .vf.c4 .vf-slab')).toHaveCount(12, { timeout: 20000 });
  await expect(theirs.locator('#screen .cab-top')).toContainText('No. 1');
  await expect(theirs.locator('#screen .cab .cab-cell:not(.empty)')).toHaveCount(1);
  if (process.env.SHOT_DIR) await theirs.screenshot({ path: process.env.SHOT_DIR + '/cloud-friend.png', fullPage: true });

  // after a reload your own things are still there (the save went up)
  await mine.reload();
  await expect(mine.locator('#screen .vf.c4 .vf-slab')).toHaveCount(12, { timeout: 20000 });
  await expect(mine.locator('#screen .rentcard')).toContainText('Ends in');
  expect(mine.refused).toEqual([]);
  expect(theirs.refused).toEqual([]);
  expect(mine.errors.concat(theirs.errors)).toEqual([]);
});
