// Bench v2 (Gandalf, 25 Dec 2026): "when a mosje attacks - wait till the happening is finished before pulling a card for
// the other player (so the turn switch needs delaying)". The hit, the Knock Out and the pop-up come first, on the old
// turn's board; only then the turn switches and the other player draws.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs turn-switch-waits.spec.js
import { test, expect } from '@playwright/test';
import { login, openBattle } from './fx-helpers.js';

/* Play bot moves for both sides until `side`'s attack is about to end its turn (want 'hit': the attack or the last answer
   to it; 'ko': after a Knock Out, the other side moving a new Mosje up), then do that last move and leave everything it started in place.
   Returns the numbers from just before it. */
function untilSwitch(page, side, want) {
  return page.evaluate(({ side, want }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    for (let i = 0; i < 3000; i++) {
      const st = UI.st, s = st.g;
      if (s.phase === 'over') { UI.clearFx(); window.__bench.start('turn-wait-' + i, st.mode); continue; }
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      const n = E.apply(s, JSON.parse(JSON.stringify(a)));
      const last = want === 'ko' ? a.type === 'promote' : a.type !== 'promote' && a.type !== 'endTurn';
      const hit = last && s.phase === 'main' && n.phase !== 'over' && n.turn === s.turn + 1 && s.current === side;
      if (!hit) { clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.closeSheet(); }
      if (hit) {
        clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.clearFx(); UI.closeSheet(); UI.render();
        const other = 1 - side;
        const was = { turn: s.turn, hand: s.players[other].hand.length, realHand: n.players[other].hand.length };
        UI.dispatch(a);
        return was;
      }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    return null;
  }, { side, want });
}

/* What the board on the screen says. */
const shown = (page) => page.evaluate(() => {
  const app = document.getElementById('app');
  return {
    hand: app.querySelectorAll('.hand .handbtn').length,
    endOff: (app.querySelector('[data-do="endTurn"]') || { disabled: true }).disabled,
    turnMoments: [window.UI.fxNow].concat(window.UI.fxQueue).filter((m) => m && (m.kind === 'turn' || (m.kind === 'pile' && m.flights.some((f) => f.to === 'hand' || f.to === 'them')))).length,
    popup: !!document.querySelector('#popup .popup'), held: !!window.UI.st.held
  };
});
const fxDone = (page) => page.evaluate(() => { for (let i = 0; i < 50 && window.UI.fxBusy(); i++) window.UI.fxSkip(); });

async function battle(page, anim, seed = 'fx-hit-1') {
  const errors = await login(page, 'Turn Wait');
  await openBattle(page, { seed, anim, hold: true });
  await expect(page.locator('#app')).toBeVisible();
  return errors;
}

function suite() {
  for (const want of ['hit', 'ko']) {
    test('their ' + want + ': your card comes only after the attack and its pop-up', async ({ page }) => {
      const errors = await battle(page, 'normal');
      const was = await untilSwitch(page, 1, want);
      expect(was).not.toBeNull();
      expect(was.realHand).toBeGreaterThan(was.hand);   // the game itself already drew
      expect(await shown(page)).toMatchObject({ hand: was.hand, endOff: true, turnMoments: 0, held: true });
      await fxDone(page);
      await expect(page.locator('#popup .popup')).toBeVisible();
      expect(await shown(page)).toMatchObject({ hand: was.hand, endOff: true, turnMoments: 0, held: true });
      while (await page.locator('#popup .popup').count()) await page.evaluate(() => document.querySelector('#popup .popup').click());
      const after = await shown(page);
      expect(after.hand).toBe(was.realHand);
      expect(after.held).toBe(false);
      expect(after.turnMoments).toBeGreaterThanOrEqual(1);
      await fxDone(page);
      expect(errors).toEqual([]);
    });
  }

  test('your attack: THEIR TURN and their card wait, and the bot does not move before that', async ({ page }) => {
    const errors = await battle(page, 'normal');
    const was = await untilSwitch(page, 0, 'hit');
    expect(was).not.toBeNull();
    await fxDone(page);
    expect(await shown(page)).toMatchObject({ endOff: true, turnMoments: 0, held: true, popup: true });
    const moves = await page.evaluate(() => window.UI.st.actions.length);
    await page.waitForTimeout(1500);   // longer than the bot's wait before a move
    expect(await page.evaluate(() => window.UI.st.actions.length)).toBe(moves);
    expect((await shown(page)).held).toBe(true);
    await page.locator('#popup .popup').click();
    expect((await shown(page)).turnMoments).toBeGreaterThanOrEqual(1);
    await fxDone(page);
    await expect.poll(() => page.evaluate(() => window.UI.st.actions.length)).toBeGreaterThan(moves);
    expect(errors).toEqual([]);
  });

  test('Animations Off: the card still waits for the pop-up', async ({ page }) => {
    await battle(page, 'off');
    const was = await untilSwitch(page, 1, 'hit');
    expect(await shown(page)).toMatchObject({ hand: was.hand, popup: true });
    await page.locator('#popup .popup').click();
    expect(await shown(page)).toMatchObject({ hand: was.realHand, held: false });
  });
}

test.describe('Phone', () => { suite(); });
test.describe('Desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  suite();
});
