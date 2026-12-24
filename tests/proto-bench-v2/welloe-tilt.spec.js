// Bench v2 battle: cards on the field lie a tiny bit crooked, as if a person put them down (Gandalf, 24 Dec 2026).
// Super minimal: de Bank and the Place 0.3 to 0.6 degrees, the Active 0.2 to 0.4, the deck 0.2 to 0.3, left or right.
// The tilt is fixed per card and spot (never Math.random: the board is drawn again after every action), it uses the CSS
// property rotate (so effects and hover keep transform), and empty slots, labels, panels and pop-ups stay straight.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

/* Every tilted thing on the board: { key: degrees } */
const tilts = (page) => page.evaluate(() => {
  const out = {}, deg = (el) => { const v = getComputedStyle(el).rotate; return v === 'none' ? 0 : parseFloat(v); };
  document.querySelectorAll('#app .tile[data-mos]').forEach((el) => { out[(el.classList.contains('active') ? 'active:' : 'bank:') + el.dataset.mos] = deg(el); });
  document.querySelectorAll('#app .dplacecard').forEach((el) => { out['place'] = deg(el); });
  document.querySelectorAll('#app [data-pile=deck] .pstk').forEach((el) => { out['deck:' + el.closest('[data-pile]').dataset.p] = deg(el); });
  return out;
});
const RANGE = { bank: [0.3, 0.6], place: [0.3, 0.6], active: [0.2, 0.4], deck: [0.2, 0.3] };
function inRange(t) {
  Object.keys(t).forEach((key) => {
    const [lo, hi] = RANGE[key.split(':')[0]], a = Math.abs(t[key]);
    expect(a, key + ' is never straight').toBeGreaterThan(0);
    expect(a, key).toBeGreaterThanOrEqual(lo - 1e-9);
    expect(a, key).toBeLessThanOrEqual(hi + 1e-9);
    expect(a, key).toBeLessThanOrEqual(0.6);
  });
}

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['desktop 1366 x 768', { viewport: { width: 1366, height: 768 }, ...DESK }], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('every card on the field has its own small tilt, inside the ranges', async ({ page }) => {
      await board(page, { place: 0, hand: 5, bench: ['alyssa-bulldozer', 'dj-8020', 'michelle-iron-tuk'] });
      const t = await tilts(page);
      expect(Object.keys(t).sort()).toEqual(['active:a0', 'active:a1', 'bank:b00', 'bank:b01', 'bank:b02', 'bank:b10', 'bank:b11', 'bank:b12', 'deck:0', 'deck:1', 'place']);
      inRange(t);
      expect(new Set(Object.values(t)).size).toBeGreaterThan(5);                         // not one tilt for all
      expect(Object.values(t).some((x) => x < 0) && Object.values(t).some((x) => x > 0)).toBe(true);   // left and right
      /* the numbers live in one place */
      expect(await page.evaluate(() => window.UI.TILT)).toEqual({ bench: [0.3, 0.6], place: [0.3, 0.6], active: [0.2, 0.4], deck: [0.2, 0.3] });
      /* rotate, not transform: a tile's own transform has no turn in it; the card turns around its centre */
      const how = await page.evaluate(() => Array.from(document.querySelectorAll('#app .tile[data-mos], #app .dplacecard')).map((el) => {
        const cs = getComputedStyle(el), m = cs.transform === 'none' ? new DOMMatrix() : new DOMMatrix(cs.transform);
        return { turn: Math.abs(Math.atan2(m.b, m.a)), origin: cs.transformOrigin.split(' ').map(parseFloat), w: el.offsetWidth, h: el.offsetHeight, inline: el.style.rotate };
      }));
      how.forEach((x) => {
        expect(x.turn).toBeLessThan(1e-6);
        expect(x.inline).toMatch(/^-?0\.\d+deg$/);
        expect(Math.abs(x.origin[0] - x.w / 2)).toBeLessThan(0.6);
        expect(Math.abs(x.origin[1] - x.h / 2)).toBeLessThan(0.6);
      });
    });

    test('the tilt is the same after 10 renders and after other cards are played', async ({ page }) => {
      await board(page, { place: 0, hand: ['youri-speedrunner', 'energy-physical'], bench: ['alyssa-bulldozer'] });
      await change(page, (s) => { s.players[1].hand = []; });
      const first = await tilts(page);
      for (let i = 0; i < 10; i++) {
        await page.evaluate(() => window.UI.render());
        expect(await tilts(page)).toEqual(first);
      }
      /* play other cards through the real engine: a Mosje onto de Bank, an Energy */
      const done = await page.evaluate(() => {
        const UI = window.UI, out = [];
        out.push(UI.dispatch({ type: 'bench', uid: 'h0' })); UI.clearPopups(); UI.closeSheet();
        out.push(UI.dispatch({ type: 'attach', uid: 'h1', target: 'a0' })); UI.clearPopups(); UI.closeSheet();
        return out;
      });
      expect(done).toEqual([true, true]);
      const later = await tilts(page);
      Object.keys(first).forEach((k) => expect(later[k], k).toBe(first[k]));
      expect(later['bank:h0']).toBeDefined();                    // the new Mosje got its own tilt
      inRange(later);
      /* another Place card on the table (only one at a time, so the first is gone, as after Slecht Gezet): another tilt */
      await change(page, (s) => { s.place = { uid: 'pl2', id: 'gym', owner: 0 }; });
      const other = await tilts(page);
      expect(other.place).not.toBe(first.place);
      inRange(other);
      /* the same game opened again gives the same tilts: nothing random in it */
      await board(page, { place: 0, hand: 5, bench: ['alyssa-bulldozer'] });
      expect(await tilts(page)).toEqual(first);
      const src = await page.evaluate(() => fetch('js/ui/tilt.js').then((r) => r.text()));
      expect(src.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('Math.random');
    });

    test('a card that moves from de Bank to Active gets the tilt of its new spot', async ({ page }) => {
      await board(page, { place: 0, hand: 5 });
      const before = await tilts(page);
      await change(page, (s) => { const pl = s.players[0], up = pl.bench[0]; pl.bench[0] = pl.active; pl.active = up; });
      const after = await tilts(page);
      expect(after['active:b00']).toBe(await page.evaluate(() => window.UI.tilt('b00', 'active')));
      expect(after['bank:a0']).toBe(await page.evaluate(() => window.UI.tilt('a0', 'bench')));
      expect(Math.abs(after['active:b00'])).toBeLessThanOrEqual(0.4);
      expect(after['bank:b01']).toBe(before['bank:b01']);       // a card that stayed keeps its tilt
      inRange(after);
    });

    test('straight: empty slots, labels, numbers, the attacks panel, the hand\'s own fan, opened cards and pop-ups', async ({ page }) => {
      await board(page, { place: null, discard: [0, 3], hand: 5, bench: ['alyssa-bulldozer'] });
      const straight = (sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).map((el) => getComputedStyle(el).rotate), sel);
      for (const sel of ['#app .tile.empty', '#app .plab', '#app .plab b', '#app .pslot', '#app .pile', '#app .dattacks', '#app .sheet', '#app .dcard', '#app .handbtn', '#app .bar']) {
        const got = await straight(sel);
        got.forEach((v) => expect(v, sel).toBe('none'));
      }
      expect((await straight('#app .tile.empty')).length).toBeGreaterThanOrEqual(6);   // de Bank slots, both Place slots, your empty Welloe slot
      await page.locator('#app [data-pile=wel][data-p="1"]').click();
      for (const sel of ['#layer .panel', '#layer .cg-card', '#layer .cg-card .mc']) (await straight(sel)).forEach((v) => expect(v, sel).toBe('none'));
      await page.locator('#layer .cg-card').first().click();
      for (const sel of ['#layer .panel', '#layer .cardwrap', '#layer .cardwrap *']) (await straight(sel)).forEach((v) => expect(v, sel).toBe('none'));
    });
  });
}
