// Bench v2: the game-over moment in an Auto battle (Gandalf, 6 Dec 2026: "Your deck lost", but the moment said VICTORY
// with "Coert wins"). Seat 0 is your deck: you lose → DEFEAT, you win → VICTORY. Bot vs Bot still celebrates the winner.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-end-auto
import { test, expect } from '@playwright/test';
import { login } from './fx-helpers.js';

test.use({ viewport: { width: 412, height: 915 } });

/* Start a real Auto battle against the first bot in the pool, play it out (skip), and say what the end moment shows. */
async function autoFight(page, seed) {
  return page.evaluate(async (seed) => {
    const UI = window.UI;
    const opp = (await window.MosjesAutoPool.list()).opponents[0];
    window.MosjesAutoPlay.fight(opp);
    UI.st.g = window.__bench.E.newGame({ seed, names: UI.st.auto.names, decks: UI.st.auto.decks, turnLimit: window.MosjesAutoRules.TURN_LIMIT, tieBreak: 'ko' });
    UI.animSetting('normal'); window.__bench.fxHold(true);
    await window.MosjesAutoPlay.skip();
    const word = document.querySelector('#fx .fx-word'), sub = document.querySelector('#fx .fx-sub');
    return { winner: UI.st.g.winner, kind: UI.fxNow && UI.fxNow.kind, word: word && word.textContent, sub: sub && sub.textContent };
  }, seed);
}

test('Auto battle: your deck loses → DEFEAT, your deck wins → VICTORY', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  const seen = {};
  for (let i = 0; i < 30 && !(seen[0] && seen[1]); i++) {
    await page.goto('/prototypes/bench-v2/index.html?local#dashboard');
    const r = await autoFight(page, 'auto-end-' + i);
    if (r.winner !== 0 && r.winner !== 1) continue;
    seen[r.winner] = r;
  }
  expect(seen[1], 'a fight your deck lost').toBeTruthy();
  expect(seen[1].kind).toBe('lose');
  expect(seen[1].word).toBe('DEFEAT');
  expect(seen[0], 'a fight your deck won').toBeTruthy();
  expect(seen[0].kind).toBe('win');
  expect(seen[0].word).toBe('VICTORY');
  expect(errors).toEqual([]);
});
