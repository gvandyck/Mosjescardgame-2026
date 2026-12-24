// Bench v2 battle: one colour per player, everywhere (Gandalf, 24 Dec 2026: "make it consistent. RED VS BLUE.").
// Blue is you (the bottom side), red is the opponent. Setup, the VS splash, the turn text, the sweep, names, Knock Outs and pop-ups.
// Damage in a sentence is gold, so it never reads as the opponent's red.
import { test, expect } from '@playwright/test';
import { login, openBattle, driveUntilFx } from './fx-helpers.js';
import { DESK, board, change } from './welloe-setup.js';

const BLUE = 'rgb(120, 165, 255)', RED = 'rgb(255, 70, 90)', GOLD = 'rgb(255, 211, 110)';
const SHOTS = process.env.SHOTS;
const colour = (page, sel, prop = 'color') => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const snap = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };

/* Bot vs Bot / Auto battle, with player p to move. */
const watched = (page, p, auto) => change(page, (s, UI, a) => {
  UI.st.mode = 'watch'; UI.st.auto = a.auto || null; UI.st.viewer = 0; s.current = a.p; s.turnLimit = 30;
}, { p, auto });

for (const [size, use] of [['desktop', { ...DESK, viewport: { width: 1920, height: 1080 } }], ['phone', { viewport: { width: 390, height: 844 } }]]) {
  const desk = size === 'desktop';
  test.describe(size, () => {
    test.use(use);

    test('the VS splash: you blue, them red, no mint or orange', async ({ page }) => {
      await login(page, 'Gandalf');
      await openBattle(page, { seed: 'fx-vs-1', anim: 'normal', hold: true });
      await expect(page.locator('#app')).toBeVisible();
      const setup = desk ? '#app .dturn' : '#app .banner';
      await expect(page.locator(setup)).toContainText('Setup');
      expect(await colour(page, desk ? '#app .dturn b' : setup, desk ? 'color' : 'backgroundColor')).toBe(BLUE);
      await snap(page, size + '-setup');
      expect(await driveUntilFx(page, 'vs')).toBe(true);
      expect(await colour(page, '#fx .vs-who.you b')).toBe(BLUE);
      expect(await colour(page, '#fx .vs-who.them b')).toBe(RED);
      const word = await colour(page, '#fx .fx-vs-word', 'textShadow');
      expect(word).toContain('0.470588 0.647059 1');
      expect(word).toContain('1 0.27451 0.352941');
      for (const [side, rgb] of [['you', '0.27451 0.509804 1'], ['them', '1 0.27451 0.352941']]) {
        expect(await colour(page, '#fx .fx-vs-' + side + ' .tile', 'boxShadow')).toContain(rgb);
      }
      if (SHOTS) { await page.waitForTimeout(2300); await snap(page, size + '-vs'); }
    });

    test('the turn text follows the player, also in Auto battle and Bot vs Bot', async ({ page }) => {
      await board(page, { mode: 'bot' });
      const at = async () => (desk ? colour(page, '#app .dturn b') : colour(page, '#app .banner', 'backgroundColor'));
      for (const auto of [null, { name: 'x' }]) {
        await watched(page, 0, auto);
        expect(await at()).toBe(BLUE);
        if (auto) await snap(page, size + '-auto-you');
        await watched(page, 1, auto);
        expect(await at()).toBe(RED);
        if (auto) await snap(page, size + '-auto-them');
      }
    });

    test('the opponent’s name is red; your Knock Outs are blue and theirs red', async ({ page }) => {
      await board(page, { mode: 'bot' });
      await change(page, (s) => { s.players.forEach((p, i) => { p.ko = [{ uid: 'k' + i, id: 'alyssa-bulldozer' }]; }); });
      expect(await colour(page, desk ? '#app .dwho b' : '#app .who b')).toBe(RED);
      expect(await colour(page, desk ? '#app .dwho .dkos .on' : '#app .bar.top .ko .on', 'backgroundColor')).toBe(RED);
      expect(await colour(page, desk ? '#app .dme .dkos .on' : '#app .ko.mine .on', 'backgroundColor')).toBe(BLUE);
      await snap(page, size + '-board');
    });

    test('the sweep: a watched game shows your side blue and theirs red', async ({ page }) => {
      await board(page, { mode: 'bot' });
      for (const [p, want] of [[0, BLUE], [1, RED]]) {
        await watched(page, 1 - p, null);   // the other side ends its turn, so p is next
        const got = await page.evaluate(() => {
          const UI = window.UI;
          window.__bench.anim('normal'); window.__bench.fxHold(true);
          UI.dispatch({ type: 'endTurn' });
          clearTimeout(UI.st.botTimer); UI.st.botTimer = null;
          while (UI.fxNow && UI.fxNow.kind !== 'turn') UI.fxSkip();
          const c = getComputedStyle(document.querySelector('#fx .fx-sweep')).color;
          while (UI.fxBusy()) UI.fxSkip();
          return c;
        });
        expect(got).toBe(want);
      }
    });

    test('pop-ups: blue for your card, red for theirs, gold for the damage', async ({ page }) => {
      await board(page, { mode: 'bot' });
      const open = (who, extra) => page.evaluate(([who, extra]) => {
        const UI = window.UI;
        UI.clearPopups();
        UI.popQueue.push(Object.assign({ id: 'jeffrey-strongman', who, lines: [window.__bench.E.nm('jeffrey-strongman') + ' attacks!', 'Deadlift 90 + Boxing Gloves 60 − Iron Tuk 10 = 140 damage to Ronald.'] }, extra));
        UI.showPopups();
      }, [who, extra || {}]);
      await open(0);
      expect(await colour(page, '#popup .pname')).toBe(BLUE);
      expect(await colour(page, '#popup .mb.you')).toBe(BLUE);
      expect(await colour(page, '#popup .mb.them')).toBe(RED);
      expect(await colour(page, '#popup .mb.hit')).toBe(GOLD);
      await snap(page, size + '-popup');
      await open(1);
      expect(await colour(page, '#popup .pname')).toBe(RED);
      /* Knocked Out by you: it was their Mosje, so its name is red. And the other way round. */
      const ko = { ko: true, lines: ['Jeffrey is Knocked Out!'] };
      const ring = () => page.locator('#popup .popup').evaluate((el) => getComputedStyle(el).getPropertyValue('--pc-ring').trim());
      await open(0, ko); expect(await ring()).toBe('#ff465a');
      await open(1, ko); expect(await ring()).toBe('#78a5ff');
    });
  });
}

test('outside battle nothing changes: the pop-up layer keeps its own colours', async ({ page }) => {
  await login(page, 'Gandalf');
  const v = await page.evaluate(() => ['#layer', '#fx'].map((s) => getComputedStyle(document.querySelector(s)).getPropertyValue('--ui-accent').trim()));
  expect(v).toEqual(['#7cffb0', '#7cffb0']);
});
