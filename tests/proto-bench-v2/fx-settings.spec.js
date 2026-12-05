// Bench v2 prototype (Phase 75, plan 75-01): the "Animations: Normal / Fast / Off" menu setting (D-09, D-10, D-11),
// the reduced-motion overrides for the target pulse and the pop-up pop-in, and UI.buzz (D-13).
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-settings.spec.js
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html';
const KEY = 'mosjes.bench.anim';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

async function startGame(page) {
  await page.evaluate(() => { window.__bench.start('fx-set-1', 'bot'); window.UI.clearPopups && window.UI.clearPopups(); window.UI.closeSheet(); });
}

test('no saved value: Playwright (webdriver) sees Animations Off', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(URL);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload();
  const r = await page.evaluate(() => ({ mode: window.UI.animMode(), set: window.UI.animSetting(), anim: document.documentElement.dataset.anim, k: window.UI.fxBaseK() }));
  expect(r).toEqual({ mode: 'off', set: 'off', anim: 'off', k: 0 });
  expect(errors).toEqual([]);
});

test('menu: Animations comes after Pop-ups; Fast is saved and survives a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(URL);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await startGame(page);
  await page.locator('#app [data-do=menu]').click();
  const labels = await page.locator('#layer label.fld').allTextContents();
  expect(labels.indexOf('Animations')).toBe(labels.indexOf('Pop-ups') + 1);
  await expect(page.locator('#layer [data-do=anim][data-v=off]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#layer [data-do=anim][data-v=fast]').click();
  await expect(page.locator('#layer [data-do=anim][data-v=fast]')).toHaveAttribute('aria-pressed', 'true');
  const r = await page.evaluate((k) => ({ saved: localStorage.getItem(k), k: window.UI.fxK(), anim: document.documentElement.dataset.anim,
    fxk: document.documentElement.style.getPropertyValue('--fx-k'), hit: window.UI.fxMs('hit', true) }), KEY);
  expect(r).toEqual({ saved: 'fast', k: 0.5, anim: 'fast', fxk: '0.5', hit: 450 });
  await page.reload();
  expect(await page.evaluate(() => window.UI.animSetting())).toBe('fast');
  expect(await page.evaluate(() => document.documentElement.dataset.anim)).toBe('fast');
  expect(errors).toEqual([]);
});

test('an unknown saved value falls back to the default', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate((k) => localStorage.setItem(k, 'zzz'), KEY);
  await page.reload();
  expect(await page.evaluate(() => [window.UI.animSetting(), window.UI.animSetting('bogus'), window.UI.fxMs('nope')])).toEqual(['off', 'off', 0]);
});

test('reduced motion forces Off; the target pulse and pop-up pop-in stop but stay visible', async ({ page }) => {
  const errors = watchErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(URL);
  await page.evaluate((k) => localStorage.setItem(k, 'normal'), KEY);
  await page.reload();
  expect(await page.evaluate(() => [window.UI.animSetting(), window.UI.animMode(), document.documentElement.dataset.anim])).toEqual(['normal', 'off', 'off']);

  await startGame(page);
  await page.evaluate(() => window.UI.menuSheet());
  await expect(page.locator('#layer .hint')).toContainText('reduced motion');
  await page.evaluate(() => window.UI.closeSheet());

  // Choose our Active (setup), then force a legal target on it.
  await page.evaluate(() => window.__bench.start('fx-set-1', 'bot'));
  await page.locator('#layer [data-do=pick]').first().click();
  await expect.poll(() => page.evaluate(() => !!window.__bench.st.g.players[window.__bench.st.viewer].active)).toBe(true);
  await page.evaluate(() => {
    window.UI.clearPopups(); window.UI.closeSheet();
    const st = window.__bench.st;
    window.UI.flow.pick('Test target', [st.g.players[st.viewer].active.uid], () => {});
  });
  const tile = page.locator('#app .tile.target').first();
  await expect(tile).toBeVisible();
  expect(await tile.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await tile.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none');
  await page.evaluate(() => window.UI.flow.cancelPick());

  // Force a pop-up.
  await page.evaluate(() => { window.UI.popQueue.push({ id: null, lines: ['Reduced motion test'], who: window.__bench.st.viewer }); window.UI.showPopups(); });
  const pop = page.locator('#popup .popup');
  await expect(pop).toBeVisible();
  expect(await pop.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(errors).toEqual([]);
});

test('UI.buzz vibrates only when animations are on', async ({ page }) => {
  await page.addInitScript(() => {
    window.__vib = [];
    Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: function (p) { window.__vib.push(p); return true; } });
  });
  await page.goto(URL);
  await page.evaluate((k) => localStorage.setItem(k, 'off'), KEY);
  expect(await page.evaluate(() => { window.UI.buzz([50]); return window.__vib.length; })).toBe(0);
  await page.evaluate(() => window.UI.animSetting('normal'));
  expect(await page.evaluate(() => { window.UI.buzz([50]); return window.__vib; })).toEqual([[50]]);
});
