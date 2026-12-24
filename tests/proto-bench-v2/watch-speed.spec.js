// Bot vs Bot "Speed" (Gandalf, 24 Dec): it only changes how long the card pop-up stays. Card pulls, placements and the wait
// before a bot move keep their normal time at every speed.
import { test, expect } from '@playwright/test';
import { openBattle } from './fx-helpers.js';

const SIZES = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]];
const STAY = { vslow: 6250, slow: 4000, regular: 2500, fast: 750 };

/* The timers the game asks for at this speed: the pop-up's stay, the wait before a bot move, and a moment's length. */
const timers = (page, speed) => page.evaluate((v) => {
  const UI = window.UI, st = UI.st, real = window.setTimeout, asked = [];
  window.__bench.speed(v);
  clearTimeout(st.botTimer); st.botTimer = null;
  UI.clearPopups(); UI.clearFx(); UI.closeSheet();
  window.setTimeout = (f, ms) => { asked.push(ms); return 0; };
  try {
    UI.tick();
    const move = asked.splice(0);
    UI.popQueue.push({ id: 'kannetje-melk', lines: ['Bot 1 attaches Kannetje Melk.'], who: 0 });
    UI.showPopups();
    return { move, stay: asked.splice(0), k: UI.fxK(), card: UI.fxMs('card'), cardNormal: UI.fxMs('card', true) };
  } finally { window.setTimeout = real; UI.clearPopups(); st.botTimer = null; }
}, speed);

for (const [name, viewport] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport });

    test('Speed changes how long the card stays, and nothing else', async ({ page }) => {
      await openBattle(page, { seed: 'watch-speed', mode: 'watch' });
      await page.evaluate(() => window.UI.popWait('auto'));
      for (const speed of Object.keys(STAY)) {
        const t = await timers(page, speed);
        expect(t.stay, speed + ': the pop-up').toEqual([STAY[speed]]);
        expect(t.move, speed + ': the wait before a bot move').toEqual([650]);
        expect(t.k, speed + ': the animations').toBe(1);
        expect(t.card).toBeGreaterThan(0);
        expect(t.card, speed + ': a card being placed').toBe(t.cardNormal);
      }
    });
  });
}
