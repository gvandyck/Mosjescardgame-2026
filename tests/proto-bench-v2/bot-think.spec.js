// Player vs Bot: the bot thinks ahead while it waits, and plays a combo the quick bot misses (Gandalf, 1 Jan 2027).
import { test, expect } from '@playwright/test';

for (const size of [{ name: 'desktop', width: 1920, height: 1080 }, { name: 'phone', width: 390, height: 844 }]) {
  test(size.name + ': the bot boosts before its first of two attacks, and the screen keeps moving', async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/prototypes/bench-v2/index.html?local');
    await page.waitForFunction(() => window.__bench && window.MosjesBot);
    await page.evaluate(() => {
      const B = window.__bench, E = B.E, UI = window.UI;
      B.anim('off');
      B.start('think', 'bot', 0, ['sterke-jongens', 'gamekamer']);
      clearTimeout(UI.st.botTimer); UI.st.botTimer = null; UI.closeSheet(); UI.clearPopups();
      const s = UI.st.g; let n = 0;
      const inst = (id) => ({ uid: 't' + n++, id }), P = ['energy-physical', 'energy-physical', 'energy-physical'];
      const mos = (id, energy, tools) => Object.assign(E.toPlay(inst(id)), { energy: energy.map(inst), tools: tools.map(inst) });
      s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 1;
      Object.assign(s.players[1], { active: mos('jeffrey-strongman', P, []), bench: [], hand: ['rebouleh', 'te-hard-gaan'].map(inst), ko: [] });
      Object.assign(s.players[0], { active: mos('jeffrey-strongman', P.slice(1), ['dumbbells', 'bowie-stormey']), bench: [mos('coert-tech-savant', [], [])], hand: [], ko: [] });
      UI.st.actions = []; window.__gap = 0;
      let last = performance.now();
      const beat = () => { const t = performance.now(); window.__gap = Math.max(window.__gap, t - last); last = t; if (!UI.st.actions.length) setTimeout(beat, 0); };
      beat(); UI.tick();   // the bot's turn
    });
    /* The card pop-ups wait for a tap: close them at once. */
    await page.waitForFunction(() => { const UI = window.UI; if (UI.popupsBusy()) { UI.clearPopups(); UI.tick(); } return UI.st.g.players[1].ko.length === 1; }, null, { timeout: 30000, polling: 50 });
    const r = await page.evaluate(() => ({ types: window.UI.st.actions.map((a) => a.type), gap: window.__gap, errors: window.UI.st.errors }));
    expect(r.types.slice(0, 3)).toEqual(['play', 'play', 'attack']);   // both cards before the first hit
    expect(r.errors).toEqual([]);
    expect(errors).toEqual([]);
    console.log(size.name + ': longest pause ' + Math.round(r.gap) + ' ms');
    expect(r.gap).toBeLessThan(150);   // the longest time the page stood still while the bot thought
  });
}
