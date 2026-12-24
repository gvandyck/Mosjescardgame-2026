// Bench v2 battle: cards fly to their owner's Welloe pile and out of the deck (Gandalf, 24 Dec 2026).
// A card that is paid with, discarded or played flies to its owner's Welloe pile, and the pile's number changes when it
// lands. A drawn card comes out of the deck. Several at once leave about 60 ms apart, about 0.6 s in total at most.
// The flights never hold the game up. Animations off or reduced motion: nothing flies, the numbers just change.
// Real engine actions (UI.dispatch) where a card does the work; a made-up move only for "several cards at once".
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const welloe = (page, p) => page.evaluate((p) => ({ shown: +document.querySelector('#app [data-pile=wel][data-p="' + p + '"] .plab b').textContent, real: window.UI.st.g.players[p].discard.length }), p);
/* The cards in the air: where each starts and where it will land (centres on the screen), its turn in the queue. */
const flights = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#fx .fx-pilefly')).map((el) => {
  const px = (v) => parseFloat(v) || 0, st = el.style, cs = getComputedStyle(el);
  const cx = px(st.left) + px(st.width) / 2, cy = px(st.top) + px(st.height) / 2;
  return { from: [cx, cy], to: [cx + px(st.getPropertyValue('--dx')), cy + px(st.getPropertyValue('--dy'))], wait: px(st.getPropertyValue('--wait')), dur: parseFloat(cs.animationDuration) * 1000,
    back: !!el.querySelector('.bk'), face: !!el.querySelector('.mc'), fade: el.classList.contains('fade'), rz: st.getPropertyValue('--rz').trim() };
}));
const centre = (page, sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const close = (a, b, px = 3) => { expect(Math.abs(a[0] - b[0])).toBeLessThanOrEqual(px); expect(Math.abs(a[1] - b[1])).toBeLessThanOrEqual(px); };
/* Your Active with two Energy on it, ready to retreat (Jeffrey's Retreat costs 2). */
const twoEnergy = (s) => { s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }, { uid: 'e2', id: 'energy-physical' }]; s.players[1].hand = []; };
const retreat = (page) => page.evaluate(() => { const UI = window.UI, ok = UI.dispatch({ type: 'retreat', target: 'b00', pay: ['e1', 'e2'] }); UI.clearPopups(); return ok; });

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('Energy you pay with flies to your Welloe pile; the number changes when it lands; the game does not wait', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: null, hand: 5, anim: 'normal' });
      await change(page, twoEnergy);
      expect(await welloe(page, 0)).toEqual({ shown: 9, real: 9 });
      expect(await retreat(page)).toBe(true);
      const air = await flights(page);
      expect(air.length).toBe(2);
      expect(await welloe(page, 0)).toEqual({ shown: 9, real: 11 });            // still in the air: the pile waits
      const pile = await centre(page, '#app [data-pile=wel][data-p="0"]');
      air.forEach((f) => { close(f.to, pile); expect(f.face).toBe(true); expect(f.rz).toBe('1.5deg'); });
      expect(air.map((f) => f.wait)).toEqual([0, 60]);
      expect(await page.evaluate(() => [window.UI.fxOn, window.UI.fxLog.slice(-1)[0]])).toEqual([false, 'pile']);   // the moment is over at once: nothing waits for the flight
      await expect.poll(() => welloe(page, 0), { timeout: 3000 }).toEqual({ shown: 11, real: 11 });
      await expect(page.locator('#fx .fx-pilefly')).toHaveCount(0);
      await expect(page.locator('#app [data-pile=wel][data-p="0"]')).toHaveAttribute('aria-label', 'Your Welloe pile, 11 cards, last: Physical Energy');
      expect(errors).toEqual([]);
    });

    test('a card you draw comes out of your deck and shows in your hand when it arrives', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal' });
      await change(page, (s) => { s.current = 1; s.players[1].hand = []; });      // their turn; when it ends, yours starts with a draw
      const before = await page.evaluate(() => { const pl = window.UI.st.g.players[0]; return { deck: pl.deck.length, top: String(pl.deck[0].uid), hand: pl.hand.length }; });
      const deck = await centre(page, '#app [data-pile=deck][data-p="0"]');
      expect(await page.evaluate(() => { const UI = window.UI, ok = UI.dispatch({ type: 'endTurn' }); UI.clearPopups(); return ok; })).toBe(true);
      const now = await page.evaluate(() => { const pl = window.UI.st.g.players[0]; return { deck: pl.deck.length, hand: pl.hand.map((c) => String(c.uid)) }; });
      expect(now.deck).toBe(before.deck - 1);
      expect(now.hand).toContain(before.top);
      const air = (await flights(page)).filter((f) => !f.fade);
      expect(air.length).toBe(1);
      close(air[0].from, deck);                                                  // it leaves from the deck
      const card = page.locator('#app .hand [data-uid="' + before.top + '"]');
      await expect(card).toHaveClass(/coming/);                                  // not in the hand yet
      close(air[0].to, await centre(page, '#app .hand [data-uid="' + before.top + '"]'), 6);
      await expect(page.locator('#app [data-pile=deck][data-p="0"] .plab')).toHaveText('Deck ' + now.deck);
      await expect(card).not.toHaveClass(/coming/, { timeout: 3000 });
      await expect(page.locator('#fx .fx-pilefly')).toHaveCount(0);
    });

    test('their draw: a card back leaves their deck, never a card face', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal', mode: 'bot' });
      await change(page, (s) => { s.players[1].hand = []; });
      const deck = await centre(page, '#app [data-pile=deck][data-p="1"]');
      const got = await page.evaluate(() => {
        const UI = window.UI, top = String(UI.st.g.players[1].deck[0].uid), ok = UI.dispatch({ type: 'endTurn' });
        clearTimeout(UI.st.botTimer); UI.st.botTimer = null; UI.clearPopups();
        return { ok, top, drew: UI.st.g.players[1].hand.some((c) => String(c.uid) === top) };
      });
      expect(got).toEqual({ ok: true, top: got.top, drew: true });
      const air = await flights(page);
      expect(air.length).toBe(1);
      expect([air[0].back, air[0].face, air[0].fade]).toEqual([true, false, true]);
      close(air[0].from, deck);
    });

    test('several cards at once: about 60 ms apart, about 0.6 s in total at most', async ({ page }) => {
      await board(page, { place: null, hand: 10, anim: 'normal' });
      /* a made-up move: your whole hand goes to your Welloe pile at once */
      const n = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, real = E.apply;
        E.apply = (prev) => { const s = JSON.parse(JSON.stringify(prev)); s.players[0].discard.push(...s.players[0].hand.splice(0)); return s; };
        try { UI.dispatch({ type: 'endTurn' }); } finally { E.apply = real; }
        return UI.st.g.players[0].discard.length;
      });
      const air = await flights(page);
      expect(air.length).toBe(10);
      const waits = air.map((f) => f.wait);
      for (let i = 1; i < waits.length; i++) { expect(waits[i]).toBeGreaterThan(waits[i - 1]); expect(waits[i] - waits[i - 1]).toBeLessThanOrEqual(60); }
      expect(waits[waits.length - 1] + air[0].dur).toBeLessThanOrEqual(610);
      expect(await welloe(page, 0)).toEqual({ shown: 9, real: n });
      await expect.poll(() => welloe(page, 0), { timeout: 3000 }).toEqual({ shown: n, real: n });
    });

    test('a Knock Out: the cards on that Mosje go to its owner\'s pile after the Knock Out moment', async ({ page }) => {
      await board(page, { place: null, hand: 3, anim: 'normal' });
      await page.evaluate(() => window.__bench.fxHold(true));
      await change(page, (s) => {
        s.players[1].hand = [];
        s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }, { uid: 'e2', id: 'energy-physical' }, { uid: 'e3', id: 'energy-physical' }];
        s.players[1].active.energy = [{ uid: 'x1', id: 'energy-physical' }, { uid: 'x2', id: 'energy-digital' }];
        s.players[1].active.damage = 110;
      });
      /* attack through the real engine; whatever the attack asks on the way (a roll, a choice) the bot answers */
      const r = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
        let from = UI.fxLog.length, ok = UI.dispatch({ type: 'attack', index: 0 });
        const kos = () => UI.st.g.players[0].ko.length;   // a Knock Out counts for the player who scored it
        for (let i = 0; i < 12 && ok && !kos(); i++) {
          UI.clearPopups(); UI.closeSheet();
          from = UI.fxLog.length;
          ok = UI.dispatch(B.next(UI.st.g, E.actor(UI.st.g)));
        }
        UI.clearPopups(); UI.closeSheet();
        return { ok, kinds: UI.fxLog.slice(from), ko: kos(), pile: UI.st.g.players[1].discard.slice(-2).map((c) => c.uid).sort() };
      });
      expect(r.ok).toBe(true);
      expect(r.ko).toBe(1);
      expect(r.pile).toEqual(['x1', 'x2']);                                      // the engine put its Energy in its owner's pile
      expect(r.kinds).toContain('ko');
      expect(r.kinds.lastIndexOf('pile')).toBeGreaterThan(r.kinds.indexOf('ko'));   // they fly after the Knock Out moment
      expect(await welloe(page, 1)).toEqual({ shown: 3, real: 5 });               // the number waits for them
      await page.evaluate(() => { const UI = window.UI; for (let i = 0; i < 20 && UI.fxBusy(); i++) UI.fxSkip(); });
      await expect.poll(() => welloe(page, 1), { timeout: 3000 }).toEqual({ shown: 5, real: 5 });
    });

    test('Animations off and reduced motion: nothing flies, the numbers just change', async ({ page }) => {
      for (const way of ['off', 'reduced']) {
        if (way === 'reduced') await page.emulateMedia({ reducedMotion: 'reduce' });
        await board(page, { place: null, hand: 5, anim: way === 'off' ? 'off' : 'normal' });
        await change(page, twoEnergy);
        await page.evaluate(() => {
          window.__flew = 0;
          new MutationObserver(() => { if (document.querySelector('.fx-pilefly')) window.__flew++; }).observe(document.body, { childList: true, subtree: true });
        });
        expect(await retreat(page)).toBe(true);
        expect(await welloe(page, 0), way).toEqual({ shown: 11, real: 11 });
        await page.waitForTimeout(150);
        expect(await page.evaluate(() => [window.__flew, document.querySelectorAll('.coming').length]), way).toEqual([0, 0]);
      }
    });

    test('a played card lands in its slot\'s tilt, and a Place lands on the side of the player who played it', async ({ page }) => {
      await board(page, { place: null, hand: ['youri-speedrunner', 'gym'], anim: 'normal', bench: ['alyssa-bulldozer'] });
      await page.evaluate(() => window.__bench.fxHold(true));
      await change(page, (s) => { s.players[1].hand = [{ uid: 'q0', id: 'arcade' }]; });
      /* your Mosje onto de Bank: the flying card turns into the tile's own tilt */
      const a = await page.evaluate(() => {
        const UI = window.UI; UI.dispatch({ type: 'bench', uid: 'h0' }); UI.clearPopups();
        while (UI.fxNow && UI.fxNow.kind !== 'card') UI.fxSkip();
        const fly = document.querySelector('#fx .fx-flycard'), tile = document.querySelector('#app .tile[data-mos="h0"]');
        return { rz: fly && fly.style.getPropertyValue('--rz').trim(), tilt: tile.style.rotate, slam: tile.classList.contains('fx-slam') };
      });
      expect(a.tilt).toMatch(/^-?0\.\d+deg$/);
      expect(a.rz).toBe(a.tilt);
      expect(a.slam).toBe(true);
      /* your Place: your slot */
      const mine = await page.evaluate(() => {
        const UI = window.UI; UI.dispatch({ type: 'place', uid: 'h1' }); UI.clearPopups();
        while (UI.fxNow && UI.fxNow.kind !== 'card') UI.fxSkip();
        const el = document.querySelector('#app .dplacecard.fx-slam');
        return { owner: UI.fxNow && UI.fxNow.target.owner, slot: el && el.closest('[data-place]').dataset.place, rz: document.querySelector('#fx .fx-flycard').style.getPropertyValue('--rz').trim(), tilt: el && el.style.rotate };
      });
      expect(mine).toEqual({ owner: 0, slot: '0', rz: mine.tilt, tilt: mine.tilt });
      /* their Place: their slot, and your old Place flies to YOUR pile first */
      const theirs = await page.evaluate(() => {
        const UI = window.UI, s = UI.st.g; UI.clearFx(); s.current = 1; s.players[1].placed = false;
        const from = UI.fxLog.length; UI.dispatch({ type: 'place', uid: 'q0' }); UI.clearPopups(); UI.closeSheet();
        const kinds = UI.fxLog.slice(from);
        while (UI.fxNow && UI.fxNow.kind !== 'card') UI.fxSkip();
        const el = document.querySelector('#app .dplacecard.fx-slam');
        return { kinds, owner: UI.fxNow && UI.fxNow.target.owner, slot: el && el.closest('[data-place]').dataset.place, old: s === UI.st.g ? null : UI.st.g.players[0].discard.slice(-1)[0].uid };
      });
      expect(theirs.owner).toBe(1);
      expect(theirs.slot).toBe('1');
      expect(theirs.old).toBe('h1');
      expect(theirs.kinds.indexOf('pile')).toBeGreaterThanOrEqual(0);
      expect(theirs.kinds.indexOf('pile')).toBeLessThan(theirs.kinds.indexOf('card'));   // the old Place leaves before the new one lands
    });
  });
}

test('the flights animate only transform and opacity, and have a reduced-motion override', async ({ page }) => {
  await board(page, { place: null, hand: 3 });
  const css = await page.evaluate(() => {
    const frames = {}, reduced = [];
    const walk = (rules, media) => Array.from(rules).forEach((r) => {
      if (r.type === CSSRule.KEYFRAMES_RULE && /^fx-pile/.test(r.name)) frames[r.name] = Array.from(r.cssRules).flatMap((k) => Array.from(k.style));
      else if (r.type === CSSRule.MEDIA_RULE) walk(r.cssRules, r.conditionText);
      else if (r.type === CSSRule.STYLE_RULE && /fx-pilefly/.test(r.selectorText) && /reduced-motion/.test(media || '')) reduced.push(r.style.animationName);
    });
    Array.from(document.styleSheets).forEach((sh) => { try { walk(sh.cssRules, ''); } catch (e) { /* another origin */ } });
    return { frames, reduced };
  });
  expect(Object.keys(css.frames).sort()).toEqual(['fx-pilefade', 'fx-pilefly']);
  Object.values(css.frames).forEach((props) => props.forEach((p) => expect(['transform', 'opacity']).toContain(p)));
  expect(css.reduced).toContain('none');
});
