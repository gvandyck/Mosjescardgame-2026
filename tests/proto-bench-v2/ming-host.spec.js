// Bench v2: Ming the host and Dog Training Class on screen (Gandalf, 26 Dec 2026). Desktop and phone. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
async function board(page, active, bench, place) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(({ active, bench, place }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('ming', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g;
    const mos = (x, u) => { const m = E.toPlay({ uid: u, id: x.id }); m.energy = ['c1', 'c2', 'c3'].map((k) => ({ uid: u + k, id: 'energy-creative' })); m.tools = (x.tools || []).map((id, i) => ({ uid: u + 't' + i, id })); m.damage = x.damage || 0; return m; };
    s.players[0].active = mos(active, 'me'); s.players[0].bench = bench.map((b, i) => mos(b, 'meb' + i)); s.players[0].hand = [];
    s.players[1].active = mos({ id: 'gandoe-destroyer' }, 'op'); s.players[1].bench = []; s.players[1].hand = [];
    s.place = place ? { uid: 'pl', id: place, owner: 0 } : null;
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, { active, bench, place });
}

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    test('Dog Training Class: the board shows the Place and Ming hits for 60 more', async ({ page }) => {
      await board(page, { id: 'ming-natural', tools: ['mings-daggoe'] }, [{ id: 'ronald-dr-phill-osoof' }], 'dog-training-class');
      const total = await page.evaluate(() => { const s = window.UI.st.g; return window.__bench.E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total; });
      expect(total).toBe(100);   // Natuurtalent 20 + 60, + 20 Weakness
      await shot(page, size + '-dog-board');
      await page.locator('#app [data-mos="me"]').first().click();
      await expect(page.locator('#layer')).toContainText('Takes 60 less damage from attacks');
      await shot(page, size + '-ming-card');
    });
    test('Ming with his Daggoe on de Bank: Ronald heals 20 when you end your turn', async ({ page }) => {
      await board(page, { id: 'ronald-dr-phill-osoof', damage: 50 }, [{ id: 'ming-natural', tools: ['mings-daggoe'] }], null);
      await page.evaluate(() => window.UI.inspectMos('meb0'));
      await expect(page.locator('#layer')).toContainText('Your Active Ronald heals 20 at the end of your turn');
      await shot(page, size + '-ming-bank');
      await page.evaluate(() => window.UI.closeSheet());
      const dmg = await page.evaluate(() => { window.UI.dispatch({ type: 'endTurn' }); return window.UI.st.g.players[0].active.damage; });
      expect(dmg).toBe(30);
      await page.evaluate(() => { const UI = window.UI; UI.clearPopups(); UI.closeSheet(); UI.render(); });
      await shot(page, size + '-ronald-heals');
    });
  });
});
