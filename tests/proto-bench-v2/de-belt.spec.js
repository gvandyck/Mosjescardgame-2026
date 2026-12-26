// Bench v2: De Belt on screen (Gandalf, 26 Dec 2026): a tool that halves attack damage, free on a Gandoe. Desktop and phone. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
async function board(page) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('belt', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g;
    const mos = (id, u, n) => { const m = E.toPlay({ uid: u, id }); m.energy = Array.from({ length: n }, (_, i) => ({ uid: u + 'e' + i, id: 'energy-physical' })); return m; };
    s.players[0].active = mos('gandoe-destroyer', 'me', 0); s.players[0].bench = [mos('jeffrey-strongman', 'meb', 0), mos('alyssa-bulldozer', 'mec', 1)];
    s.players[0].hand = [{ uid: 'belt', id: 'de-belt' }];
    s.players[1].active = mos('gandoe-destroyer', 'op', 3); s.players[1].bench = []; s.players[1].hand = [];
    s.place = null;
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
}

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    test('a Gandoe wears De Belt for free, and Lichten Uit does 50 to him instead of 90', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await board(page);
      await page.evaluate(() => window.UI.flow.playHand('belt'));
      await shot(page, size + '-belt-pick');
      await page.evaluate(() => window.UI.closeSheet());
      await page.evaluate(() => window.UI.flow.playHand('belt', { target: 'me' }));   // dropped on him: no payment pop-up
      const me = await page.evaluate(() => { const p = window.UI.st.g.players[0]; return { tools: p.active.tools.map((t) => t.id), energy: p.bench[1].energy.length }; });
      expect(me).toEqual({ tools: ['de-belt'], energy: 1 });
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
      await shot(page, size + '-belt-board');
      await page.locator('#app [data-mos="me"]').first().click();
      await expect(page.locator('#layer')).toContainText('Takes half damage from attacks');
      await shot(page, size + '-belt-card');
      const hit = await page.evaluate(() => { const E = window.__bench.E, s = window.UI.st.g, c = E.calcAttack(s, s.players[1].active, s.players[0].active, 1); return { total: c.total, line: E.mathLine(c) }; });
      expect(hit).toEqual({ total: 50, line: 'Lichten Uit 90 − De Belt 40 = 50' });
      expect(errors).toEqual([]);
    });
  });
});
