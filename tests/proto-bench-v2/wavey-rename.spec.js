// "Vissa" is called "Wavey" (7 Dec 2026): a save from before, with a Vissa copy, Vissa slabs and one of them listed on the
// Market, opens as Wavey with nothing lost, and no screen says the old name.
// Run: BENCH_PORT=5682 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs wavey-rename
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* What the old version wrote to this device. */
async function oldSave(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld;
    S.reset(); W.reset(); S.create('Coert');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { C.sync(p); p.coins = 777; p.slabs = []; });
    W.tick(); W.save();
    const save = JSON.parse(localStorage.getItem(S.KEY)), world = JSON.parse(localStorage.getItem(W.KEY));
    const p = save.profiles[save.current], now = Date.now();
    p.copies['michelle-iron-tuk'][0].finish = 'vissa';
    const slab = (id, cardId, grade, cert) => ({ id, cardId, grade, finish: 'vissa', holo: true, cert, at: now, scores: C.scoresFor(grade, Math.random) });
    p.slabs = [Object.assign(slab('s1', 'michelle-iron-tuk', 10, 90001), { topper: { no: 1, of: 1 }, listing: 'l1' }), slab('s2', 'alyssa-bulldozer', 9.5, 90002)];
    const listed = Object.assign({}, p.slabs[0]); delete listed.listing;
    world.listings.push({ id: 'l1', slab: listed, seller: p.id, sellerName: p.name, price: 900, at: now, ends: now + 3 * 86400e3 });
    world.toppers['michelle-iron-tuk_vissa'] = ['s1'];
    world.sales.unshift({ t: now, kind: 'quick', cardId: 'alyssa-bulldozer', grade: 9, finish: 'vissa', price: 100, seller: p.id, sellerName: p.name });
    localStorage.setItem(S.KEY, JSON.stringify(save));
    localStorage.setItem(W.KEY, JSON.stringify(world));
  });
  await page.reload();
  return errors;
}
const go = (page, r) => page.evaluate((x) => { location.hash = x; }, r);
/* Everything a player can read or hear on this screen. */
const words = (page) => page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' '));

test('an old save with a Vissa slab on the Market opens as Wavey, with nothing lost', async ({ page }) => {
  const errors = await oldSave(page);
  const me = await page.evaluate(() => window.MosjesSave.me());
  expect(me.coins).toBe(777);
  expect(me.copies['michelle-iron-tuk'][0].finish).toBe('wavey');
  expect(me.slabs.map((s) => [s.id, s.finish, s.grade, s.listing || ''])).toEqual([['s1', 'wavey', 10, 'l1'], ['s2', 'wavey', 9.5, '']]);
  expect(me.slabs[0].topper).toEqual({ no: 1, of: 1 });

  await go(page, 'collection');
  const mine = page.locator('#screen .vault [data-slab="s2"]');
  await expect(mine).toContainText('WAVEY');
  await expect(mine).toHaveClass(/\blk-wavey\b/);   // a 9.5: the white label with waves
  expect(await words(page)).not.toMatch(/vissa/i);
  if (SHOTS) { await mine.scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/wavey-vault.png' }); }

  // The card itself: the same foil, from files that are there under the new name.
  const card = page.locator('#screen .coll-grid [data-card="michelle-iron-tuk"] .mc');
  await expect(card).toHaveClass(/fin-wavey/);
  const tile = await card.locator('.art .pat-base').first().evaluate(async (el) => {
    const url = /url\("([^"]+)"\)/.exec(getComputedStyle(el).backgroundImage)[1];
    return [url.split('/').pop(), (await fetch(url)).status];
  });
  expect(tile[0]).toMatch(/^wavey(\.png|\.svg)$/);
  expect(tile[1]).toBe(200);

  // Your own listing is still yours.
  await go(page, 'market');
  const listing = page.locator('#screen .mk-from [data-from="l:l1"]');   // From players, yours first (21 Dec)
  await expect(listing).toContainText('Your slab');
  expect(await page.locator('#screen .mk-shelf, #screen .mk-deals').allInnerTexts().then((t) => t.join(' '))).not.toMatch(/vissa/i);
  expect(await words(page)).not.toMatch(/vissa/i);
  await listing.click();
  await expect(page.locator('.mk-look')).toContainText('Wavey');
  await page.locator('.mk-look [data-look=go]', { hasText: 'Take down' }).click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect.poll(() => page.evaluate(() => window.MosjesSave.me().slabs.map((s) => [s.id, s.finish, s.listing || '']))).toEqual([['s1', 'wavey', ''], ['s2', 'wavey', '']]);

  // The number given out before stays given out: the next one is No. 2.
  const again = await page.evaluate(() => window.MarketService.claimTopper({ id: 's9', cardId: 'michelle-iron-tuk', grade: 10, finish: 'wavey' }));
  expect(again.no).toBe(2);

  // And the save on this device is rewritten under the new name.
  expect(await page.evaluate(() => localStorage.getItem(window.MosjesSave.KEY).includes('"vissa"'))).toBe(false);
  expect(errors).toEqual([]);
});
