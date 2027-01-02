// Bench v2 desktop battle: deck, Welloe pile and Place on the owner's side (Gandalf, 24 Dec 2026).
// The board is fixed slots on the 1920 x 1080 stage: de Bank from the left, Place, deck above Welloe pile, Active, attacks
// panel. This checks the table of measurements, that nothing overlaps or lies under the hand, and that NOTHING MOVES:
// with no Place, your Place or their Place, and with empty or full piles, every slot stays on the same pixel.
import { test, expect } from '@playwright/test';
import { DESK, board, change, slots } from './welloe-setup.js';

/* px on the stage: [left, top, width, height] */
const TABLE = {
  bankYou0: [270, 572, 140, 196], bankYou1: [424, 572, 140, 196], bankYou2: [578, 572, 140, 196],
  bankThem0: [270, 157, 140, 196], bankThem1: [424, 157, 140, 196], bankThem2: [578, 157, 140, 196],
  placeYou: [740, 572, 140, 196], placeThem: [740, 157, 140, 196],
  deckYou: [904, 515, 80, 112], welYou: [904, 662, 80, 112],
  deckThem: [904, 114, 80, 112], welThem: [904, 261, 80, 112],
  activeYou: [1004, 533, 196, 274], activeThem: [1004, 118, 196, 274]
};
const near = (got, want) => got.forEach((v, i) => expect(Math.abs(v - want[i])).toBeLessThanOrEqual(0.5));

/* Is anything of the hand drawn over this element? Looks at points along its bottom edge, where the hand comes closest. */
const underHand = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).some((el) => {
  const r = el.getBoundingClientRect();
  for (let i = 0; i <= 10; i++) {
    const top = document.elementFromPoint(r.left + 1 + (r.width - 2) * i / 10, r.bottom - 1);
    if (top && top.closest('.dhand')) return true;
  }
  return false;
}), sel);

for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });

    test('every slot lies on the spot of the table', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: 0, hand: 5 });
      const got = await slots(page);
      Object.keys(TABLE).forEach((name) => near(got[name], TABLE[name]));
      /* de Bank fills from the left: the Mosjes first, the empty slot next to the Place */
      expect(await page.evaluate(() => Array.from(document.querySelectorAll('.dbench.you > *')).map((el) => el.classList.contains('empty')))).toEqual([false, false, true]);
      /* "Welloe 9" ends at y 797 on the stage: the label is exactly one 16 px line */
      const lab = await page.evaluate(() => { const l = document.querySelector('.dpiles.you [data-pile=wel] .plab'); return [l.offsetTop, l.offsetHeight]; });
      expect(got.welYou[1] + lab[0] + lab[1]).toBe(797);
      /* the VS text is centred on the Actives (x 1102 on the stage) */
      const vs = await page.evaluate(() => {
        const t = document.querySelector('.dvs span').getBoundingClientRect(), a = document.querySelector('.dact.you').getBoundingClientRect();
        return [t.left + t.width / 2, a.left + a.width / 2];
      });
      expect(Math.abs(vs[0] - vs[1])).toBeLessThan(2);
      near(got.vs.slice(0, 1), [1004]);
      expect(errors).toEqual([]);
    });

    test('the attacks panel: 1232 to 1652, centred on your Active, never lower than y 800', async ({ page }) => {
      await board(page, { place: 0, hand: 10 });
      for (const [id, buttons] of [['alyssa-bulldozer', 2], ['michelle-iron-tuk', 3], ['jeffrey-strongman', 3], ['cless-teacher', 4]]) {
        await change(page, (s, UI, id) => { s.players[0].active = window.__bench.E.toPlay({ uid: 'a0', id }); }, id);
        await expect(page.locator('#app .dattacks button')).toHaveCount(buttons);
        const p = await page.evaluate(() => {
          const at = (el) => { let x = 0, y = 0; for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
          const el = document.querySelector('.dattacks'), a = at(el), z = at(document.querySelector('.dboard'));
          return { left: a[0] - z[0], top: a[1] - z[1], width: el.offsetWidth, height: el.offsetHeight };
        });
        expect(p.left).toBe(1232);
        expect(p.width).toBe(420);
        expect(p.top + p.height).toBeLessThanOrEqual(800);
        if (p.height <= 260) expect(Math.abs(p.top + p.height / 2 - 670)).toBeLessThanOrEqual(0.5);   // the middle of your Active
        else expect(p.top + p.height).toBe(800);                                                        // a tall panel grows upward
        if (buttons === 2) expect([p.top, p.top + p.height]).toEqual([574, 766]);
        /* it covers neither the hand nor End turn */
        expect(await underHand(page, '#app .dattacks')).toBe(false);
        const hit = await page.evaluate(() => {
          const a = document.querySelector('.dattacks').getBoundingClientRect(), b = document.querySelector('[data-do=endTurn]').getBoundingClientRect();
          return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        });
        expect(hit).toBe(false);
      }
    });

    test('nothing overlaps, and the labels stay clear of the hand with 1, 5, 7 and 10 cards', async ({ page }) => {
      await board(page, { place: 0, hand: 1 });
      for (const n of [1, 5, 7, 10]) {
        await change(page, (s, UI, n) => { s.players[0].hand = []; for (let i = 0; i < n; i++) s.players[0].hand.push({ uid: 'h' + i, id: i % 2 ? 'energy-physical' : 'dj-8020' }); }, n);
        await expect(page.locator('#app .dcard')).toHaveCount(n);
        for (const sel of ['.dboard .plab', '.dboard .pile', '.dboard .pslot', '.dact.you > *', '.dbench.you > *'])
          expect(await underHand(page, sel), sel + ' under a hand of ' + n).toBe(false);
      }
      /* no two things of the board lie over each other (measured without the tilt) */
      const clash = await page.evaluate(() => {
        const UI = window.UI, list = [];
        const add = (sel) => document.querySelectorAll(sel).forEach((el) => { const r = UI.flatRect(el); list.push([sel, r.left, r.top, r.left + r.width, r.top + r.height]); });
        ['.dbench > *', '.dboard .pslot', '.dboard .pile', '.dboard .plab', '.dact > *', '.dattacks', '.dvs span', '[data-do=endTurn]', '.dbl .dturn', '.dtop .who'].forEach(add);
        const out = [];
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          if (a[1] < b[3] - .5 && a[3] > b[1] + .5 && a[2] < b[4] - .5 && a[4] > b[2] + .5) out.push(a[0] + ' x ' + b[0]);
        }
        return out;
      });
      expect(clash).toEqual([]);
      const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
      expect(size).toEqual([w, h]);
    });

    test('nothing moves: no Place, your Place, their Place, empty or full piles', async ({ page }) => {
      await board(page, { place: null, discard: [0, 0], hand: 5 });
      await expect(page.locator('#app .dplacecard')).toHaveCount(0);
      const base = await slots(page);
      Object.keys(TABLE).forEach((name) => near(base[name], TABLE[name]));
      const cases = [
        ['your Place', (s) => { s.place = { uid: 'pl', id: 'arcade', owner: 0 }; }],
        ['their Place', (s) => { s.place = { uid: 'pl', id: 'arcade', owner: 1 }; }],
        ['full Welloe piles', (s) => { s.players.forEach((pl) => { pl.discard = pl.deck.splice(0, 12); }); }],
        ['no Place again', (s) => { s.place = null; s.places = [null, null]; }],
        ['empty decks', (s) => { s.players.forEach((pl) => { pl.discard = pl.discard.concat(pl.deck.splice(0)); }); }],
        ['lasting notes', (s) => { s.players[1].noSnelleUntil = s.turn + 1; s.lasting = [{ id: 'shhh-popo' }]; }]
      ];
      for (const [name, fn] of cases) {
        await change(page, fn);
        expect(await slots(page), name).toEqual(base);
      }
      await expect(page.locator('#app .dnotes .lasting')).toHaveCount(2);   // the notes show, and pushed nothing
      await expect(page.locator('#app .dnotes .lasting').first()).toBeVisible();
    });

    test('the small lines say only Hand; the piles carry the numbers', async ({ page }) => {
      await board(page, { place: 0, hand: 5 });
      /* the words of the board itself: the labels and what a screen reader hears (not the texts printed on the cards) */
      const text = await page.evaluate(() => ({ top: document.querySelector('.dtop').innerText, corner: document.querySelector('.dbl').innerText,
        board: Array.from(document.querySelectorAll('.dboard .plab, .dboard .tile.empty')).map((el) => el.textContent).concat(Array.from(document.querySelectorAll('.dboard [aria-label]')).map((el) => el.getAttribute('aria-label'))).join(' | ') }));
      await expect(page.locator('.dtop .foehand')).toHaveAttribute('aria-label', /^Their hand: \d+ cards?$/);   // theirs is a small fan (foe-hand.spec.js)
      expect(text.corner).toMatch(/Hand 5/);
      for (const t of [text.top, text.corner]) expect(t).not.toMatch(/Deck|Discard/i);
      expect(text.board).not.toMatch(/Discard|Shared/i);
      expect(text.board).toContain('Place');
      const n = await page.evaluate(() => window.UI.st.g.players.map((pl) => [pl.deck.length, pl.discard.length]));
      await expect(page.locator('.dpiles.you [data-pile=deck] .plab')).toHaveText('Deck ' + n[0][0]);
      await expect(page.locator('.dpiles.you [data-pile=wel] .plab')).toHaveText('Welloe ' + n[0][1]);
      await expect(page.locator('.dpiles.them [data-pile=deck] .plab')).toHaveText('Deck ' + n[1][0]);
      await expect(page.locator('.dpiles.them [data-pile=wel] .plab')).toHaveText('Welloe ' + n[1][1]);
    });
  });
}
