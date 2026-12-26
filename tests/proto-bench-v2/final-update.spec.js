// Bench v2: The Final Update on screen (Gandalf, 26 Dec 2026): attach it to a Youri on de Bank and he may take the Active spot. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
async function board(page) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('ride', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, mos = (id, u, e) => { const m = E.toPlay({ uid: u, id }); m.energy = e.map((x, i) => ({ uid: u + 'e' + i, id: x })); return m; };
    s.players[0].active = mos('chris-widestance', 'act', []); s.players[0].bench = [mos('youri-speedrunner', 'you', ['energy-digital'])];
    s.players[0].hand = [{ uid: 'ride', id: 'final-update' }];
    s.players[1].active = mos('jeffrey-strongman', 'op', []); s.players[1].bench = []; s.players[1].hand = [];
    s.place = { uid: 'pl', id: 'dog-training-class', owner: 0 };
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
}

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    [['pick', 'you'], ['none', 'act']].forEach(([what, active]) => {
      test(what === 'pick' ? 'pick Youri and he is the Active, with +30 on World Record Run' : 'pick nothing and he stays on de Bank', async ({ page }) => {
        const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
        await board(page);
        await page.evaluate(() => window.UI.dispatch({ type: 'attach', uid: 'ride', target: 'you' }));
        for (let i = 0; i < 20 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(50); }   // the The Final Update card first
        await expect(page.locator('#layer')).toContainText('Pick Youri to switch him with your Active');
        await shot(page, size + '-ride-ask');
        await page.locator('#layer [data-do="' + what + '"]').click();
        const got = await page.evaluate(() => { const E = window.__bench.E, s = window.UI.st.g; return [s.players[0].active.uid, s.players[0].active.id === 'youri-speedrunner' ? E.attackInfo(s, 0)[0].calc.total : 0, s.flow]; });
        expect(got).toEqual([active, active === 'you' ? 50 : 0, null]);
        await page.evaluate(() => { window.UI.clearPopups(); window.UI.render(); });
        await shot(page, size + '-ride-' + what);
        expect(errors).toEqual([]);
      });
    });
  });
});
