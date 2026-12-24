// Bench v2 battle: a Mosje's tile on the board has no ability label or text (Gandalf, 24 Dec 2026: "it crowds the entire card").
// The ability is still read, and used, in the pop-up you get by clicking the tile.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Mosjes with an ability on every spot: both Actives and both Banks. */
async function board(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.start('tile-no-ability', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    const mos = (id, uid) => E.toPlay({ uid, id });
    s.players[0].active = mos('alyssa-bulldozer', 'a0');
    s.players[0].bench = [mos('dj-8020', 'b0'), mos('youri-speedrunner', 'b1'), mos('jeffrey-strongman', 'b2')];
    s.players[1].active = mos('fps-coert', 'a1');
    s.players[1].bench = [mos('dj-8020', 'c0'), mos('cless-teacher', 'c1')];
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  });
}

/* On desktop the first click on your own Mosje selects it (its attacks show), the second opens the pop-up. A phone needs one tap. */
async function openMos(page, uid, clicks) {
  for (let i = 0; i < clicks; i++) await page.locator('#app [data-mos=' + uid + ']').first().click();
}

for (const [name, clicks, use] of [
  ['desktop', 2, { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }],
  ['phone', 1, {}]
]) {
  test.describe(name, () => {
    test.use(use);

    test('no tile shows the ability; the pop-up still has it, with its button', async ({ page }) => {
      await board(page);
      const tiles = page.locator('#app .tile');
      await expect(page.locator('#app .tile[data-mos=b0], #app [data-mos=b0] .tile').first()).toBeVisible();
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' });
      const texts = await tiles.allInnerTexts();
      expect(texts.length).toBeGreaterThanOrEqual(5);
      const abilities = await page.evaluate(() => ['a0', 'b0', 'b1', 'a1', 'c0', 'c1'].map((u) => window.__bench.E.def(window.__bench.E.findMos(window.UI.st.g, u).mos).ability));
      for (const t of texts) {
        expect(t).not.toMatch(/ability/i);
        for (const a of abilities) expect(t).not.toContain(a);
      }

      await openMos(page, 'b0', clicks);
      const panel = page.locator('#layer .panel.md');
      await expect(panel).toContainText(abilities[1]);
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + name + '-popup.png' }); }
      await panel.locator('[data-do=close]').click();

      await openMos(page, 'b1', clicks);
      await expect(panel).toContainText(abilities[2]);
      await expect(panel.locator('[data-do=ability]')).toBeEnabled();
    });
  });
}
