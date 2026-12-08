// Back while the last moments of a battle are still playing must not throw the finished game away: the result is saved
// (security fixes, 8 Dec 2026). Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs back-after-last-hit
import { test, expect } from '@playwright/test';
import { login, URL } from './fx-helpers.js';

/* A real Vs bot game, played by the bot up to the move that ends it; that move goes through UI.dispatch, as a tap would. */
async function winningMove(page) {
  await page.goto(URL + '#game/bot');
  await page.waitForFunction(() => window.UI.st.g && window.location.hash === '#game');
  await page.evaluate(() => {
    window.__bench.anim('normal'); window.__bench.fxHold(true);
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    let s = UI.st.g;
    for (let i = 0; i < 20000; i++) {
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' }, next = E.apply(s, a);
      if (next.phase === 'over') { UI.st.g = s; UI.render(); UI.dispatch(a); return; }
      s = next;
    }
    throw new Error('no end');
  });
}

test('Back during the last moments of a battle still counts the game', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  const games = () => page.evaluate(() => window.MosjesSave.me().stats.games);
  const before = await games();
  await winningMove(page);
  expect(await page.evaluate(() => [window.UI.st.g.phase, !!window.UI.st.recorded])).toEqual(['over', false]);   // not saved yet
  await page.goBack();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  expect(await games()).toBe(before + 1);
  expect(errors).toEqual([]);
});
