// Bench v2: a soft puff of dust when a card is first placed (Gandalf, 24 Dec): a Mosje on de Bank or a Place.
// First it was sharp streaks of wind; Gandalf picked round dust clouds instead ("I don't like this sharp point").
// The puff belongs to the card that lands (its own rect), not to a fixed spot on the board. Energy and Piecies get none.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-gust.spec.js
import { test, expect } from '@playwright/test';
import { login, openBattle, driveUntilFx, skipFx } from './fx-helpers.js';

/* Drive to the next card moment that is (want = true) or is not a placement. */
async function driveToCard(page, want) {
  for (let i = 0; i < 300; i++) {
    if (!(await driveUntilFx(page, 'card'))) return false;
    if ((await page.evaluate(() => !!window.UI.fxNow.gust)) === want) return true;
  }
  return false;
}

function suite() {
  test('a placed card puffs soft round dust out to both sides of itself', async ({ page }) => {
    const errors = await login(page, 'Gust');   // the board is only shown to a player
    await openBattle(page, { seed: 'fx-card-1', anim: 'normal', hold: true });
    await expect(page.locator('#app')).toBeVisible();   // the wipe to the battle screen is over
    expect(await driveToCard(page, true)).toBe(true);
    const r = await page.evaluate(() => {
      const m = window.UI.fxNow;
      const card = m.target.place ? document.querySelector('#app .place, #app .dplacecard') : document.querySelector('#app [data-mos="' + m.target.uid + '"]');
      const g = document.querySelector('#fx .fx-gust');
      if (!g || !card) return null;
      const c = card.getBoundingClientRect(), b = g.getBoundingClientRect();
      const wisp = g.querySelector('i'), cs = getComputedStyle(wisp);
      return {
        w: c.width, pw: wisp.offsetWidth, ph: wisp.offsetHeight, radius: cs.borderTopLeftRadius,
        dx: Math.abs((b.left + b.width / 2) - (c.left + c.width / 2)), dy: Math.abs((b.top + b.height / 2) - (c.top + c.height / 2)),
        left: g.querySelectorAll('i.l').length, right: g.querySelectorAll('i.r').length,
        anim: cs.animationName, border: cs.borderTopWidth, outline: cs.outlineStyle, ms: parseFloat(cs.animationDuration) * 1000 + parseFloat(cs.animationDelay) * 1000
      };
    });
    expect(r).not.toBeNull();
    await expect(page.locator('#fx .fx-ring')).toHaveCount(0);   // no colour ring on a placed card: only the dust (Gandalf, 24 Dec)
    expect(r.w).toBeGreaterThan(40);   // a real card on a real board
    expect(r.dx).toBeLessThan(2);
    expect(r.dy).toBeLessThan(2);
    expect(r.left).toBeGreaterThanOrEqual(2);
    expect(r.right).toBeGreaterThanOrEqual(2);
    expect(r.anim).toContain('fx-gust');
    expect(r.pw).toBeGreaterThan(r.w * .25);          // a cloud, not a streak
    expect(Math.abs(r.pw - r.ph)).toBeLessThan(1);    // round: no sharp point
    expect(r.radius).toBe('50%');
    expect(r.border).toBe('0px');
    expect(r.outline).toBe('none');
    expect(r.ms).toBeLessThanOrEqual(1000);   // slight and short: it never outlasts the card moment by much
    await skipFx(page);
    await expect(page.locator('#fx .fx-gust')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Energy or a Piecie on a Mosje: the colour ring, no dust', async ({ page }) => {
    await openBattle(page, { seed: 'fx-card-1', anim: 'normal', hold: true });
    expect(await driveToCard(page, false)).toBe(true);
    await expect(page.locator('#fx .fx-ring')).toHaveCount(1);
    await expect(page.locator('#fx .fx-gust')).toHaveCount(0);
  });

  test('Animations Off: never a gust in a whole game', async ({ page }) => {
    await openBattle(page, { seed: 'fx-card-1', anim: 'off', hold: true });
    await page.evaluate(() => {
      window.__gust = false;
      new MutationObserver(() => { if (document.querySelector('.fx-gust')) window.__gust = true; }).observe(document.body, { childList: true, subtree: true });
    });
    expect(await driveUntilFx(page, 'card')).toBe(false);
    expect(await page.evaluate(() => window.__gust)).toBe(false);
  });
}

test.describe('Phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  suite();
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  suite();
});
