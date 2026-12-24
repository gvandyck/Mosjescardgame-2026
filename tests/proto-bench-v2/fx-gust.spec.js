// Bench v2: dust when a card is first placed (Gandalf, 24 Dec): a Mosje on de Bank or a Place.
// First it was sharp streaks of wind ("I don't like this sharp point"), then round dust clouds; after seeing four versions
// move side by side he picked "3": a low haze that spreads under the card, with a few specks drifting off.
// The dust belongs to the card that lands (its own rect), not to a fixed spot on the board. Energy and Piecies get none.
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
  test('a placed card spreads a low haze under itself and a few specks to both sides', async ({ page }) => {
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
      const wisp = g.querySelector('i'), cs = getComputedStyle(wisp), hazes = g.querySelectorAll('b.haze'), hz = hazes[0];
      const specks = [...g.querySelectorAll('i')];
      return {
        w: c.width, hazes: hazes.length, hazeW: hz ? hz.offsetWidth : 0, hazeH: hz ? hz.offsetHeight : 0,
        hazeMid: hz ? (hz.offsetTop + hz.offsetHeight / 2) / g.offsetHeight : 0,
        hazeLook: hz ? [getComputedStyle(hz).animationName, getComputedStyle(hz).borderTopWidth, getComputedStyle(hz).borderTopLeftRadius].join(' ') : '',
        specks: specks.length, big: Math.max(...specks.map((e) => Math.max(e.offsetWidth, e.offsetHeight))),
        pw: wisp.offsetWidth, ph: wisp.offsetHeight, radius: cs.borderTopLeftRadius,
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
    expect(r.hazes).toBe(1);
    expect(r.hazeW).toBeGreaterThan(r.w * 1.5);       // the haze spreads wider than the card
    expect(r.hazeH).toBeLessThan(r.hazeW / 2);        // and lies flat
    expect(r.hazeMid).toBeGreaterThan(.8);            // low: under the card's bottom edge
    expect(r.hazeLook).toBe('fx-gust-haze 0px 50%');
    expect(r.specks).toBeGreaterThanOrEqual(5);
    expect(r.specks).toBeLessThanOrEqual(9);          // a few, not a cloud of them
    expect(r.big).toBeLessThanOrEqual(6);             // specks, not clouds
    expect(Math.abs(r.pw - r.ph)).toBeLessThan(1);    // round: no sharp point
    expect(r.radius).toBe('50%');
    expect(r.border).toBe('0px');
    expect(r.outline).toBe('none');
    expect(r.ms).toBeLessThanOrEqual(1100);   // slight and short: it never outlasts the card moment by much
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
