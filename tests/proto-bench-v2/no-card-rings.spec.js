// Bench v2: no hard outline around a card on the table, in the VS splash or in a pop-up (Gandalf, 22 Dec 2026).
// A side shows as a soft light: every box-shadow layer has blur. Tiles have the same corner as a real card.
import { test, expect } from '@playwright/test';
import { openBattle, driveUntilFx } from './fx-helpers.js';

const rings = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((el) => {
  const cs = getComputedStyle(el), px = (cs.boxShadow.replace(/\([^)]*\)/g, '').match(/-?[\d.]+px -?[\d.]+px [\d.]+px -?[\d.]+px/g) || []);
  return parseFloat(cs.borderTopWidth) > 0 || px.some((l) => { const n = l.split(' ').map(parseFloat); return n[2] === 0 && n[3] > 0; });
}).map((el) => el.className), sel);

for (const [name, use] of [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }], ['phone', {}]]) {
  test.describe(name, () => {
    test.use(use);
    test('no rings: VS splash, board, legal targets and the card pop-up', async ({ page }) => {
      await openBattle(page, { seed: 'fx-vs-1' });
      expect(await driveUntilFx(page, 'vs')).toBe(true);
      await expect(page.locator('#fx .fx-vs .tile')).toHaveCount(2);
      expect(await rings(page, '#fx .fx-vs .tile, #fx .fx-vs .av')).toEqual([]);
      await page.evaluate(() => {
        const UI = window.UI; clearTimeout(UI.st.botTimer); UI.st.paused = true;
        while (UI.fxNow) UI.fxSkip();
        UI.clearPopups(); UI.closeSheet(); UI.render();
      });
      const tiles = '#app .tile:not(.empty)';
      expect(await page.locator(tiles).count()).toBeGreaterThanOrEqual(2);
      expect(await rings(page, tiles)).toEqual([]);
      await expect(page.locator(tiles).first()).toBeVisible();
      await expect.poll(() => page.evaluate((t) => { const el = document.querySelector(t); return Math.abs(parseFloat(getComputedStyle(el).borderTopLeftRadius) / el.offsetWidth - 1.5 / 27.5); }, tiles)).toBeLessThan(.005);
      await page.evaluate((t) => document.querySelectorAll(t).forEach((el) => { el.classList.add('target'); el.style.animation = 'none'; }), tiles);
      expect(await rings(page, tiles)).toEqual([]);
      await page.evaluate(() => { window.UI.popQueue.push({ id: 'dj-8020', lines: ['x'], who: 0 }); window.UI.showPopups(); });
      await expect(page.locator('#popup .pcard')).toBeVisible();
      expect(await rings(page, '#popup .pcard')).toEqual([]);
    });
  });
}
