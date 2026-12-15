// Bench v2 Shop: booster boxes (Gandalf, 15 Dec 2026). 50 packs + one free card (Confetti, 1 in 10 a Wavey) for 10000 coins, Eclipse and Frosty.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs booster-box
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function player(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((c) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = c; p.ledger = { days: {} }; });
  }, coins);
  await page.goto(URL + '#store');
  await page.reload();
  await expect(page.locator('.shop-boxes')).toBeVisible();
  return errors;
}
/* What the player has, and every Confetti and Wavey copy. */
const state = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me();
  return { coins: p.coins, packs: p.packs, cards: Object.values(p.copies).flat().length, opened: window.MosjesPacksOpened.of(p), pot: window.MosjesPot.amount(),
    paid: Object.values(p.ledger.days).map((d) => d.by.pack), foils: Object.entries(p.copies).flatMap(([id, l]) => l.filter((c) => c.finish === 'confetti' || c.finish === 'wavey').map((c) => ({ id, uid: c.uid, finish: c.finish }))) };
});
const ask = async (page, id) => { await page.locator('[data-buybox=' + id + ']').click(); await expect(page.locator('.box-pop')).toBeVisible(); };
const yes = (page) => page.locator('.box-pop [data-c=yes]');
const route = (page) => page.evaluate(() => window.Shell.current());
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test('only Eclipse and Frosty have a box, 10000 coins each', async ({ page }) => {
  const errors = await player(page, 10000);
  expect(await page.evaluate(() => window.MosjesBox.list().map((p) => [p.id, p.box]))).toEqual(
    ['obby-crew', 'frosty'].map((id) => [id, { count: 50, price: 10000, gift: 'confetti', waveyPct: 10 }]));
  await expect(page.locator('[data-buybox]')).toHaveCount(2);
  await expect(page.locator('.bx-free')).toHaveText('50 packs + 1 free Card');
  await expect(page.locator('.shop-boxes')).not.toContainText(/confetti|wavey|10%/i);
  for (const tag of await page.locator('[data-buybox] .tag').all()) await expect(tag).toHaveText('10000');
  for (const s of await page.locator('.bx-save').all()) await expect(s).toHaveText('save 5000');   // 50 x 300 - 10000, worked out from the prices
  await expect(page.locator('.bx-save')).toHaveCount(2);
  await noSideScroll(page);
  expect(errors).toEqual([]);
});

/* The second roll decides the version: below 0.1 a Wavey. */
for (const [id, roll, finish, name] of [['obby-crew', 0.0999, 'wavey', 'Wavey'], ['frosty', 0.1, 'confetti', 'Confetti'], ['frosty', 0, 'wavey', 'Wavey'], ['obby-crew', 0.9999, 'confetti', 'Confetti']]) {
  test(id + ', roll ' + roll + ': one payment, 50 packs, exactly one free card, a ' + name + ' from its own pool', async ({ page }) => {
    const errors = await player(page, 11200), before = await state(page);
    await ask(page, id);
    await expect(page.locator('.box-pop')).toContainText('50 packs');
    await expect(page.locator('.box-pop')).toContainText('1 free Card');
    await expect(page.locator('.box-pop')).not.toContainText(/confetti|wavey/i);
    await page.locator('.box-pop [data-c=no]').click();
    expect(await state(page)).toEqual(before);   // asking costs nothing
    await ask(page, id);
    await page.evaluate((r) => { const rolls = [0.5, r]; window.MosjesStore.rng = () => rolls.shift(); }, roll);
    await yes(page).click();
    await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');   // Animations Off: the result at once
    const s = await state(page);
    expect(s.coins).toBe(1200);
    expect(s.packs).toEqual({ [id]: 50 });
    expect(s.paid).toEqual([-10000]);
    expect(s.cards).toBe(before.cards + 1);
    expect(s.foils.map((c) => c.finish)).toEqual([finish]);
    expect(s.opened).toBe(before.opened);        // the free card is not an opened pack
    expect(s.pot).toBe(before.pot + 1000);        // the Daily spin's jackpot
    const card = await page.evaluate(([pack, c]) => { const k = window.MosjesStore.card(c); return { name: k.name, foilOnly: !!k.foilOnly, inPool: window.MosjesStore.pack(pack).cards.includes(c) }; }, [id, s.foils[0].id]);
    expect(card.inPool).toBe(true);
    expect(card.foilOnly).toBe(false);
    await expect(page.locator('.boxm-say')).toContainText(name + ' ' + card.name);
    await expect(page.locator('.boxm .pull-aura')).toHaveClass('pull-aura pull-' + finish);
    await expect(page.locator('.boxm-say')).toContainText('50 packs');
    await noSideScroll(page);
    await page.locator('[data-box=open]').click();
    await expect.poll(() => route(page)).toBe('packs');
    await expect(page.locator('#screen .open-hd')).toContainText('50 left');
    expect(errors).toEqual([]);
  });
}

test('every roll of the free card is from the pool, never a foil-only card; stronger cards are rarer', async ({ page }) => {
  await player(page, 10000);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, B = window.MosjesBox, rng = St.rng;
    const out = B.list().map((pk) => {
      const pool = St.pool(pk).filter((c) => !c.foilOnly), seen = {}, N = 4000;
      for (let i = 0; i < N; i++) { St.rng = () => (i + 0.5) / N; const c = B.pick(pk); seen[c.id] = (seen[c.id] || 0) + 1; }
      const sum = pool.reduce((s, c) => s + St.packWeight(pk, c), 0);
      return { strays: Object.keys(seen).filter((k) => !pool.some((c) => c.id === k)), off: Math.max(...pool.map((c) => Math.abs((seen[c.id] || 0) - N * St.packWeight(pk, c) / sum))) };
    });
    St.rng = () => 0.9999999;
    const last = B.list().map((pk) => !!B.pick(pk).foilOnly);
    St.rng = rng;
    return { out, last };
  });
  for (const o of r.out) { expect(o.strays).toEqual([]); expect(o.off).toBeLessThanOrEqual(1.01); }   // exactly the pull weights
  expect(r.last).toEqual([false, false]);
});

/* The free card stands in front of the box, at its side corner (Gandalf, 15 Dec: not on top). */
test('the free card is in front of the box and leaves the name and 50 PACKS free', async ({ page }) => {
  await player(page, 10000);
  for (const id of ['obby-crew', 'frosty']) {
    const r = await page.locator('[data-buybox=' + id + ']').evaluate((el) => {
      const b = (s) => { const x = el.querySelector(s).getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom }; };
      return { card: b('.bx-card img'), front: b('.bx-front'), pill: b('.bx-front em'), top: b('.bx-top') };
    });
    expect(r.card.t).toBeGreaterThan(r.top.b);                       // not on the lid
    expect(r.card.b).toBeGreaterThanOrEqual(r.front.b - 1);          // nearer: its foot is lower on the screen
    expect(r.card.l >= r.pill.r || r.card.r <= r.pill.l).toBe(true); // beside the pill
  }
});

test('too few coins: it says how many, nothing can be bought', async ({ page }) => {
  const errors = await player(page, 9999), before = await state(page);
  await ask(page, 'frosty');
  await expect(page.locator('.bx-why')).toHaveText('You need 1 more coins.');
  await expect(yes(page)).toBeDisabled();
  expect((await page.evaluate(() => window.MosjesBox.buy('frosty'))).error).toBeTruthy();
  expect((await page.evaluate(() => window.MosjesBox.buy('duure'))).error).toBeTruthy();   // no Duure box
  expect(await state(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('a save without room for all of it refuses the box', async ({ page }) => {
  await player(page, 14000);
  const before = await state(page);
  const room = (n) => page.evaluate((k) => { const S = window.MosjesStore; S.saveMax = S.saveSize() + k * 5 * 150 + 100; }, n);
  await room(50);   // the packs fit, the card on top does not
  await ask(page, 'obby-crew');
  await expect(page.locator('.bx-why')).toHaveText('No room for a box: sell some cards first.');
  await expect(yes(page)).toBeDisabled();
  expect((await page.evaluate(() => window.MosjesBox.buy('obby-crew'))).error).toBeTruthy();
  expect(await state(page)).toEqual(before);
  await page.locator('.box-pop [data-c=no]').click();
  await room(51);
  await ask(page, 'obby-crew');
  await yes(page).click();
  await expect(page.locator('.boxm')).toBeVisible();
});

test('a reload while the box opens loses nothing and pays once', async ({ page }) => {
  await player(page, 10000);
  await page.evaluate(() => { window.UI.animSetting('normal'); window.MomentFx.hold(true); });
  await ask(page, 'obby-crew');
  await yes(page).click();
  await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'shut');
  const during = await state(page);
  expect([during.coins, during.packs['obby-crew'], during.foils.length]).toEqual([0, 50, 1]);
  await page.reload();
  await expect(page.locator('.shop-boxes')).toBeVisible();
  expect(await state(page)).toEqual(during);
  await expect(page.locator('#screen .mypacks')).toContainText('50 unopened packs');
});

test('the moment: shut, lid open, card turns in front of the box; a tap skips to the end; Later stays in the Shop', async ({ page }) => {
  const errors = await player(page, 20000);
  await page.evaluate(() => { window.UI.animSetting('normal'); window.MomentFx.hold(true); });
  const box = page.locator('.boxm');
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.01; });   // a Wavey
  await ask(page, 'frosty');
  await yes(page).click();
  for (const s of ['shut', 'open', 'flip', 'end']) { await expect(box).toHaveAttribute('data-stage', s); await expect(box.locator('.pull-aura')).toHaveClass('pull-aura pull-' + (s === 'flip' || s === 'end' ? 'wavey' : 'confetti')); if (s !== 'end') await page.evaluate(() => window.MomentFx.step()); }
  await page.locator('[data-box=done]').click();
  await expect(box).toHaveCount(0);
  expect(await route(page)).toBe('store');
  await ask(page, 'frosty');
  await yes(page).click();
  await box.click({ position: { x: 20, y: 20 } });
  await expect(box).toHaveAttribute('data-stage', 'end');
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  const s = await state(page);
  expect([s.coins, s.packs.frosty, s.foils.length]).toEqual([0, 100, 2]);
  expect(errors).toEqual([]);
});

test('an old save without a pack count keeps its count when the free card comes in', async ({ page }) => {
  await player(page, 10000);
  const r = await page.evaluate(() => {
    const S = window.MosjesSave, O = window.MosjesPacksOpened;
    S.changeMe((p) => { if (p.stats) delete p.stats.packsOpened; });
    const before = O.of(S.me());
    window.MosjesBox.buy('frosty');
    return [before, O.of(S.me())];
  });
  expect(r[1]).toBe(r[0]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('the opened box fits the screen', async ({ page }) => {
    const errors = await player(page, 10000);
    await ask(page, 'obby-crew');
    await yes(page).click();
    const b = await page.locator('.boxm-act').boundingBox(), c = await page.locator('.boxm-card').boundingBox();
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(1080);
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
});
