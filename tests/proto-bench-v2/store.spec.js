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

test('Data: any card in any slot (no doubles, easiest to pull first), a Mosje in about 1 in 2 boosters, Holo on any card (25%, last card only)', async ({ page }) => {
  // Gandalf, 7 Dec: every card comes in every version; which card you pull depends only on its strength.
  await player(page, 0);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, kind = (id) => St.card(id).kind, bad = [];
    const packs = 6000, holoKind = {};
    let mosjes = 0, freeMosjes = 0, holoLast = 0, confLast = 0, shinyElse = 0, freeHolo = 0;
        for (let i = 0; i < packs; i++) {
      const cs = St.roll('obby-crew'), ids = cs.map((c) => c.id);
      if (ids.length !== 5 || new Set(ids).size !== 5) bad.push(ids.join());
      const plain = cs.filter((c) => c.finish === 'normal');
      if (cs.findIndex((c) => c.finish !== 'normal') > -1 && cs[cs.length - 1].finish === 'normal') bad.push('shiny not last ' + ids.join());
      for (let k = 1; k < plain.length; k++) if (St.weight(plain[k].id) > St.weight(plain[k - 1].id)) bad.push('order ' + ids.join());
      mosjes += cs.filter((c) => kind(c.id) === 'mosje').length;
      const shiny = cs.filter((c) => c.finish !== 'normal');
      if (shiny.length > 1) shinyElse++;
      shiny.forEach((c) => { if (c.finish === 'holo') { holoLast++; holoKind[kind(c.id)] = (holoKind[kind(c.id)] || 0) + 1; } if (c.finish === 'confetti') confLast++; });
      const f = St.roll('free-weekly');
      if (f.length !== 3 || new Set(f.map((c) => c.id)).size !== 3) bad.push('free ' + f.map((c) => c.id).join());
      freeMosjes += f.filter((c) => kind(c.id) === 'mosje').length;
      freeHolo += f.filter((c) => c.finish === 'holo').length;
    }
    const perPack = (p) => window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').reduce((s, c) => s + St.chance(p, c.id), 0);
    const expected = perPack('obby-crew'), frosty = perPack('frosty');
    let frostyMosjes = 0;
    for (let i = 0; i < packs; i++) frostyMosjes += St.roll('frosty').filter((c) => kind(c.id) === 'mosje').length;
    return { frosty, frostyMosjes, bad: bad.slice(0, 3), packs, mosjes, freeMosjes, holoLast, confLast, shinyElse, freeHolo, holoKind, expected,
      start: window.MOSJES_PACKS.startCoins, price: St.pack('obby-crew').price, bundle: St.pack('obby-crew').bundle };
  });
  expect(r.bad).toEqual([]);
  expect(r.expected).toBeGreaterThan(0.495); expect(r.expected).toBeLessThan(0.505);               // about 1 Mosje per 2 boosters
  expect(r.mosjes / r.packs).toBeGreaterThan(0.44); expect(r.mosjes / r.packs).toBeLessThan(0.54);
  expect(r.frosty).toBeGreaterThan(0.495); expect(r.frosty).toBeLessThan(0.505);                   // the same in Frosty (14 Dec)
  expect(r.frostyMosjes / r.packs).toBeGreaterThan(0.44); expect(r.frostyMosjes / r.packs).toBeLessThan(0.54);
  expect(r.freeMosjes / r.packs).toBeGreaterThan(0.25); expect(r.freeMosjes / r.packs).toBeLessThan(0.36);
  expect(r.holoLast / r.packs).toBeGreaterThan(0.22); expect(r.holoLast / r.packs).toBeLessThan(0.28);   // 1 in 4
  expect(r.confLast / r.packs).toBeLessThan(0.02);                                                  // 1 in 100
  expect(r.shinyElse).toBe(0);                                                                      // one shiny card per pack at most
  expect(r.freeHolo / r.packs).toBeLessThan(0.08);                                                  // about 5%
  expect(Object.keys(r.holoKind).sort()).toEqual(['energy', 'mosje', 'piecie', 'place', 'snelle']);  // Holo lands on every kind of card
  expect(r).toMatchObject({ start: 500, price: 300, bundle: { count: 5, price: 1250 } });
});

test('Phone: coins, no drop chances shown, Buy 1 and Buy 5 spend coins and add packs; too few coins disables buying', async ({ page }) => {
  const errors = await player(page, 1550);
  await expect(page.locator('#screen .shop-hd .coins b')).toHaveText('1550');
  await expect(page.locator('#screen .odds')).toHaveCount(0);   // no drop rates (Gandalf, 7 Dec)
  await expect(page.locator('#screen')).not.toContainText('%');
  await expect(page.locator('#screen')).not.toContainText(/1 in \d/);
  await expect(page.locator('#screen .booster')).toHaveCount(4);   // Eclipse, Frosty, Duure, Alt Art side by side
  await expect(page.locator('#screen .inside')).toHaveCount(0);    // the "Cards in this pack" list is hidden for now (Gandalf, 9 Dec: players stay surprised)
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/store-phone.png', fullPage: true });
  for (const b of await page.locator('#screen .btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(1250);
  expect((await me(page)).packs).toEqual({ 'obby-crew': 1 });

  await page.goto(URL + '#store');
  await expect(page.locator('#screen .mypacks')).toContainText('1 unopened pack');
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop .qty-deal').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(0);
  expect((await me(page)).packs).toEqual({ 'obby-crew': 6 });

  await page.goto(URL + '#store');
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await expect(page.locator('.buy-pop [data-c=yes]')).toBeDisabled();
  await expect(page.locator('.buy-pop .qty-deal')).toBeDisabled();
  await page.locator('.buy-pop [data-c=no]').click();
  await page.reload();
  await expect(page.locator('#screen .mypacks')).toContainText('6 unopened packs');
  await page.locator('#screen [data-do=open]').click();
  await expect.poll(() => route(page)).toBe('packs');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => route(page)).toBe('store');
  await page.locator('#app-nav a[href="#dashboard"]').click();
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(errors).toEqual([]);
});

test('Phone: the free pack is 1 Duure pack (Gandalf, 25 Dec), once a day; a new one is ready the next day (6 Dec: daily)', async ({ page }) => {
  const errors = await player(page, 0);
  // Pretend it is Thursday 3 Dec 2026.
  await page.evaluate(() => { window.MosjesStore.now = () => new Date(2026, 11, 3, 20, 0); window.Shell.go('dashboard'); });
  await page.evaluate(() => window.Shell.go('store'));
  await expect(page.locator('#screen .freebox.ready')).toContainText('Free Duure pack ready');
  await page.locator('#screen [data-do=claim]').click();
  await expect.poll(() => route(page)).toBe('packs');
  await expect(page.locator('#screen .rip-pack')).toHaveAttribute('data-pack', 'duure');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/claimed.png' });
  expect((await me(page)).packs).toEqual({ duure: 1 });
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
  expect((await me(page)).packs).toEqual({ duure: 2 });
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Store: four fanned packs side by side, free pack right; no title, no explainer, no card list; no sideways scroll', async ({ page }) => {
    const errors = await player(page, 1550);
    const boxes = await page.locator('#screen .booster').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, w: r.width, y: r.y }; }));
    expect(boxes).toHaveLength(4);
    expect(boxes[1].x).toBeGreaterThan(boxes[0].x); expect(boxes[2].x).toBeGreaterThan(boxes[1].x);   // one row
    expect(boxes[3].x).toBeGreaterThan(boxes[2].x);
    expect(Math.abs(boxes[0].y - boxes[3].y)).toBeLessThan(2);
    const side = await page.locator('#screen .shop-side').boundingBox();
    expect(side.x).toBeGreaterThan(boxes[3].x + boxes[3].w - 1);
    expect((await page.locator('#screen .booster .pack').first().boundingBox()).width).toBeGreaterThanOrEqual(200);
    await expect(page.locator('#screen .booster h3, #screen .booster .eyebrow, #screen .booster .what, #screen .inside')).toHaveCount(0);
    await expect(page.locator('#screen')).not.toContainText('Tap the pack');
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/store-desktop.png' });
    await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
    await page.locator('.buy-pop .qty-deal').click();
    await page.locator('.buy-pop [data-c=yes]').click();
    await expect.poll(() => route(page)).toBe('packs');
    expect((await me(page)).coins).toBe(300);
    expect(errors).toEqual([]);
  });
});
