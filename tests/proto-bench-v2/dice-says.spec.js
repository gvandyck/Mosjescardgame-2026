// Bench v2: a die that always does something never says "Miss" (Gandalf, 2 Jan 2027, about Tuk: "still heals 10, its a hit either way").
// The throw says what the card does for that number. Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs dice-says.spec.js   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';
import { login, openBattle } from './fx-helpers.js';

/* Your turn: Jeffrey Active with 60 damage, Tuk on de Bank, this die to come. */
async function board(page, die, extra) {
  const errors = await login(page, 'Dice');
  await openBattle(page, { seed: 'tuk', anim: 'off', hold: true });
  await page.evaluate(({ die, extra }) => {
    const UI = window.UI, E = window.__bench.E, s = UI.st.g, me = s.players[0];
    const mos = (id, uid, damage) => Object.assign(E.toPlay({ uid, id }), { damage });
    clearTimeout(UI.st.botTimer);
    s.queue = []; s.flow = null; s.phase = 'main'; s.turn = 3; s.current = 0;
    me.active = mos('jeffrey-strongman', 'x1', 60);
    me.bench = [mos('tuk-healing-spirit', 'x2', 0)].concat(extra ? [mos(extra, 'x4', 0)] : []);
    s.players[1].active = mos('gandoe-cloude-wizard', 'x3', 0); s.players[1].hand = [];
    E.die = () => die;
    UI.clearPopups(); UI.closeSheet(); UI.st.viewer = 0; UI.render(); UI.animSetting('normal');
  }, { die, extra });
  return errors;
}
const words = (page) => page.locator('#fx .dwords span').allTextContents();
const tuk = (page) => page.evaluate(() => window.UI.dispatch({ type: 'ability', uid: 'x2', target: 'x1' }));

for (const [name, use] of [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 2 }], ['phone', {}]]) {
  test.describe(name, () => {
    test.use(use);

    test('Tuk rolls a 2: "Heals 10", and the die does not go dark', async ({ page }) => {
      const errors = await board(page, 2);
      await tuk(page);
      expect(await words(page)).toEqual(['4+: heals 30', 'Heals 10']);
      await expect(page.locator('#fx .die3')).toHaveCount(1);
      await expect(page.locator('#fx .die3.miss')).toHaveCount(0);
      const fit = await page.evaluate(() => {
        document.getAnimations().filter((a) => a.effect.target.closest('#fx')).forEach((a) => { a.pause(); a.currentTime = 1400; });
        const b = document.querySelector('#fx .dwords .n').getBoundingClientRect(); return [b.left, innerWidth - b.right];
      });
      expect(Math.min(...fit)).toBeGreaterThan(8);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/tuk-2-' + name + '.png' });
      expect(await page.evaluate(() => window.UI.st.g.players[0].active.damage)).toBe(50);
      expect(errors).toEqual([]);
    });
  });
}

test('the small die in the pop-up is not dimmed for a 2', async ({ page }) => {
  await board(page, 2);
  const html = await page.evaluate(() => { window.UI.dispatch({ type: 'ability', uid: 'x2', target: 'x1' }); const l = window.UI.st.g.log.find((x) => x.roll); return window.UI.diceLine(l.text, l.roll, (t) => t); });
  expect(html).toContain('die2 hit');
});

test('Tuk rolls a 5: "Heals 30". With The Silent Gambler a 3 counts as a 4, so also 30', async ({ page }) => {
  await board(page, 5);
  await tuk(page);
  expect(await words(page)).toEqual(['4+: heals 30', 'Heals 30']);
  await board(page, 3, 'jeffrey-silent-gambler');
  await tuk(page);
  expect(await words(page)).toEqual(['4+: heals 30', 'Heals 30']);
});

test('every other die with a result for each number says it; a real miss still says Miss', async ({ page }) => {
  await board(page, 2);
  const says = await page.evaluate(() => {
    const UI = window.UI, out = {};
    [['kan-het', 5], ['a-mili', 3], ['straffoe', 4], ['larry-zegeltje', 3], ['grammetje-pieter', 4], ['chris-beatmaker', 4]].forEach(([card, need]) => {
      out[card] = [1, 4, 6].map((d) => { const x = UI.diceSays({ card, need, dice: [d], hits: [d >= need] }, 0); return x && x.word + (x.bad ? ' (dark)' : ''); });
    });
    return out;
  });
  expect(says).toEqual({
    'kan-het': ['10 damage (dark)', '10 damage (dark)', 'Heals 120'],
    'a-mili': ['10 damage (dark)', '+60', '+60'],
    straffoe: ['10 damage (dark)', 'Heals 10', 'Heals 10'],
    'larry-zegeltje': ['10 damage (dark)', 'Heals 30', 'Heals 50'],
    'grammetje-pieter': ['10 damage (dark)', 'Heals 40', 'Heals 40'],
    'chris-beatmaker': [null, null, null]
  });
});
