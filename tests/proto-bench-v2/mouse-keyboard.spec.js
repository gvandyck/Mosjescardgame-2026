// Bench v2: Mouse → Keyboard → a Digital Mosje in the real game screen, desktop and phone (Gandalf, 29 Dec 2026).
// Run: BENCH_PORT=5695 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs mouse-keyboard   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';

const SHOT = process.env.SHOT_DIR;

/* A vs-bot game at our turn: Mouse in hand; on the deck a Gym to draw, a Keyboard and a Cless. */
async function setUp(page) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('mouse-keyboard', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, p0 = s.players[0], opp = s.players[1];
    p0.hand = [{ uid: 'mouse', id: 'mouse' }];
    p0.deck = ['gym', 'energy-digital', 'keyboard', 'cless-grinder', 'energy-digital'].map((id, i) => ({ uid: 'd' + i, id }));
    p0.active = E.toPlay({ uid: 'jef', id: 'jeffrey-maple' }); p0.bench = [];
    opp.active = E.toPlay({ uid: 'oa', id: 'jeffrey-strongman' }); opp.bench = []; opp.hand = [];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
  await skipPopups(page);
}
async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}
const hand = (page) => page.evaluate(() => window.__bench.st.g.players[0].hand.map((c) => c.id));

[['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]].forEach(([name, viewport, touch]) => {
  test.describe(name, () => {
    test.use({ viewport, isMobile: touch, hasTouch: touch });
    const shot = async (page, what) => { if (SHOT) await page.screenshot({ path: SHOT + '/' + name + '-' + what + '.png' }); };
    async function playCard(page, uid, text, ask) {
      const card = page.locator('#app .handbtn[data-uid="' + uid + '"]'), go = page.locator('#layer [data-do=play]');
      await card.click();
      if (!(await go.count())) await card.click();   // a phone lifts the card first
      await expect(page.locator('#layer')).toContainText(text);
      await shot(page, uid + '-card');
      await go.click();
      await skipPopups(page);
      await expect(page.locator('#layer')).toContainText(ask);
      await shot(page, uid + '-pick');
    }
    test('Mouse draws 1 and fetches a Keyboard; Keyboard fetches a Digital Mosje', async ({ page }) => {
      await setUp(page);
      await playCard(page, 'mouse', 'Draw 1. Search your deck for a Keyboard', 'Pick a Keyboard from your deck');
      await expect(page.locator('#layer .pickbtn[data-do=pick]')).toHaveCount(1);
      await page.locator('#layer .pickbtn[data-do=pick]').click();
      await skipPopups(page);
      expect(await hand(page)).toEqual(['gym', 'keyboard']);
      await playCard(page, 'd2', 'Search your deck for a Digital Mosje', 'Pick a Digital Mosje from your deck');
      await expect(page.locator('#layer .pickbtn[data-do=pick]')).toHaveCount(1);
      await page.locator('#layer .pickbtn[data-do=pick]').click();
      await skipPopups(page);
      expect(await hand(page)).toEqual(['gym', 'cless-grinder']);
    });
  });
});
