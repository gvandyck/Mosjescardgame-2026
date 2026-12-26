// Bench v2 (Gandalf, 26 Dec 2026): "add a 'pull from deck to hand at start of turn' effect so its more obvious your turn
// started" and "not too fast, but not too slow - add this as option to the Player Settings menu".
// Your card leaves your deck after YOUR TURN, flies in an arc, lands in its place, and the rest of your hand hops in a wave.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const theirTurn = (s) => { s.current = 1; s.players[1].hand = []; };
/* End their turn; frozen on YOUR TURN. Returns the uid of the card you drew. */
const endTheirTurn = (page) => page.evaluate(() => {
  const UI = window.UI, top = String(UI.st.g.players[0].deck[0].uid);
  UI.fxHold(true); UI.dispatch({ type: 'endTurn' }); UI.clearPopups();
  return top;
});
const next = (page) => page.evaluate(() => { window.UI.fxHold(false); window.UI.fxSkip(); });
/* Stop the flight at a part (0..1) of its time and measure the card on the screen. */
const at = (page, part) => page.evaluate((part) => {
  const el = document.querySelector('#fx .fx-draw');
  el.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect.getTiming(); a.pause(); a.currentTime = t.delay + t.duration * part; });
  const r = el.getBoundingClientRect(), t = el.getAnimations()[0].effect.getTiming();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, time: t.duration, top: r.top, bottom: r.bottom };
}, part);
const box = (page, sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }, sel);
const near = (a, b, px) => { expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(px); expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(px); };

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('your card comes after YOUR TURN: from your deck, in an arc, into its place', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: null, hand: 5, anim: 'normal' });
      await change(page, theirTurn);
      const uid = await endTheirTurn(page), sel = '#app .hand [data-uid="' + uid + '"]';
      expect(await page.evaluate(() => [window.UI.fxNow.kind, window.UI.fxQueue.map((m) => m.kind)])).toEqual(['turn', ['draw']]);
      await expect(page.locator(sel)).toHaveClass(/coming/);
      await next(page);
      await expect(page.locator('#fx .fx-draw')).toHaveCount(1);
      await expect(page.locator('#fx .fx-pilefly')).toHaveCount(0);          // not the small flight as well
      expect(await page.evaluate(() => window.UI.fxBusy())).toBe(false);     // nothing waits for it
      const slot = await box(page, sel), start = await at(page, 0), mid = await at(page, .32), end = await at(page, 1);
      near(start, await box(page, '#app [data-pile=deck][data-p="0"] .pstk'), 4);
      expect(mid.y).toBeLessThan(start.y);                                   // up first, then down into the hand
      expect(mid.top).toBeGreaterThanOrEqual(0);
      near(end, slot, 6);
      expect(slot.x).toBeLessThan(use.viewport.width);                       // a long hand on the phone: it lands in sight
      expect(await page.evaluate(() => window.scrollY)).toBe(0);              // the page itself stays where you had it
      await expect(page.locator(sel)).not.toHaveClass(/coming/, { timeout: 4000 });
      await expect(page.locator('#fx .fx-draw')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('the other cards in your hand hop in a wave, nearest first, and nothing else moves', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal' });
      await change(page, theirTurn);
      const uid = await endTheirTurn(page);
      const lay = () => page.evaluate(() => ['.hand', '.hand .handbtn', '[data-do=endTurn]', '[data-pile=deck][data-p="0"]'].map((s) => { const r = document.querySelector('#app ' + s).getBoundingClientRect(); return Math.round(r.bottom); }));
      const before = await lay();
      await next(page);
      const r = await page.evaluate((uid) => {
        const all = Array.from(document.querySelectorAll('#app .hand .handbtn')), hops = all.filter((c) => c.classList.contains('fx-hop'));
        const anim = (c) => c.getAnimations({ subtree: true }).find((a) => a.animationName === 'fx-hop');
        hops.forEach((c) => { const a = anim(c); a.pause(); a.currentTime = 0; });
        const y0 = hops.map((c) => c.querySelector('.mc').getBoundingClientRect().top), waits = hops.map((c) => anim(c).effect.getTiming().delay);
        hops.forEach((c) => { const a = anim(c), t = a.effect.getTiming(); a.currentTime = t.delay + t.duration * .4; });
        const up = hops.map((c, i) => y0[i] - c.querySelector('.mc').getBoundingClientRect().top), top = document.querySelector('#app .hand').getBoundingClientRect().top;
        const cut = !document.getElementById('app').classList.contains('desk') && hops.some((c) => c.querySelector('.mc').getBoundingClientRect().top < top);
        hops.forEach((c) => { anim(c).currentTime = 0; });
        return { n: hops.length, own: hops.some((c) => c.dataset.uid === uid), waits, up, cut };
      }, uid);
      expect([r.n, r.own, r.cut]).toEqual([3, false, false]);
      expect(r.waits[2]).toBeLessThan(r.waits[1]);                            // the new card is on the right
      expect(r.waits[1]).toBeLessThan(r.waits[0]);
      r.up.forEach((v) => expect(v).toBeGreaterThan(20));
      expect(await lay()).toEqual(before);
      await expect(page.locator('#app .hand .fx-hop')).toHaveCount(0, { timeout: 4000 });
      expect(await lay()).toEqual(before);
    });

    test('Card draw speed: Slow, Normal and Fast', async ({ page }) => {
      const time = {};
      for (const v of ['slow', 'normal', 'fast']) {
        await board(page, { place: null, hand: 3, anim: 'normal' });
        await page.evaluate((v) => window.UI.drawSpeed(v), v);
        await change(page, theirTurn);
        await endTheirTurn(page);
        await next(page);
        time[v] = (await at(page, 0)).time;
      }
      expect(time).toEqual({ slow: 1875, normal: 1250, fast: 750 });
    });

    test('a move while it flies lands it at once', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal' });
      await change(page, theirTurn);
      const uid = await endTheirTurn(page);
      await next(page);
      await page.evaluate(() => { window.UI.dispatch({ type: 'attach', uid: 'h0', target: 'a0' }); window.UI.clearPopups(); });
      await expect(page.locator('#fx .fx-draw')).toHaveCount(0);
      await expect(page.locator('#app .hand [data-uid="' + uid + '"]')).not.toHaveClass(/coming/);
    });

    test('their turn, Bot vs Bot and Animations off: no big draw', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal', mode: 'bot' });
      await page.evaluate(() => { window.UI.fxHold(true); window.UI.dispatch({ type: 'endTurn' }); });
      expect(await page.evaluate(() => window.UI.fxLog.includes('draw'))).toBe(false);
      await board(page, { place: null, hand: 3, anim: 'normal' });
      await change(page, theirTurn);
      await page.evaluate(() => { window.UI.st.mode = 'watch'; });
      await endTheirTurn(page);
      expect(await page.evaluate(() => window.UI.fxLog.includes('draw'))).toBe(false);
      await board(page, { place: null, hand: 3, anim: 'off' });
      await change(page, theirTurn);
      const uid = await endTheirTurn(page);
      await expect(page.locator('#app .hand [data-uid="' + uid + '"]')).not.toHaveClass(/coming/);
      await expect(page.locator('#fx .fx-draw')).toHaveCount(0);
    });
  });
}
