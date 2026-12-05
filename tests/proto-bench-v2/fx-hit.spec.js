// Bench v2 prototype (Phase 75, plan 75-05): the attack moment (D-02), the Knock Out moment (D-03) and their haptics (D-13).
// Moments are frozen with fxHold and ended with fxSkip / a tap (fx-helpers.js): no timing waits.
// The only poll is the un-held hit buzz, which has to wait for the real impact timer.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-hit.spec.js
import { test, expect } from '@playwright/test';
import { login, openBattle, driveUntilFx, skipFx, textFits } from './fx-helpers.js';

/* Log in first (the game route needs a player, or #app stays hidden and every tile measures 0 x 0), open the
   battle, and wait for the board to be shown. Returns the live page-error list. */
async function battle(page, opts) {
  const errors = await login(page, 'Fx Hit');
  await openBattle(page, opts);
  await expect(page.locator('#app')).toBeVisible();
  return errors;
}

/* Record every navigator.vibrate pattern on window.__vib (before any page script runs). */
async function stubVibrate(page) {
  await page.addInitScript(() => {
    window.__vib = [];
    Object.defineProperty(Navigator.prototype, 'vibrate', {
      configurable: true,
      value: function (p) { window.__vib.push(p); return true; }
    });
  });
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

function suite() {
  test('an attack lunges, shakes the board, pops a big red number and drains HP', async ({ page }) => {
    const errors = await battle(page, { seed: 'fx-hit-1', anim: 'normal', hold: true });
    expect(await driveUntilFx(page, 'attack')).toBe(true);
    await expect(page.locator('#app .tile.fx-lunge')).toHaveCount(1);
    await expect(page.locator('#app.fx-shake')).toHaveCount(1);
    const nums = await page.locator('#fx .fx-dmg').allTextContents();
    expect(nums.length).toBeGreaterThanOrEqual(1);
    nums.forEach((t) => expect(Number(t)).toBeGreaterThan(0));
    const survives = await page.evaluate(() => {
      const h = window.UI.fxNow.hits[0];
      return h.toHp > 0 && !!document.querySelector('#app [data-mos="' + h.uid + '"]');
    });
    if (survives) expect(await page.locator('#app .hpbar > span.fx-drain').count()).toBeGreaterThanOrEqual(1);
    await skipFx(page);
    await expect(page.locator('#app .fx-lunge, #fx .fx-dmg')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('a Knock Out shatters a ghost tile, slams KNOCK OUT, shakes big and a tap skips it; the game still ends', async ({ page }) => {
    const errors = await battle(page, { seed: 'fx-hit-1', anim: 'normal', hold: true });
    expect(await driveUntilFx(page, 'ko')).toBe(true);
    await expect(page.locator('#fx .fx-ghost .fx-shard')).toHaveCount(3);
    const tiles = await page.evaluate(() => {
      const body = getComputedStyle(document.body).fontSize;
      return Array.from(document.querySelectorAll('#fx .fx-ghost .tile')).map((el) => {
        const cs = getComputedStyle(el);
        return { w: parseFloat(cs.width), fs: cs.fontSize, body, vw: window.innerWidth };
      });
    });
    expect(tiles.length).toBe(3);
    tiles.forEach((t) => {
      expect(t.w).toBeGreaterThan(0);
      expect(t.w).toBeLessThan(t.vw);
      expect(t.fs).not.toBe(t.body);
    });
    await expect(page.locator('#fx [data-mos]')).toHaveCount(0);
    await expect(page.locator('#fx .fx-koslam')).toHaveText('KNOCK OUT');
    expect(await textFits(page, '#fx .fx-koslam')).toBe(true); // fits a 390 px phone
    await expect(page.locator('#app.fx-shake-big')).toHaveCount(1);
    await expect(page.locator('#fx')).toHaveClass(/\bblock\b/);
    await page.evaluate(() => { window.__ko = window.UI.fxNow; });
    await page.locator('#fx').click({ position: { x: 10, y: 10 } });
    expect(await page.evaluate(() => window.UI.fxNow === null || window.UI.fxNow !== window.__ko)).toBe(true);

    expect(await finishGame(page)).toBe('over');
    await expect(page.locator('#layer .panel.end')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test.describe('Phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  suite();
});

test.describe('Desktop 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  suite();
});

test.describe('Haptics', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('an attack hit buzzes [45] when animations are on and not held', async ({ page }) => {
    await stubVibrate(page);
    const errors = await battle(page, { seed: 'fx-hit-1', anim: 'normal', hold: false });
    expect(await driveUntilFx(page, 'attack')).toBe(true);
    await expect.poll(() => page.evaluate(() => window.__vib.some((p) => JSON.stringify(p) === '[45]'))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Animations Off: a whole game never vibrates', async ({ page }) => {
    await stubVibrate(page);
    const errors = await battle(page, { seed: 'fx-hit-1', anim: 'off', hold: false });
    expect(await driveUntilFx(page, 'attack')).toBe(false);
    expect(await page.evaluate(() => ({ vib: window.__vib, over: window.UI.st.g.phase }))).toEqual({ vib: [], over: 'over' });
    expect(errors).toEqual([]);
  });
});
