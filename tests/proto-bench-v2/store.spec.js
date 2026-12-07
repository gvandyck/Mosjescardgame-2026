// Bench v2 screen 5: the Store (#store). Phone and desktop. Numbers from prototypes/bench-v2/data/packs.json.
// Run: BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs store
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function player(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((c) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = c; });
  }, coins);
  await page.goto(URL + '#store');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

test('Data: every deck card has a rarity; packs roll C, C, C, C-or-U 50/50, U-or-Rare 50/50 with a Holo (20%) or Confetti (1%) last card (lowest first, no doubles); free pack 3 cards', async ({ page }) => {
  // Gandalf, 30 Nov: Holo is a shiny version of ANY card (not a rarity); 4th card a 50% chance at Uncommon.
  await player(page, 0);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, P = window.MOSJES_PACKS, bad = [];
    const missing = window.MOSJES_DECK.cards.filter((c) => !St.rarityOf(c.id)).map((c) => c.id);
    const fourth = { common: 0, uncommon: 0 }, last = { uncommon: 0, rare: 0 }, freeLast = {};
    let holoLast = 0, holoElse = 0, freeHolo = 0, confLast = 0;
    const rank = (id) => P.rarities.find((x) => x.id === id).rank;
    // A Confetti or Vissa can be ANY card, a Common too (6-7 Dec), and comes out last: skip the rarity rules for it.
    const any = (c) => c.finish === 'confetti' || c.finish === 'vissa';
    for (let i = 0; i < 600; i++) {
      const cs = St.roll('obby-crew'), ids = cs.map((c) => c.id), rs = ids.map((id) => P.rarity[id]);
      if (ids.length !== 5 || new Set(ids).size !== 5) bad.push(ids.join());
      if (rs.slice(0, 3).some((x) => x !== 'common') || !['common', 'uncommon'].includes(rs[3]) || (!any(cs[4]) && !['uncommon', 'rare'].includes(rs[4]))) bad.push(rs.join());
      for (let k = 1; k < (any(cs[4]) ? 4 : 5); k++) if (rank(rs[k]) < rank(rs[k - 1])) bad.push('order ' + rs.join());
      fourth[rs[3]]++; last[rs[4]]++;
      if (cs[4].finish === 'holo') holoLast++;
      if (cs[4].finish === 'confetti') confLast++;
      holoElse += cs.slice(0, 4).filter((c) => c.finish !== 'normal').length;
      const f = St.roll('free-weekly'), fr = f.map((c) => P.rarity[c.id]);
      if (f.length !== 3 || fr[0] !== 'common' || fr[1] !== 'common' || (!any(f[2]) && fr[2] === 'common')) bad.push('free ' + fr.join());
      freeLast[fr[2]] = (freeLast[fr[2]] || 0) + 1;
      if (f[2].finish !== 'normal') freeHolo++;
      holoElse += f.slice(0, 2).filter((c) => c.finish !== 'normal').length;
    }
    return { missing, bad, fourth, last, holoLast, confLast, holoElse, freeLast, freeHolo, noHoloRarity: !P.rarities.some((x) => x.id === 'holo'), start: P.startCoins, price: St.pack('obby-crew').price, bundle: St.pack('obby-crew').bundle };
  });
  expect(r.missing).toEqual([]);
  expect(r.bad).toEqual([]);
  expect(r.noHoloRarity).toBe(true);
  expect(r.fourth.uncommon).toBeGreaterThan(220); expect(r.fourth.uncommon).toBeLessThan(380);   // about 50%
  expect(r.last.rare).toBeGreaterThan(220); expect(r.last.rare).toBeLessThan(380);               // about 50%
  expect(r.holoLast).toBeGreaterThan(75); expect(r.holoLast).toBeLessThan(170);                  // about 1 in 5 (BUILD-DECISIONS.md)
  expect(r.confLast).toBeLessThan(20);                                                             // about 1 in 100
  expect(r.holoElse).toBe(0);                                                                      // only the last card can be Holo or Confetti
  expect(r.freeLast.uncommon).toBeGreaterThan(r.freeLast.rare);
  expect(r.freeHolo).toBeLessThan(80);                                                             // about 5%
  expect(r).toMatchObject({ start: 500, price: 100, bundle: { count: 5, price: 400 } });
});

test('Phone: coins, drop rates, Buy 1 and Buy 5 spend coins and add packs; too few coins disables buying', async ({ page }) => {
  const errors = await player(page, 500);
  await expect(page.locator('#screen .shop-hd .coins b')).toHaveText('500');
  await expect(page.locator('#screen .odds li')).toHaveCount(5);
  await expect(page.locator('#screen .odds')).toContainText('20% last card');   // Holo 1 in 5 boosters
  await expect(page.locator('#screen .odds')).toContainText('1% last card');    // Confetti 1 in 100
  await expect(page.locator('#screen .inside .chip')).toHaveCount(await page.evaluate(() => window.MOSJES_DECK.cards.length));   // every card of the pool (71 since 2 Dec)
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/store-phone.png', fullPage: true });
  for (const b of await page.locator('#screen .btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  await page.locator('#screen [data-do=buy1]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(400);
  expect((await me(page)).packs).toEqual({ 'obby-crew': 1 });

  await page.goto(URL + '#store');
  await expect(page.locator('#screen .mypacks')).toContainText('1 unopened pack');
  await page.locator('#screen [data-do=buy5]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(0);
  expect((await me(page)).packs).toEqual({ 'obby-crew': 6 });

  await page.goto(URL + '#store');
  await expect(page.locator('#screen [data-do=buy1]')).toBeDisabled();
  await expect(page.locator('#screen [data-do=buy5]')).toBeDisabled();
  await page.reload();
  await expect(page.locator('#screen .mypacks')).toContainText('6 unopened packs');
  await page.locator('#screen [data-do=open]').click();
  await expect.poll(() => route(page)).toBe('packs');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => route(page)).toBe('store');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(errors).toEqual([]);
});

test('Phone: the free pack can be claimed once a day; a new one is ready the next day (Gandalf, 6 Dec: daily)', async ({ page }) => {
  const errors = await player(page, 0);
  // Pretend it is Thursday 3 Dec 2026.
  await page.evaluate(() => { window.MosjesStore.now = () => new Date(2026, 11, 3, 20, 0); window.Shell.go('dashboard'); });
  await page.evaluate(() => window.Shell.go('store'));
  await expect(page.locator('#screen .freebox.ready')).toContainText('Free pack ready');
  await page.locator('#screen [data-do=claim]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).packs).toEqual({ 'free-weekly': 1 });
  expect((await me(page)).daily.packClaimed).toBe('2026-12-03');
  await page.evaluate(() => window.Shell.go('store'));
  await expect(page.locator('#screen .freebox')).toContainText('Next free pack: Friday 4 Dec');
  await expect(page.locator('#screen [data-do=claim]')).toHaveCount(0);
  // Later that day: still claimed. Just after midnight: a new one.
  const ready = await page.evaluate(() => {
    const St = window.MosjesStore, p = window.MosjesSave.me();
    St.now = () => new Date(2026, 11, 3, 23, 59); const sun = St.freeReady(p);
    St.now = () => new Date(2026, 11, 4, 0, 1); const mon = St.freeReady(p);
    return { sun, mon, again: St.claimFree().ok, twice: St.claimFree().error };
  });
  expect(ready).toEqual({ sun: false, mon: true, again: true, twice: 'You already have today’s free pack.' });
  expect((await me(page)).packs).toEqual({ 'free-weekly': 2 });
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Store: big booster left, free pack and drop rates right; no sideways scroll', async ({ page }) => {
    const errors = await player(page, 500);
    const booster = await page.locator('#screen .booster').boundingBox(), side = await page.locator('#screen .shop-side').boundingBox();
    expect(side.x).toBeGreaterThan(booster.x + booster.width);
    expect((await page.locator('#screen .booster .pack').boundingBox()).width).toBeGreaterThanOrEqual(250);
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/store-desktop.png' });
    await page.locator('#screen [data-do=buy5]').click();
    await expect.poll(() => route(page)).toBe('packs');
    expect((await me(page)).coins).toBe(100);
    expect(errors).toEqual([]);
  });
});
