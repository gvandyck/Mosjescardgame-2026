// Bench v2 prototype (Phase 75, plan 75-04): the card played / Energy attached moment (D-06) and the turn sweep (D-05).
// Moments are frozen with fxHold and ended with fxSkip (fx-helpers.js): no timing waits.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-card.spec.js
import { test, expect } from '@playwright/test';
import { openBattle, driveUntilFx, skipFx } from './fx-helpers.js';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

function suite() {
  test('a card play flies, slams and bursts in its colour; an attach pops the new pill', async ({ page }) => {
    const errors = watchErrors(page);
    await openBattle(page, { seed: 'fx-card-1', anim: 'normal', hold: true });
    // A placed card (a Mosje on de Bank, a Place) has dust and no ring since 24 Dec (fx-gust.spec.js): take the next other card.
    let other = false;
    for (let i = 0; i < 200 && !other; i++) {
      expect(await driveUntilFx(page, 'card')).toBe(true);
      other = await page.evaluate(() => !window.UI.fxNow.gust);
    }
    expect(await page.locator('#fx .fx-flycard, #fx .fx-ring').count()).toBeGreaterThan(0);
    const ring = await page.evaluate(() => {
      const el = document.querySelector('#fx .fx-ring');
      return el ? el.style.getPropertyValue('--ring').trim() : '';
    });
    expect(ring.startsWith('var(--t-')).toBe(true);
    await expect(page.locator('#app .fx-slam')).toHaveCount(1);

    // Drive on until a card moment that added Energy (an attach).
    let pills = 0;
    for (let i = 0; i < 200 && !pills; i++) {
      if (!(await driveUntilFx(page, 'card'))) break;
      pills = await page.evaluate(() => (window.UI.fxNow && window.UI.fxNow.pills) || 0);
    }
    expect(pills).toBeGreaterThan(0);
    await expect(page.locator('#app .ebar .seg i.fx-pill')).toHaveCount(pills);
    await skipFx(page);
    expect(errors).toEqual([]);
  });

  test('a turn change sweeps YOUR TURN / THEIR TURN and blocks taps until skipped', async ({ page }) => {
    const errors = watchErrors(page);
    await openBattle(page, { seed: 'fx-card-1', anim: 'normal', hold: true });
    expect(await driveUntilFx(page, 'turn')).toBe(true);
    const sweep = page.locator('#fx .fx-sweep');
    await expect(sweep).toHaveCount(1);
    const r = await sweep.evaluate((el) => ({ text: el.textContent, mine: el.classList.contains('mine'), them: el.classList.contains('them') }));
    expect(['YOUR TURN', 'THEIR TURN']).toContain(r.text);
    expect(r.mine).toBe(r.text === 'YOUR TURN');
    expect(r.them).toBe(r.text === 'THEIR TURN');
    await expect(page.locator('#fx.block')).toHaveCount(1);
    await page.evaluate(() => window.__bench.fxSkip());
    await expect(page.locator('#fx.block')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Animations Off: no card moment in a whole game and no flying card ever', async ({ page }) => {
    const errors = watchErrors(page);
    await openBattle(page, { seed: 'fx-card-1', anim: 'off', hold: true });
    await page.evaluate(() => {
      window.__flew = false;
      const check = () => { if (document.querySelector('.fx-flycard, .fx-sweep')) window.__flew = true; };
      new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
      // The observer runs between tasks; also catch any player starting at all (every player gets an fxApi).
      const api = window.UI.fxApi;
      window.UI.fxApi = function (m, ctx) { window.__flew = true; return api(m, ctx); };
    });
    expect(await driveUntilFx(page, 'card')).toBe(false);
    expect(await page.evaluate(() => ({ flew: window.__flew, log: window.UI.fxLog.length, over: window.UI.st.g.phase })))
      .toEqual({ flew: false, log: 0, over: 'over' });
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

/* Gandalf, 6 Dec: "COERT'S TURN" was too big on the phone. The label fits the screen width, also a long name. */
test.describe('Phone 412: the turn sweep fits', () => {
  test.use({ viewport: { width: 412, height: 915 } });
  test('YOUR TURN, COERT’S TURN and a long name stay inside the screen', async ({ page }) => {
    const errors = watchErrors(page);
    await openBattle(page, { seed: 'fx-card-1', anim: 'normal', hold: true });
    expect(await driveUntilFx(page, 'turn')).toBe(true);
    const sweep = page.locator('#fx .fx-sweep');
    await expect(sweep).toHaveCount(1);
    for (const label of ['YOUR TURN', 'COERT’S TURN', 'GANDALF VAN DYCK’S TURN']) {
      const w = await sweep.evaluate((el, t) => {
        el.textContent = t; el.style.setProperty('--n', String(t.length)); el.style.animation = 'none';
        const r = document.createRange(); r.selectNodeContents(el);
        return { text: r.getBoundingClientRect().width, size: parseFloat(getComputedStyle(el).fontSize) };
      }, label);
      expect(w.text, label).toBeLessThanOrEqual(412 - 16);
      expect(w.size, label).toBeGreaterThanOrEqual(18);
    }
    expect(errors).toEqual([]);
  });
});
