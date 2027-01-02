// Bench v2, in the real game: Call of the Welloes brings a Knocked Out Mosje back from the Welloe pile onto de Bank with the
// card on it (Gandalf, 2 Jan 2027). Engine rules: call-of-the-welloes.test.ts.
import { test, expect } from '@playwright/test';
import { board, change, DESK } from './welloe-setup.js';

const SHOTS = process.env.WELLOES_SHOTS;
const setup = async (page) => {
  await board(page, { bench: ['dj-8020'], hand: ['call-of-the-welloes'] });
  await change(page, (s) => {
    s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }, { uid: 'e2', id: 'energy-physical' }];
    s.players[1].ko = [{ uid: 'k1', id: 'youri-speedrunner' }];
    s.players[1].hand = [];
  });
};
async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}
const state = (page) => page.evaluate(() => {
  const s = window.UI.st.g;
  return { bench: s.players[0].bench.map((m) => [m.id, m.tools.map((t) => t.id)]), ko: s.players[1].ko.length, q: s.queue[0] && s.queue[0].kind };
});

for (const [name, use] of [['desktop', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  test.describe(name, () => {
    test.use(use);
    test('played from the hand: pick the Mosje, it is back on de Bank with the card on it', async ({ page }) => {
      await setup(page);
      await page.evaluate(() => window.UI.dispatch({ type: 'play', uid: 'h0', pay: ['e1', 'e2'] }));
      await expect.poll(async () => (await state(page)).q).toBe('call-of-the-welloes');
      await skipPopups(page);
      const sheet = page.locator('#layer .pickbtn');
      await expect(sheet).toHaveCount(1);
      await expect(page.getByText('Pick one of your Knocked Out Mosjes')).toBeVisible();
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-pick.png' });
      await sheet.first().click();
      await skipPopups(page);
      await expect.poll(async () => (await state(page)).ko).toBe(0);
      expect((await state(page)).bench).toEqual([['dj-8020', []], ['youri-speedrunner', ['call-of-the-welloes']]]);
      if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + name + '-back.png' }); }
    });
  });
}
