// Bench v2 (Gandalf, 24 Dec 2026): Tuk is a healing tank. Kattenknuffel is her ability: used from de Bank, pick who heals, roll 1 die.
// Run: BENCH_PORT=5692 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs tuk-healing-tank   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Your turn, Jeffrey Active with 60 damage, Tuk on de Bank with 20 damage and no Energy. The die shows a 5. */
async function openTuk(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.start('tuk', 'hot');
    const s = b.st.g, mos = (id, uid, damage) => Object.assign(E.toPlay({ uid, id }), { damage });
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    s.players[0].active = mos('jeffrey-strongman', 'x1', 60);
    s.players[0].bench = [mos('tuk-healing-spirit', 'x2', 20)];
    s.players[1].active = mos('gandoe-cloude-wizard', 'x3', 0);
    s.players[1].hand = [];
    E.die = () => 5;
    window.UI.clearPopups(); window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  });
  await page.locator('#app [data-mos=x2]').click();
  if (await page.locator('#app.desk').count()) await page.locator('#app [data-mos=x2]').click();   // desktop: the first click selects, the second opens
  await expect(page.locator('#layer .panel.md')).toBeVisible();
}

for (const [name, use] of [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', {}]]) {
  test.describe(name, () => {
    test.use(use);
    test('Tuk on de Bank: use Kattenknuffel, pick Jeffrey, a 5 heals 30', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await openTuk(page);
      const button = page.locator('#layer .panel.md [data-do=ability]');
      await expect(button).toHaveText('Use ability: Kattenknuffel');
      await expect(page.locator('#layer .panel.md')).toContainText('4+: remove 30 damage');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(700);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' });
      await button.click();
      await page.locator('#app [data-mos=x1]').click();
      const popup = page.locator('#popup .popup');
      await expect(popup).toContainText('Kattenknuffel die: 5.');
      await expect(popup).toContainText('Tuk: Jeffrey heals 30.');
      await page.waitForTimeout(700);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-roll.png' });
      expect(await page.evaluate(() => [window.UI.st.g.players[0].active.damage, window.UI.st.g.current])).toEqual([30, 0]);
      expect(errors).toEqual([]);
    });
  });
}
