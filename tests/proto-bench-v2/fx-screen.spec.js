// Bench v2 prototype (Phase 75, plan 75-03): screen transitions (D-12). The depth slide between shell screens and the
// red wipe into battle, checked stage by stage with ShellFx.hold(true) / ShellFx.step(), never on animation timing.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-screen
import { test, expect } from '@playwright/test';
import { login } from './fx-helpers.js';

const count = (page, sel) => page.locator(sel).count();

/* Animations 'normal' and the hold hook on, from the dashboard. */
async function holdNormal(page) {
  await page.evaluate(() => { window.UI.animSetting('normal'); window.ShellFx.hold(true); });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
}

async function checkSlide(page) {
  await holdNormal(page);
  await page.evaluate(() => window.Shell.go('collection'));
  await expect.poll(() => page.evaluate(() => window.ShellFx.stage)).toBe('slide');
  await expect(page.locator('body > .fx-leave[aria-hidden=true]')).toHaveCount(1);
  await expect(page.locator('body > .fx-leave .shell-page.dash')).toHaveCount(1); // the old dashboard markup
  expect(await count(page, '#screen .fx-enter')).toBeGreaterThan(0);
  await expect(page.locator('#screen .shell-page.coll')).toHaveCount(1);
  expect(await page.evaluate(() => window.Shell.current())).toBe('collection');
  await page.evaluate(() => window.ShellFx.step());
  expect(await count(page, '.fx-leave')).toBe(0);
  expect(await count(page, '.fx-enter')).toBe(0);
  expect(await page.evaluate(() => window.ShellFx.stage)).toBe('idle');
}

test('Slide: dashboard → collection, the old screen is a ghost, the new blocks rise; step() cleans up', async ({ page }) => {
  const errors = await login(page, 'Slide Tester');
  await checkSlide(page);
  expect(errors).toEqual([]);
});

test('Wipe into battle: red covers, red is gone before the battle shows, the overlay is removed', async ({ page }) => {
  const errors = await login(page, 'Wipe Tester');
  await holdNormal(page);
  await page.evaluate(() => window.Shell.go('game/bot'));
  await expect.poll(() => page.evaluate(() => window.ShellFx.stage)).toBe('cover');
  await expect(page.locator('.fx-wipe .fx-wipe-red')).toHaveCount(1);
  await expect(page.locator('#app')).toBeHidden();

  const snap = () => page.evaluate(() => ({
    red: document.querySelectorAll('.fx-wipe-red').length,
    dark: document.querySelectorAll('.fx-wipe .fx-wipe-dark').length,
    wipe: document.querySelectorAll('.fx-wipe').length,
    appShown: !document.getElementById('app').hidden,
    stage: window.ShellFx.stage
  }));
  await page.evaluate(() => window.ShellFx.step());
  let s = await snap();
  expect(s.red).toBe(0);
  expect(s.dark).toBe(1);
  expect(s.appShown).toBe(true);
  for (let i = 0; i < 5 && s.wipe > 0; i++) {
    expect(s.appShown && s.red > 0).toBe(false); // never battle UI with the red still there
    await page.evaluate(() => window.ShellFx.step());
    s = await snap();
  }
  expect(s.wipe).toBe(0);
  expect(s.stage).toBe('idle');
  expect(await page.evaluate(() => window.__bench.st.g !== null)).toBe(true);
  expect(await page.evaluate(() => window.Shell.current())).toBe('game');
  expect(errors).toEqual([]);
});

test('Without hold, rapid route changes never leave a stuck overlay; the last route wins', async ({ page }) => {
  const errors = await login(page, 'Rapid Tester');
  await page.evaluate(() => window.UI.animSetting('normal'));
  await page.evaluate(() => { window.Shell.showNow('collection'); window.Shell.showNow('game/bot'); window.Shell.showNow('store'); window.Shell.showNow('game/bot'); });
  await expect.poll(() => count(page, '.fx-wipe, .fx-leave, .fx-enter'), { timeout: 5000 }).toBe(0);
  expect(await page.evaluate(() => [window.Shell.current(), !!window.__bench.st.g])).toEqual(['game', true]);
  expect(errors).toEqual([]);
});

test('Bot vs Bot pace does not leak into shell transitions', async ({ page }) => {
  const errors = await login(page, 'Pace Tester');
  await page.evaluate(() => { window.__bench.speed('vslow'); window.__bench.st.mode = 'watch'; window.UI.animSetting('fast'); window.ShellFx.hold(true); });
  await page.evaluate(() => window.Shell.go('collection'));
  await expect(page.locator('body > .fx-leave')).toHaveCount(1);
  const [k, base] = await page.evaluate(() => [
    parseFloat(document.querySelector('.fx-leave').style.getPropertyValue('--fx-k')), window.UI.fxBaseK()]);
  expect(base).toBe(0.5);
  expect(k).toBe(base);
  await page.evaluate(() => window.ShellFx.step());
  expect(await count(page, '.fx-leave')).toBe(0);
  expect(errors).toEqual([]);
});

test('Animations Off (default under webdriver): routing is synchronous, no overlays', async ({ page }) => {
  const errors = await login(page, 'Off Tester');
  expect(await page.evaluate(() => window.UI.animMode())).toBe('off');
  const r = await page.evaluate(() => {
    window.Shell.showNow('collection');
    const a = { route: window.Shell.current(), leave: document.querySelectorAll('.fx-leave, .fx-enter').length };
    window.Shell.showNow('game/bot');
    const b = { route: window.Shell.current(), wipe: document.querySelectorAll('.fx-wipe').length, game: !!window.__bench.st.g };
    return { a, b };
  });
  expect(r.a).toEqual({ route: 'collection', leave: 0 });
  expect(r.b).toEqual({ route: 'game', wipe: 0, game: true });
  expect(errors).toEqual([]);
});

test('Reduced motion with the setting on Normal: no wipe, instant routing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await login(page, 'Reduced Tester');
  const r = await page.evaluate(() => {
    window.UI.animSetting('normal');
    window.Shell.showNow('game/bot');
    return { mode: window.UI.animMode(), route: window.Shell.current(), wipe: document.querySelectorAll('.fx-wipe').length };
  });
  expect(r).toEqual({ mode: 'off', route: 'game', wipe: 0 });
  expect(errors).toEqual([]);
});

test.describe('Desktop 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
  test('Slide: dashboard → collection works the same on desktop', async ({ page }) => {
    const errors = await login(page, 'Desk Tester');
    await checkSlide(page);
    expect(errors).toEqual([]);
  });
});
