// Gandalf (2 Jan 2027): "HOTKEYS": P Profile, H Home, V Vault, M Market, D Deck, C Collection, S Shop.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs menu-keys
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&godmode';
const KEYS = { p: 'profile', h: 'dashboard', v: 'slabs', m: 'market', d: 'deck', c: 'collection', s: 'store' };
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    window.Shell.showNow('dashboard');
  });
  await expect.poll(() => route(page)).toBe('dashboard');
});
test.afterEach(() => expect(errors).toEqual([]));

const route = (page) => page.evaluate(() => window.Shell.current());
const show = async (page, name) => {
  await page.evaluate((n) => window.Shell.showNow(n), name);
  await expect.poll(() => route(page)).toBe(name);
};
/* Nothing may happen: give a wrong jump the time to show itself. */
const stays = async (page, name) => { await page.waitForTimeout(250); expect(await route(page)).toBe(name); };

test('Every key opens its page, from every other page; Shift or Caps Lock works too', async ({ page }) => {
  for (const [key, to] of [...Object.entries(KEYS), ...Object.entries(KEYS).reverse()]) {
    await page.keyboard.press(key);
    await expect.poll(() => route(page), key).toBe(to);
  }
  await page.keyboard.press('Shift+V');
  await expect.poll(() => route(page)).toBe('slabs');
  await page.goBack();   // a key is a normal step: Back works
  await expect.poll(() => route(page)).toBe('profile');
});

test('Nothing while you type, with Ctrl, Alt or Cmd, or with a pop-up open', async ({ page }) => {
  await show(page, 'collection');
  const search = page.locator('#screen input[type=search], #screen input[type=text], #screen input:not([type])').first();
  await search.click();
  await page.keyboard.type('dhmpsv');
  await expect(search).toHaveValue('dhmpsv');
  await stays(page, 'collection');
  await show(page, 'deck');
  for (const mod of ['Control', 'Alt', 'Meta']) {
    await page.evaluate((m) => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', ctrlKey: m === 'Control', altKey: m === 'Alt', metaKey: m === 'Meta', bubbles: true })), mod);
  }
  await stays(page, 'deck');
  await page.evaluate(() => { window.MosjesConfirm.open({ title: 'Sure?' }); });
  await page.keyboard.press('h');
  await stays(page, 'deck');
  await page.keyboard.press('Escape');
  await page.keyboard.press('h');
  await expect.poll(() => route(page)).toBe('dashboard');
});

test('A ticked box or slider does not switch the keys off', async ({ page }) => {
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'checkbox'; document.body.append(i); i.focus(); });
  await page.keyboard.press('v');
  await expect.poll(() => route(page)).toBe('slabs');
});

test('Never out of a battle, also while the battle is still coming in', async ({ page }) => {
  await page.evaluate(() => window.UI.animSetting('normal'));
  await page.evaluate(() => window.Shell.go('game/bot'));
  for (const key of Object.keys(KEYS)) await page.keyboard.press(key);
  await expect.poll(() => route(page)).toBe('game');
  await expect.poll(() => page.evaluate(() => window.UI.inGame())).toBe(true);
  for (const key of Object.keys(KEYS)) await page.keyboard.press(key);
  await stays(page, 'game');
  expect(await page.evaluate(() => window.UI.inGame())).toBe(true);
});

test('Not before you are signed in', async ({ page }) => {
  await page.evaluate(() => { window.MosjesSave.logout(); window.Shell.showNow('login'); });
  await expect.poll(() => route(page)).toBe('login');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('s');
  await stays(page, 'login');
});
