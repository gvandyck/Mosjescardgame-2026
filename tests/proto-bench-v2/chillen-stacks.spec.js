// Laat me chillen! stacks (Gandalf, 15 Dec 2026): two copies in one turn = 40 less damage, and the board says so.
// Until then the second copy did nothing (debug report of 9 Dec, seed 78190).
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

test('two Laat me chillen! in one turn: the Active shows −40, and the attack does 40 less', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/prototypes/bench-v2/index.html?local');
  const out = await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('chillen', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(s.phase === 'main' && a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[0], opp = s.players[1];
    ['a', 'b'].forEach((u) => me.hand.push({ uid: u, id: 'laat-me-chillen' }));
    opp.active = E.toPlay({ uid: 'jeff', id: 'jeffrey-strongman' });
    opp.active.energy = [1, 2, 3].map((i) => ({ uid: 'en' + i, id: 'energy-physical' }));
    const total = (g) => { const t = JSON.parse(JSON.stringify(g)); t.turn += 1; t.current = 1; return E.attackInfo(t, 1)[1].calc; };
    const before = total(UI.st.g).total;
    const ok = ['a', 'b'].map((uid) => !!UI.dispatch({ type: 'play', uid, pay: [] }));
    const calc = total(UI.st.g);
    UI.clearPopups(); UI.closeSheet(); UI.render();
    return { ok, before, after: calc.total, line: E.mathLine(calc), status: String(UI.status(UI.st.g, UI.st.g.players[0].active)) };
  });
  expect(out.ok).toEqual([true, true]);
  expect(out.before - out.after).toBe(40);
  expect(out.line).toContain('− Laat me chillen! ×2 40');
  expect(out.status).toContain('−40 next turn');
  await expect(page.locator('#app')).toContainText('−40 next turn');
  expect(errors).toEqual([]);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});
