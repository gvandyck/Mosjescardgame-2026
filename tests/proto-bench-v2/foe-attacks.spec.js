// Bench v2 battle, desktop: the opponent's attacks in the same panel as yours, but small, next to their Active
// (Gandalf, 2 Jan 2027: "i wanna see a opp's mosjes attacks in the same card like mine, but minimized").
import { test, expect } from '@playwright/test';
import { DESK, board, change, slots } from './welloe-setup.js';

const SHOTS = process.env.SHOTS;
const foe = '#app .dfoe';
/* Their Active, with this Energy on it. */
const their = (page, id, energy, extra) => change(page, (s, UI, [id, energy, extra]) => {
  const m = window.__bench.E.toPlay({ uid: 'a1', id });
  m.energy = energy.map((e, i) => ({ uid: 'fe' + i, id: e }));
  s.players[1].active = Object.assign(m, extra || {});
}, [id, energy, extra]);

for (const [w, h] of [[1920, 1080], [1280, 720]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });

    test('name, cost and damage of every attack; smaller than yours, level with their Active, nothing to click', async ({ page }) => {
      await board(page, { place: 1, hand: 5 });
      const base = await slots(page);
      for (const id of ['michelle-iron-tuk', 'jeffrey-strongman', 'cless-teacher', 'ronald-dr-phill-osoof']) {
        await their(page, id, []);
        const want = await page.evaluate(() => { const E = window.__bench.E; return E.def(window.UI.st.g.players[1].active).attacks.map((a) => a.name); });
        await expect(page.locator(foe + ' .dfoe-a b')).toHaveText(want);
        await expect(page.locator(foe + ' .pips')).toHaveCount(want.length);
        await expect(page.locator(foe + ' button')).toHaveCount(0);
        const now = await slots(page);
        for (const k of Object.keys(base)) if (k !== 'activeThem') expect(now[k], k).toEqual(base[k]);   // nothing moves
        const r = await page.evaluate(() => {
          const b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
          return { foe: b('#app .dfoe'), mine: b('#app .dattacks'), act: b('#app .dact.them'), top: b('#app .dtop'), cut: Array.from(document.querySelectorAll('#app .dfoe *')).some((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') };
        });
        expect(r.foe.w).toBeLessThan(r.mine.w * .8);
        expect(r.foe.l).toBeGreaterThan(r.act.r);
        expect(Math.abs((r.foe.t + r.foe.b) / 2 - (r.act.t + r.act.b) / 2)).toBeLessThan(2);
        expect(r.foe.t).toBeGreaterThanOrEqual(r.top.b);
        expect(r.foe.b).toBeLessThan(r.mine.t);
        expect(r.cut).toBe(false);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/foe-' + w + '-' + id + '.png' });
      }
    });

    test('ready attacks are bright with their damage; the others say what Energy is missing', async ({ page }) => {
      await board(page, { hand: 5 });
      await their(page, 'jeffrey-strongman', ['energy-physical']);
      const off = page.locator(foe + ' .dfoe-a.off');
      const n = await page.evaluate(() => { const E = window.__bench.E, m = window.UI.st.g.players[1].active; return E.def(m).attacks.filter((a) => !E.canPayAttack(m.energy, a.cost)).length; });
      expect(n).toBeGreaterThan(0);
      await expect(off).toHaveCount(n);
      await expect(off.first().locator('small')).toHaveText(/Needs \d/);
      await expect(page.locator(foe)).not.toContainText('Not your turn');
      await their(page, 'jeffrey-strongman', Array(5).fill('energy-physical'));
      await expect(off).toHaveCount(0);
      /* the damage is what the engine deals to your Active on their turn, and a Knock Out is marked */
      const dmg = await page.evaluate(() => { const E = window.__bench.E, s = window.UI.st.g; return E.calcAttack(s, s.players[1].active, s.players[0].active, 0).total; });
      await expect(page.locator(foe + ' .dfoe-d').first()).toContainText(String(dmg));
      await change(page, (s) => { s.players[0].active.damage = window.__bench.E.hpLeft(s.players[0].active) - 10; });
      await expect(page.locator(foe + ' em').first()).toHaveText('KO');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/foe-ready-' + w + '.png' });
    });

    test('it shows their NEXT turn: a block that hits then counts, boosts of their last turn do not', async ({ page }) => {
      await board(page, {});
      const full = Array(5).fill('energy-physical');
      await their(page, 'jeffrey-strongman', full);
      const plain = await page.locator(foe + ' .dfoe-d').allTextContents();
      await their(page, 'jeffrey-strongman', full, { boosts: [['Old', 50]], movedUp: true });
      expect(await page.locator(foe + ' .dfoe-d').allTextContents()).toEqual(plain);
      await their(page, 'jeffrey-strongman', full, { oleOn: 4, oleFrom: '¡Olé!' });   // the board stands at turn 3, yours
      await expect(page.locator(foe + ' .dfoe-a').first()).toHaveClass(/off/);
      await expect(page.locator(foe)).toContainText('¡Olé!');
      /* looking ahead changes nothing in the real game */
      expect(await page.evaluate(() => { const s = window.UI.st.g; return [s.turn, s.current, s.phase]; })).toEqual([3, 0, 'main']);
    });

    test('not in setup, not while watching, not without an Active', async ({ page }) => {
      await board(page, {});
      await expect(page.locator(foe)).toHaveCount(1);
      await change(page, (s) => { s.phase = 'setup'; });
      await expect(page.locator(foe)).toHaveCount(0);
      await change(page, (s) => { s.phase = 'main'; s.players[1].active = null; });
      await expect(page.locator(foe)).toHaveCount(0);
      await change(page, (s, UI) => { s.players[1].active = window.__bench.E.toPlay({ uid: 'a1', id: 'cless-teacher' }); UI.st.mode = 'watch'; });
      await expect(page.locator(foe)).toHaveCount(0);
    });
  });
}
