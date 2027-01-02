// Eendjes Voeren (Gandalf, 2 Jan 2027): the boost drops each turn. The Place slot, the attack button and the Mosje pop-up show what it gives now.
import { test, expect } from '@playwright/test';
const SHOTS = process.env.SHOT_DIR || '';

for (const [name, width, height] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test(name + ': the slot and the attack show the boost of this turn', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/prototypes/bench-v2/index.html?local');
    await page.evaluate(() => {
      const b = window.__bench, E = b.E, UI = window.UI;
      UI.animSetting('off');
      b.start('eendjes', 'hot');
      const s = b.st.g;
      Object.assign(s, { queue: [], phase: 'main', turn: 5, current: 0, place: { uid: 'pl', id: 'eendjes-voeren', owner: 0, since: 3 } });
      s.players[0].active = E.toPlay({ uid: 'm1', id: 'tuk-healing-spirit' }); s.players[0].bench = []; s.players[0].hand = [];
      s.players[0].active.energy = ['a', 'b'].map((x) => ({ uid: x, id: 'energy-creative' }));
      s.players[1].active = E.toPlay({ uid: 'm2', id: 'jeffrey-strongman' });
      UI.clearPopups(); UI.closeSheet(); b.st.viewer = 0; UI.render();
    });
    const label = page.locator('.pslot[data-place="0"] .plab');
    await expect(label).toContainText('Now +40');
    await expect(page.locator('#app [data-do=attack][data-i="0"]').first()).toContainText('90');   // 30 + 40 + 20 (Jeffrey is weak to Creative)
    const box = await label.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    if (SHOTS) { await page.screenshot({ path: SHOTS + '/eend-' + name + '.png' }); await page.evaluate(() => window.UI.inspectPlace ? window.UI.inspectPlace() : window.UI.readCard('eendjes-voeren')); await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/eend-card-' + name + '.png' }); }
    await page.evaluate(() => { window.UI.closeSheet(); window.UI.st.g.turn = 11; window.UI.render(); });
    await expect(label).toContainText('Now +20');
  });
}
