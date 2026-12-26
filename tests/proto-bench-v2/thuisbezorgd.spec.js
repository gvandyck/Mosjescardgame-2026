// Bench v2: Thuisbezorgd (TBZ) on screen (Gandalf, 26 Dec 2026): order 2 cards, they arrive at the start of your next turn. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
async function board(page) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('tbz', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, mos = (id, u, e) => { const m = E.toPlay({ uid: u, id }); m.energy = e.map((x, i) => ({ uid: u + 'e' + i, id: x })); return m; };
    s.players[0].active = mos('gandoe-destroyer', 'act', ['energy-physical', 'energy-physical']); s.players[0].bench = [mos('dj-8020', 'dj', [])];
    s.players[0].hand = [{ uid: 'tbz', id: 'thuisbezorgd' }, { uid: 'kk', id: 'mouse' }];
    s.players[0].deck = ['energy-physical', 'koksmes', 'gym', 'dumbbells', 'boxing-gloves', 'energy-physical', 'jensen', 'te-hard-gaan'].map((id, i) => ({ uid: 'd' + i, id }));
    s.players[1].active = mos('jeffrey-strongman', 'op', []); s.players[1].bench = []; s.players[1].hand = []; s.place = null;
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
}
const clear = async (page) => { for (let i = 0; i < 20 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(50); } };

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    test('pay 2, pick 2, and they are in your hand next turn', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await board(page);
      await shot(page, size + '-1-hand');
      await page.evaluate(() => window.UI.flow.playHand('tbz'));
      await shot(page, size + '-2-popup');
      await clear(page);
      await expect(page.locator('#layer')).toContainText('It arrives at the start of your next turn');
      await shot(page, size + '-3-order');
      await page.locator('#layer [data-do="pick"][data-uid="d1"]').click();
      await expect(page.locator('#layer')).toContainText('Pick a second card');
      await page.locator('#layer [data-do="pick"][data-uid="d2"]').click();
      await clear(page);
      const note = page.locator('#app .lasting', { hasText: 'TBZ on its way' });
      await expect(note).toBeVisible();
      await shot(page, size + '-4-on-its-way');
      const got = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, hand = () => UI.st.g.players[0].hand.map((c) => c.uid), before = hand();
        UI.st.g = E.apply(E.apply(UI.st.g, { type: 'endTurn' }), { type: 'endTurn' });
        UI.clearPopups(); UI.closeSheet(); UI.render();
        return { before, after: hand() };
      });
      expect(got.before).toEqual(['kk']);
      expect(got.after).toEqual(expect.arrayContaining(['kk', 'd1', 'd2']));
      expect(got.after).toHaveLength(4);
      await expect(page.locator('.hand [data-uid="d1"]')).toBeVisible();
      await expect(note).toHaveCount(0);
      await shot(page, size + '-5-arrived');
      expect(errors).toEqual([]);
    });
  });
});
