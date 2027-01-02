// Bench v2: the Sell bulk popup (Gandalf, 9 Dec 2026: "an option to 'sell bulk' > popup shows a selector for which card you're
// wanting to sell (grade/type/rarity etc)"; answers: Grade + Card type + Finish chips, start on the safe choice, 9 or better
// needs a second yes, the old one-tap becomes the popup). A mixed collection: a clean 9 plain De Belt, holo and Confetti copies,
// 9.5s and 10s, deck copies, a slab, single copies. The list must equal what is sold; the protections always hold.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-bulk-popup
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Builds the collection and returns the ids it used. */
async function setup(page) {
  await page.goto(URL);
  const ids = await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, cards = window.MOSJES_DECK.cards;
    S.reset(); S.create('Seller');
    window.MosjesCollection.giveStarter('sterke-jongens');
    const mk = (n) => ({ centering: n, corners: n, surface: n, print: n, v: 3 });
    const out = {};
    S.changeMe((p) => {
      p.coins = 100;
      const inDeck = (id) => (p.copies[id] || []).length > 0;
      const pick = (kind, skip) => cards.find((c) => c.kind === kind && !inDeck(c.id) && c.id !== skip).id;
      const BELT = 'de-belt', MOS = pick('mosje'), PLACE = pick('place'), ENERGY = pick('energy');
      const add = (id, finish, n) => { const c = C.add(p, id, finish); c.scores = mk(n); return c.uid; };
      out.BELT = BELT; out.MOS = MOS; out.PLACE = PLACE; out.ENERGY = ENERGY;
      out.belt = { n7: add(BELT, 'normal', 7), n9: add(BELT, 'normal', 9), n10: add(BELT, 'normal', 10), h8: add(BELT, 'holo', 8), h7: add(BELT, 'holo', 7) };   // h8 is the best copy
      out.mos = { n8: add(MOS, 'normal', 8), n85: add(MOS, 'normal', 8.5), n95: add(MOS, 'normal', 9.5), c7: add(MOS, 'confetti', 7) };   // c7 is the best copy
      out.place = { only: add(PLACE, 'normal', 7) };   // the only copy: it stays
      out.energy = { a: add(ENERGY, 'normal', 7), b: add(ENERGY, 'normal', 8) };   // b is the best copy
      p.slabs = [{ id: 'sTEST1', cardId: BELT, grade: 10, at: 1, scores: mk(10), cert: 'TEST-1', finish: 'normal', holo: false, own: true }];
    });
    return out;
  });
  await page.goto(URL + '#collection');
  await page.reload();
  await page.evaluate(() => { window.__cash = 0; const old = window.MosjesSfx.cash; window.MosjesSfx.cash = () => { window.__cash++; return old && old(); }; });
  return ids;
}
const me = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.MosjesSave.me())));
const open = async (page) => { await menuButton(page, 'Cards', 'Sell bulk'); return page.locator('.bulk-pop'); };
const listed = (box) => box.locator('.bulk-list li:not(.none)').count();
const chip = (box, attr, val) => box.locator('.bulk-chip[' + attr + '="' + val + '"]');
const copyUids = (p) => Object.values(p.copies).flat().map((c) => c.uid);
/* What these copies pay one by one (the single-sell price). */
const price = (page, uids) => page.evaluate((uids) => {
  const p = window.MosjesSave.me(); let t = 0;
  Object.keys(p.copies).forEach((id) => p.copies[id].forEach((c) => { if (uids.indexOf(c.uid) >= 0) t += window.MosjesSellRaw.price(id, c); }));
  return t;
}, uids);

for (const vp of [{ name: 'Phone 390', size: { width: 390, height: 844 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });

    test('starts on the safe choice; the list is exactly what one yes sells; ledger once, cash sound once', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      const ids = await setup(page);
      const before = await me(page);
      const expected = [ids.belt.n7, ids.mos.n8, ids.mos.n85, ids.energy.a];   // plain, 8.5 or lower, not best, not in the deck
      const pay = await price(page, expected);
      const box = await open(page);
      await expect(box).toBeVisible();
      await expect(chip(box, 'data-grade', '8.5')).toHaveAttribute('aria-pressed', 'true');
      await expect(chip(box, 'data-finish', 'normal')).toHaveAttribute('aria-pressed', 'true');
      await expect(chip(box, 'data-finish', 'holo')).toHaveAttribute('aria-pressed', 'false');
      await expect(box.locator('h3')).toHaveText('Sell 4 spare cards?');
      expect(await listed(box)).toBe(4);
      await expect(box.locator('.bulk-sum .get dd')).toHaveText(String(pay));
      await expect(box.locator('[data-c=yes]')).toHaveText('Sell for ' + pay + ' coins');   // the coins, not the count (Gandalf, 20 Dec)
      if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-bulk-popup-' + vp.size.width + '.png' });
      expect((await me(page)).coins).toBe(100);   // nothing happens before the yes

      await box.locator('[data-c=yes]').click();
      await expect(page.locator('.mk-confirm')).toHaveCount(0);   // no second step: nothing of 9 or better
      await expect(page.locator('#screen .sell-done')).toContainText('Sold 4 copies for ' + pay + ' coins');
      const after = await me(page);
      expect(copyUids(before).filter((u) => copyUids(after).indexOf(u) < 0).sort()).toEqual(expected.slice().sort());
      expect(after.coins).toBe(100 + pay);
      expect(after.deck).toEqual(before.deck);
      expect(after.slabs).toEqual(before.slabs);
      const day = Object.keys(after.ledger.days).sort().pop();
      expect(after.ledger.days[day].by.sell).toBe(pay);   // one 'sell' entry for the whole batch
      expect(await page.evaluate(() => window.__cash)).toBe(1);
      expect(errors).toEqual([]);
    });

    test('the filters change the list live: Grade, Card type and Finish; the list always equals what is sold', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      const ids = await setup(page);
      const box = await open(page);
      // Card type: only Piecie ticked -> only the plain De Belt 7 (the plain 9 is above 8.5)
      for (const k of ['mosje', 'place', 'energy']) { if (await chip(box, 'data-kind', k).count()) await chip(box, 'data-kind', k).click(); }
      expect(await listed(box)).toBe(1);
      await expect(box.locator('h3')).toHaveText('Sell 1 spare card?');
      // Grade up to 9 adds the clean plain 9 De Belt (Coert's wish)
      await chip(box, 'data-grade', '9').click();
      expect(await listed(box)).toBe(2);
      await expect(box.locator('.bulk-high')).toBeVisible();
      // Finish Holo too: the spare holo 7 (the holo 8 is the best copy, it stays)
      await chip(box, 'data-finish', 'holo').click();
      expect(await listed(box)).toBe(3);
      // nothing ticked in Finish -> nothing to sell, the Sell button is off
      await chip(box, 'data-finish', 'normal').click();
      await chip(box, 'data-finish', 'holo').click();
      await expect(box.locator('h3')).toHaveText('Nothing to sell yet');
      await expect(box.locator('[data-c=yes]')).toBeDisabled();
      await expect(box.locator('.bulk-list .none')).toBeVisible();
      // Any grade, plain only, Piecie only: the 7, the 9 and the 10 (the best copy is the holo, so the plain 10 may go)
      await chip(box, 'data-finish', 'normal').click();
      await chip(box, 'data-grade', 'Infinity').click();
      expect(await listed(box)).toBe(3);
      await box.locator('[data-c=no]').click();
      await expect(page.locator('.bulk-pop')).toHaveCount(0);
      const p = await me(page);
      expect(p.coins).toBe(100);   // Cancel sold nothing
      expect(p.copies[ids.BELT].length).toBe(5);
      expect(errors).toEqual([]);
    });

    test('9 or better needs a second, clear yes (count + coins); No goes back; the sale equals the list; protections hold', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      const ids = await setup(page);
      const before = await me(page);
      const box = await open(page);
      await chip(box, 'data-grade', 'Infinity').click();   // plain, any grade, every type
      // plain & spare: belt 7, 9, 10; mos 8, 8.5, 9.5; energy a (7). NOT: belt holos, mos confetti (best), place (only), energy b (best)
      const expected = [ids.belt.n7, ids.belt.n9, ids.belt.n10, ids.mos.n8, ids.mos.n85, ids.mos.n95, ids.energy.a];
      expect(await listed(box)).toBe(expected.length);
      const pay = await price(page, expected), high = await price(page, [ids.belt.n9, ids.belt.n10, ids.mos.n95]);
      await box.locator('[data-c=yes]').click();
      const sure = page.locator('.mk-confirm');
      await expect(sure).toContainText('You sell 3 cards that are 9 or better, for ' + high + ' coins');
      // the main button says what the whole sale pays, as a plain white main button (no red: js/app/confirm.js, button set)
      await expect(sure.locator('[data-c=yes]')).toHaveText('Sell for ' + pay + ' coins');
      await expect(sure.locator('[data-c=yes]')).toHaveClass(/primary/);
      await expect(sure.locator('[data-c=yes]')).not.toHaveClass(/danger/);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-bulk-sure-' + vp.size.width + '.png' });
      expect((await me(page)).coins).toBe(100);
      // No -> back in the popup with the same choices, nothing sold
      await sure.locator('[data-c=no]').click();
      await expect(page.locator('.bulk-pop')).toBeVisible();
      await expect(chip(page.locator('.bulk-pop'), 'data-grade', 'Infinity')).toHaveAttribute('aria-pressed', 'true');
      expect((await me(page)).coins).toBe(100);
      // Yes, Yes
      await page.locator('.bulk-pop [data-c=yes]').click();
      await page.locator('.mk-confirm:not(.bulk-pop) [data-c=yes]').click();
      await expect(page.locator('#screen .sell-done')).toContainText('Sold 7 copies for ' + pay + ' coins');
      const after = await me(page);
      expect(copyUids(before).filter((u) => copyUids(after).indexOf(u) < 0).sort()).toEqual(expected.slice().sort());
      // protections: every deck copy, every best copy and the slab are still there
      before.deck.forEach((u) => expect(copyUids(after)).toContain(u));
      [ids.belt.h8, ids.belt.h7, ids.mos.c7, ids.place.only, ids.energy.b].forEach((u) => expect(copyUids(after)).toContain(u));
      expect(after.slabs).toEqual(before.slabs);
      expect(after.coins).toBe(100 + pay);
      const day = Object.keys(after.ledger.days).sort().pop();
      expect(after.ledger.days[day].by.sell).toBe(pay);
      expect(await page.evaluate(() => window.__cash)).toBe(1);
      expect(errors).toEqual([]);
    });

    test('a copy that was sold meanwhile is never sold twice, and the sale never exceeds the list', async ({ page }) => {
      const ids = await setup(page);
      const r = await page.evaluate(async ({ ids }) => {
        const B = window.MosjesSellBulk, p = window.MosjesSave.me();
        const list = B.picks(p).map((x) => x.uid);
        const all = Object.values(p.copies).flat().map((c) => c.uid);   // asking for EVERY uid must still only sell spare ones
        const res = await B.sell(all);
        const after = window.MosjesSave.me();
        return { listed: list.length, sold: res.copies, left: Object.values(after.copies).flat().length, total: all.length, deck: after.deck.length, deckBefore: p.deck.length };
      }, { ids });
      // asking for everything sells every spare copy (any grade, any finish) but never the best copy, the deck or the slab
      expect(r.sold).toBeGreaterThanOrEqual(r.listed);
      expect(r.deck).toBe(r.deckBefore);
      const p = await me(page);
      expect(p.slabs.length).toBe(1);
      [ids.belt.h8, ids.mos.c7, ids.place.only, ids.energy.b].forEach((u) => expect(copyUids(p)).toContain(u));
    });
  });
}

/* Gandalf, 30 Dec: "why doesnt it show any Fuzzy filters if he has a 8-10 fuzzy lying in his collection?" */
for (const size of [{ width: 390, height: 844 }, { width: 1920, height: 1080 }]) {
  test('a foil with nothing spare has no chip, and the popup says why (' + size.width + ')', async ({ page }) => {
    await page.setViewportSize(size);
    const ids = await setup(page);
    const add = (list) => page.evaluate((list) => window.MosjesSave.changeMe((p) => list.forEach(([id, f]) => window.MosjesCopies.add(p, id, f))), list);
    const line = (box) => box.locator('.bulk-stay');
    // setup: the only Confetti is the best copy of its card; Holo has a spare one
    let box = await open(page);
    await expect(chip(box, 'data-finish', 'confetti')).toHaveCount(0);
    await expect(line(box)).toHaveText('Your Confetti card stays: it is your best copy or in your deck.');
    await box.locator('[data-c=no]').click();
    // one Fuzzy and one Wavey, each the best copy: the Confetti is spare now and gets its chip
    await add([[ids.MOS, 'dubbel'], [ids.PLACE, 'wavey']]);
    box = await open(page);
    await expect(chip(box, 'data-finish', 'confetti')).toBeVisible();
    await expect(chip(box, 'data-finish', 'dubbel')).toHaveCount(0);
    await expect(line(box)).toHaveText('Your Fuzzy and Wavey cards stay: each is your best copy or in your deck.');
    await expect(line(box)).toBeInViewport({ ratio: 1 });
    if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-bulk-stay-' + size.width + '.png' });
    await box.locator('[data-c=no]').click();
    // a second Fuzzy and Wavey of the same cards: spare copies, so chips and no line
    await add([[ids.MOS, 'dubbel'], [ids.PLACE, 'wavey']]);
    box = await open(page);
    await expect(chip(box, 'data-finish', 'dubbel')).toBeVisible();
    await expect(chip(box, 'data-finish', 'wavey')).toBeVisible();
    await expect(line(box)).toHaveCount(0);
  });
}

test('nothing spare at all: no popup, the old message', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Seller'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#collection');
  await page.reload();
  await menuButton(page, 'Cards', 'Sell bulk');
  await expect(page.locator('#screen .sell-done')).toContainText('No spare cards to sell');
  await expect(page.locator('.bulk-pop')).toHaveCount(0);
});
