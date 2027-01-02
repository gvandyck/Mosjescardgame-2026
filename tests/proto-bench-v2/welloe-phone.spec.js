// Bench v2 phone battle: Place on the left of each Active, deck above Welloe pile on the right (Gandalf, 24 Dec 2026).
// The Place bar in the middle is gone, so the whole Bank fits on a 390 x 844 screen. Nothing moves when a Place or a pile
// changes. Blue is you, red is them (the HP bars keep the type's colour: Gandalf's choice on 24 Dec).
import { test, expect } from '@playwright/test';
import { board, change, slots, flat } from './welloe-setup.js';

const hits = (a, b) => a.x < b.right - .5 && a.right > b.x + .5 && a.y < b.bottom - .5 && a.bottom > b.y + .5;

for (const [w, h] of [[360, 760], [390, 844], [430, 932]]) {
  test.describe(w + ' px wide', () => {
    test.use({ viewport: { width: w, height: h } });

    test('each row: Place left, Active in the middle, deck above Welloe pile right', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: 0, hand: 5 });
      await expect(page.locator('#app.desk')).toHaveCount(0);
      const s = await slots(page);
      for (const side of ['You', 'Them']) {
        const row = await page.evaluate((cls) => { const r = document.querySelector('.zone.' + cls + ' .frow'); let x = 0; for (let n = r; n; n = n.offsetParent) x += n.offsetLeft; return [x, r.offsetWidth]; }, side.toLowerCase());
        const place = s['place' + side], act = s['active' + side], deck = s['deck' + side], wel = s['wel' + side];
        expect(place.slice(2)).toEqual([96, Math.round(96 * 1.4)]);                       // the Place is as big as a de Bank slot
        expect(place[0] - row[0]).toBe(w < 375 ? 4 : 14);
        expect(act[2]).toBe(132);
        expect(Math.abs(act[0] + act[2] / 2 - (row[0] + row[1] / 2))).toBeLessThanOrEqual(0.5);   // the Active in the middle
        expect([deck[2], wel[2]]).toEqual([50, 50]);
        expect(row[0] + row[1] - (deck[0] + deck[2])).toBe(12);
        expect(wel[0]).toBe(deck[0]);
        /* the pair is as tall as the Active (185 px) and lies inside it; 9 px between the deck's label and the Welloe pile */
        expect(deck[1]).toBeGreaterThanOrEqual(act[1]);
        const labels = await page.evaluate((cls) => Array.from(document.querySelectorAll('.zone.' + cls + ' .fpiles .plab')).map((el) => { const r = el.getBoundingClientRect(); return [r.top, r.bottom]; }), side.toLowerCase());
        const welBox = await flat(page, '.zone.' + side.toLowerCase() + ' [data-pile=wel]'), actBox = await flat(page, '.zone.' + side.toLowerCase() + ' .activeRow > *');
        expect(Math.abs(welBox.y - labels[0][1] - 9)).toBeLessThanOrEqual(0.5);
        expect(labels[1][1]).toBeLessThanOrEqual(actBox.bottom + 0.5);
        expect(place[0] + place[2]).toBeLessThanOrEqual(act[0]);                        // the Place stays clear of the Active
        expect(act[0] + act[2]).toBeLessThanOrEqual(deck[0]);
      }
      /* a tap target at least 84 px wide on the piles you can open */
      const tap = await page.evaluate(() => Array.from(document.querySelectorAll('.fpiles button.pile')).map((el) => parseFloat(getComputedStyle(el, '::after').width)));
      expect(tap.length).toBe(3);   // your deck and both Welloe piles; their deck stays closed
      tap.forEach((x) => expect(x).toBeGreaterThanOrEqual(84));
      expect(errors).toEqual([]);
    });

    test('no Place bar in the middle: only the turn bar, and the page is not wider than the screen', async ({ page }) => {
      await board(page, { place: 0, hand: 5 });
      await expect(page.locator('#app .mid .place')).toHaveCount(0);
      await expect(page.locator('#app .mid .banner')).toHaveCount(1);
      expect(await page.evaluate(() => Array.from(document.querySelector('#app .mid').children).map((el) => el.className.split(' ')[0]))).toEqual(['banner', 'notes']);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(w);
      /* the small line at the top: only the hand */
      await expect(page.locator('#app .bar.top small')).toHaveText(/^Hand \d+$/);
      await expect(page.locator('#app .bar.top .foehand')).toHaveAttribute('aria-label', /^Their hand: \d+ cards?$/);   // a small fan (foe-hand.spec.js)
      expect(await page.evaluate(() => Array.from(document.querySelectorAll('#app .plab, #app .tile.empty, #app .bar small')).map((el) => el.textContent).join(' | '))).not.toMatch(/Discard|Shared/i);
    });

    test('nothing moves: no Place, your Place, their Place, empty or full piles, lasting notes', async ({ page }) => {
      await board(page, { place: null, discard: [0, 0], hand: 5 });
      const base = await slots(page);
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
      /* both notes show, pushed nothing, and cover neither the turn bar nor your Active */
      await expect(page.locator('#app .mid .notes .lasting')).toHaveCount(2);
      const n = await page.evaluate(() => {
        const r = (el) => el.getBoundingClientRect(), notes = Array.from(document.querySelectorAll('#app .mid .notes .lasting')).map(r);
        return { top: Math.min(...notes.map((x) => x.top)), bottom: Math.max(...notes.map((x) => x.bottom)), left: Math.min(...notes.map((x) => x.left)), right: Math.max(...notes.map((x) => x.right)),
          bar: r(document.querySelector('#app .mid .banner')).bottom, active: window.UI.flatRect(document.querySelector('.zone.you .activeRow > *')).top };
      });
      expect(n.top).toBeGreaterThanOrEqual(n.bar - 2.5);
      expect(n.bottom).toBeLessThanOrEqual(n.active + 0.5);
      expect(n.left).toBeGreaterThanOrEqual(0);
      expect(n.right).toBeLessThanOrEqual(w);
      /* both players under Op Slot: one line, never a third note */
      await change(page, (s) => { s.players[0].noSnelleUntil = s.turn + 1; });
      await expect(page.locator('#app .mid .notes .lasting')).toHaveCount(2);
      await expect(page.locator('#app .mid .notes')).toContainText('Op Slot: nobody can play Snelle');
    });

    test('one tap opens the Place big; the damage circle does not cover the deck', async ({ page }) => {
      await board(page, { place: 1, hand: 5 });
      await change(page, (s) => { s.players[1].active.damage = 60; s.players[0].active.damage = 110; });
      for (const side of ['you', 'them']) {
        const circle = await page.evaluate((cls) => {
          const el = document.querySelector('.zone.' + cls + ' .activeRow .dmg, .zone.' + cls + ' .activeRow .dmgc');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.left, y: r.top, right: r.right, bottom: r.bottom };
        }, side);
        expect(circle, 'a damage circle on the ' + side + ' Active').not.toBeNull();
        expect(hits(circle, await flat(page, '.zone.' + side + ' [data-pile=deck]'))).toBe(false);
      }
      await page.locator('.zone.them .fplace .dplacecard').tap();
      await expect(page.locator('#layer .panel')).toBeVisible();
      await expect(page.locator('#layer .panel')).toContainText('Arcade');
    });
  });
}

test.describe('390 x 844', () => {
  test('the whole Bank fits on the screen without scrolling', async ({ page }) => {
    await board(page, { place: 0, hand: 5, bench: ['alyssa-bulldozer', 'dj-8020', 'michelle-iron-tuk'] });
    const r = await page.evaluate(() => {
      const tiles = Array.from(document.querySelectorAll('.zone.you .bench > *')).map((el) => el.getBoundingClientRect().bottom);
      return { bottom: Math.max(...tiles), top: document.querySelector('.zone.them .bench').getBoundingClientRect().top, scroll: document.getElementById('app').scrollTop + window.scrollY };
    });
    expect(r.scroll).toBe(0);
    expect(r.top).toBeGreaterThanOrEqual(0);
    expect(r.bottom).toBeLessThanOrEqual(844);
  });

  test('blue is you and red is them: the turn bar and the glow of the Actives; the HP bars keep the type colour', async ({ page }) => {
    await board(page, { place: 0, hand: 5 });
    const c = await page.evaluate(() => {
      const css = (el, p) => getComputedStyle(el).getPropertyValue(p).trim();
      const root = document.documentElement, app = document.getElementById('app');
      const probe = document.createElement('i'); app.appendChild(probe);
      const rgb = (v) => { probe.style.color = v; return getComputedStyle(probe).color; };
      const out = {
        you: rgb(css(root, '--side-you')), them: rgb(css(root, '--side-them')),
        banner: getComputedStyle(app.querySelector('.mid .banner')).backgroundColor,
        glowYou: getComputedStyle(app.querySelector('.zone.you .activeRow .tile')).boxShadow,
        glowThem: getComputedStyle(app.querySelector('.zone.them .activeRow .tile')).boxShadow,
        hp: Array.from(app.querySelectorAll('.zone .activeRow .tile')).map((t) => { const bar = t.querySelector('.hpfill, .typebar i, .tbar i, [class*=hp] i'); return bar ? getComputedStyle(bar).backgroundColor : null; })
      };
      probe.remove();
      return out;
    });
    /* the first colour in a CSS value, as [r, g, b] from 0 to 255: rgb(...) or color(srgb ...) */
    const nums = (v) => {
      const srgb = v.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
      return srgb ? srgb.slice(1, 4).map((x) => +x * 255) : (v.match(/rgba?\(([^)]*)\)/)[1].split(/[ ,/]+/).slice(0, 3).map(Number));
    };
    const blueish = (v) => { const [r, g, b] = nums(v); return b > r + 40 && b > g; };
    const reddish = (v) => { const [r, g, b] = nums(v); return r > b + 40 && r > g + 40; };
    expect(blueish(c.you)).toBe(true);
    expect(reddish(c.them)).toBe(true);
    expect(blueish(c.banner), 'turn bar ' + c.banner).toBe(true);
    expect(blueish(c.glowYou), 'glow of your Active ' + c.glowYou).toBe(true);
    expect(reddish(c.glowThem), 'glow of their Active ' + c.glowThem).toBe(true);
    /* both Actives are Jeffrey (Physical): the same type colour on both HP bars, not blue and red */
    expect(c.hp[0]).not.toBeNull();
    expect(c.hp[0]).toBe(c.hp[1]);
  });
});
