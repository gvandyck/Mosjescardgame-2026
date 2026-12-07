// Bench v2 prototype (Phase 75, plan 75-06): the VS splash at battle start (D-04), the victory blast and the defeat
// slam (D-07), Fast mode halving them (D-10) and Animations Off skipping them.
// Moments are frozen with fxHold and ended with fxSkip / a tap (fx-helpers.js): no timing waits.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-show.spec.js
import { test, expect } from '@playwright/test';
import { login, openBattle, driveUntilFx, findSeeds, textFits } from './fx-helpers.js';

/* Log in first (the game route needs a player, or #app stays hidden and every tile measures 0 x 0), open the
   battle, and wait for the board to be shown. Returns the live page-error list. */
async function battle(page, opts) {
  const errors = await login(page, 'Fx Show');
  await openBattle(page, opts);
  await expect(page.locator('#app')).toBeVisible();
  return errors;
}

/* Play the rest of the game with every moment skipped, then show the end sheet. */
function finishGame(page) {
  return page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    const settle = () => { const st = UI.st; clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.closeSheet(); };
    const drain = () => { for (let i = 0; i < 50 && UI.fxBusy(); i++) UI.fxSkip(); };
    drain();
    for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
      settle();
      const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a) && a.type !== 'endTurn') UI.dispatch({ type: 'endTurn' });
      drain();
    }
    settle(); drain(); UI.tick(); drain(); UI.clearPopups(); UI.tick();
    return UI.st.g.phase;
  });
}

function vsSuite() {
  test('the battle opens with a VS splash of both Actives, the board deals in, and a tap skips it', async ({ page }) => {
    const errors = await battle(page, { seed: 'fx-vs-1', anim: 'normal', hold: true });
    expect(await driveUntilFx(page, 'vs')).toBe(true);
    await expect(page.locator('#fx .fx-vs .fx-vs-word')).toHaveText('VS');
    await expect(page.locator('#fx .fx-vs .tile')).toHaveCount(2);
    await expect(page.locator('#fx .fx-vs [data-mos]')).toHaveCount(0);
    await expect(page.locator('#fx .fx-vs .fx-vs-skip')).toHaveText('Tap to skip');
    const tiles = await page.evaluate(() => {
      const body = getComputedStyle(document.body).fontSize;
      return Array.from(document.querySelectorAll('#fx .fx-vs .tile')).map((el) => {
        const cs = getComputedStyle(el);
        return { w: parseFloat(cs.width), fs: cs.fontSize, body, vw: window.innerWidth };
      });
    });
    expect(tiles.length).toBe(2);
    tiles.forEach((t) => {
      expect(t.w).toBeGreaterThan(0);
      expect(t.w).toBeLessThan(t.vw);
      expect(t.fs).not.toBe(t.body);
    });
    await expect(page.locator('#fx')).toHaveClass(/\bblock\b/);
    expect(await page.locator('#app .fx-deal').count()).toBeGreaterThanOrEqual(3);

    await page.locator('#fx').click({ position: { x: 10, y: 10 } });
    expect(await page.evaluate(() => (window.UI.fxNow ? window.UI.fxNow.kind : null))).not.toBe('vs');
    await expect(page.locator('#app .fx-deal')).toHaveCount(0);
    await expect(page.locator('#fx .fx-vs')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test.describe('Phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  vsSuite();

  test('a win shows rainbow confetti, VICTORY and +200 coins, then the end sheet', async ({ page }) => {
    const errors = await login(page, 'Fx Win');
    const seeds = await findSeeds(page);
    expect(seeds.win).toBeTruthy();
    await openBattle(page, { seed: seeds.win, anim: 'normal', hold: true });
    await expect(page.locator('#app')).toBeVisible();
    expect(await driveUntilFx(page, 'win')).toBe(true);
    await expect(page.locator('#fx .fx-victory .fx-word')).toHaveText('VICTORY');
    expect(await textFits(page, '#fx .fx-victory .fx-word')).toBe(true);
    await expect(page.locator('#fx .fx-confetto')).toHaveCount(24);
    await expect(page.locator('#fx .fx-coins')).toHaveText('+200 coins');
    await expect(page.locator('#fx')).toHaveClass(/\bblock\b/);
    await expect(page.locator('#layer .panel.end')).toHaveCount(0);

    await page.evaluate(() => window.UI.fxSkip());
    const end = page.locator('#layer .panel.end');
    await expect(end).toBeVisible();
    await expect(end).toContainText('You win!');
    await expect(end.locator('.reward')).toContainText('+200 coins');
    await expect(page.locator('#fx .fx-victory')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('a loss dims the screen and slams DEFEAT, then the end sheet', async ({ page }) => {
    const errors = await login(page, 'Fx Lose');
    const seeds = await findSeeds(page);
    expect(seeds.loss).toBeTruthy();
    await openBattle(page, { seed: seeds.loss, anim: 'normal', hold: true });
    await expect(page.locator('#app')).toBeVisible();
    expect(await driveUntilFx(page, 'lose')).toBe(true);
    await expect(page.locator('#fx .fx-defeat .fx-word')).toHaveText('DEFEAT');
    expect(await textFits(page, '#fx .fx-defeat .fx-word')).toBe(true);
    await expect(page.locator('#fx .fx-defeat .fx-dim')).toHaveCount(1);
    await expect(page.locator('#fx .fx-victory')).toHaveCount(0);

    await page.evaluate(() => window.UI.fxSkip());
    const end = page.locator('#layer .panel.end');
    await expect(end).toBeVisible();
    await expect(end).toContainText('The bot wins');
    await expect(page.locator('#fx .fx-defeat')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Fast makes the VS splash and the win screen half as long', async ({ page }) => {
    const errors = await battle(page, { seed: 'fx-vs-1', anim: 'normal', hold: true });
    const ms = await page.evaluate(() => {
      const UI = window.UI, out = {};
      window.__bench.anim('normal');
      out.vsNormal = UI.fxMs('vs'); out.winNormal = UI.fxMs('win');
      window.__bench.anim('fast');
      out.vsFast = UI.fxMs('vs'); out.winFast = UI.fxMs('win');
      return out;
    });
    expect(ms.vsNormal).toBeGreaterThan(0);
    expect(ms.vsFast).toBe(ms.vsNormal / 2);
    expect(ms.winFast).toBe(ms.winNormal / 2);
    expect(errors).toEqual([]);
  });

  test('Animations Off: a full game ends on the end sheet without VS or win/lose moments', async ({ page }) => {
    const errors = await battle(page, { seed: 'fx-vs-1', anim: 'off', hold: false });
    expect(await finishGame(page)).toBe('over');
    await expect(page.locator('#layer .panel.end')).toBeVisible();
    const log = await page.evaluate(() => window.UI.fxLog.slice());
    expect(log).not.toContain('vs');
    expect(log).not.toContain('win');
    expect(log).not.toContain('lose');
    await expect(page.locator('#fx .fx-vs, #fx .fx-victory, #fx .fx-defeat')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Haptics', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a victory buzzes [60, 40, 60, 40, 220] when animations are on and not held', async ({ page }) => {
    await page.addInitScript(() => {
      window.__vib = [];
      Object.defineProperty(Navigator.prototype, 'vibrate', {
        configurable: true,
        value: function (p) { window.__vib.push(p); return true; }
      });
    });
    const errors = await login(page, 'Fx Buzz');
    const seeds = await findSeeds(page);
    await openBattle(page, { seed: seeds.win, anim: 'normal', hold: false });
    await expect(page.locator('#app')).toBeVisible();
    expect(await driveUntilFx(page, 'win')).toBe(true);
    await expect.poll(() => page.evaluate(() => window.__vib.some((p) => JSON.stringify(p) === '[60,40,60,40,220]'))).toBe(true);
    await expect(page.locator('#layer .panel.end')).toBeVisible(); // the moment ends by itself, then the end sheet
    expect(errors).toEqual([]);
  });
});

test.describe('Desktop 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  vsSuite();
});
