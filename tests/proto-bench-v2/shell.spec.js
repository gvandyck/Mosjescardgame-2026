// Bench v2 app shell (screen 1): Login, local save, hash router, the game as a route. Phone and desktop.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs shell
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function fresh(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.goto(URL + '#login');
  await page.reload();
  return errors;
}
const route = (page) => page.evaluate(() => window.Shell.current());
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
async function addPlayer(page, name) {
  await page.locator('#screen #name').fill(name);
  await page.locator('#screen .newplayer [type=submit]').click();
  // A new player picks a starter deck first (2 Dec).
  await expect.poll(() => route(page)).not.toBe('login').catch(() => {});
  if (await route(page) === 'starter') {
    await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
    await page.locator('#screen [data-do=yes]').click();
  }
}

test('Phone: first visit → Login → name → dashboard; reload skips Login; Switch player shows saved profiles', async ({ page }) => {
  const errors = await fresh(page);
  expect(await route(page)).toBe('login');
  await expect(page.locator('#screen h2')).toHaveText('What’s your name?');
  await expect(page.locator('#app')).toBeHidden();
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/login-phone-first.png' });

  await page.locator('#screen .newplayer [type=submit]').click();
  await expect(page.locator('#screen .err')).toHaveText('Type your name first.');

  await addPlayer(page, '  Gandalf   van  Dyck ');
  await expect.poll(() => route(page)).toBe('dashboard');
  await expect(page.locator('#screen .topbar')).toContainText('Gandalf van Dyck');
  await expect(page.locator('#screen .topbar .av')).toHaveText('G');

  await page.reload();
  await expect.poll(() => route(page)).toBe('dashboard');
  await expect(page.locator('#screen .dash-hero h2')).toHaveText('Hi, Gandalf van Dyck');

  await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
  await page.locator('#me-menu [data-me=out]').click();
  await expect.poll(() => route(page)).toBe('login');
  await expect(page.locator('#screen h2')).toHaveText('Who’s playing?');
  await expect(page.locator('#screen .profile')).toHaveCount(1);

  await addPlayer(page, 'gandalf VAN dyck');
  await expect(page.locator('#screen .err')).toContainText('already on this device');
  await addPlayer(page, 'Jeffrey');
  await expect.poll(() => route(page)).toBe('dashboard');
  await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
  await page.locator('#me-menu [data-me=out]').click();
  await expect(page.locator('#screen .profile')).toHaveCount(2);
  await expect(page.locator('#screen .profile').first()).toContainText('Jeffrey'); // last played first
  if (SHOTS) await page.screenshot({ path: SHOTS + '/login-phone.png' });
  for (const b of await page.locator('#screen .profile, #screen .btn, #screen input').all()) {
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await noSideScroll(page);

  await page.locator('#screen .profile', { hasText: 'Gandalf' }).click();
  await expect(page.locator('#screen .topbar')).toContainText('Gandalf van Dyck');
  // A logged-in player who opens #login lands on the dashboard.
  await page.goto(URL + '#login');
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(errors).toEqual([]);
});

test('Phone: dashboard → Vs bot opens the game; leaving it goes Home and Back does not return to a start screen', async ({ page }) => {
  const errors = await fresh(page);
  await addPlayer(page, 'Gandalf');

  // Start a real game, then leave from the menu: the bot stops and the board is gone.
  await page.locator('#screen [data-do=bot]').click();
  await expect(page.locator('#app .bar').first()).toBeVisible();
  await expect(page.locator('#screen')).toBeHidden();
  await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
  await page.locator('#app [data-me-menu]').click();
  await page.locator('#me-menu [data-me=leave]').click();
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(await page.evaluate(() => window.__bench.st.g)).toBeNull();
  await expect(page.locator('#app')).toBeHidden();
  await page.goBack();
  await expect.poll(() => route(page)).toBe('dashboard');
  await expect(page.locator('#layer .panel')).toHaveCount(0);
  // Unknown routes go home.
  await page.goto(URL + '#nope');
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(errors).toEqual([]);
});

test('Test hook: __bench.start from the Login screen still shows the game', async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => window.__bench.start('shell-1', 'hot'));
  expect(await route(page)).toBe('game');
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('#screen')).toBeHidden();
});

test('Shared save: me() fills the shared fields, changeMe() keeps them per player; placeholder routes load', async ({ page }) => {
  const errors = await fresh(page);
  await addPlayer(page, 'Gandalf');
  const r = await page.evaluate(() => {
    const S = window.MosjesSave, before = S.me();
    S.changeMe((p) => { p.coins += 50; p.collection['jeffrey-strongman'] = 2; });
    S.logout(); S.create('Jeffrey');
    const other = S.me();
    S.use(S.findByName('Gandalf').id);
    return { before, after: S.me(), other };
  });
  expect(r.before).toMatchObject({ coins: 500, packs: {}, slabs: [], stats: { games: 0, wins: 0, losses: 0 } });
  expect(r.after.coins).toBe(550);
  expect(r.after.collection).toEqual({ ...r.before.collection, 'jeffrey-strongman': 2 });   // the starter deck + the 2 added
  expect(r.other.coins).toBe(500);
  for (const name of ['collection', 'store', 'packs', 'slabs']) {
    await page.goto(URL + '#' + name);
    await expect.poll(() => route(page)).toBe(name);
    await (name === 'packs' ? page.locator('#screen .app-back') : page.locator('#app-nav a[href="#dashboard"]')).click();
    await expect.poll(() => route(page)).toBe(name === 'packs' ? 'store' : 'dashboard');   // Packs sits inside the Shop
  }
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  test('Login: hero left, panel right, fits without scrolling; dashboard and game work', async ({ page }) => {
    const errors = await fresh(page);
    const hero = await page.locator('#screen .login-hero').boundingBox(), panel = await page.locator('#screen .login-panel').boundingBox();
    expect(panel.x).toBeGreaterThan(hero.x + hero.width);
    await addPlayer(page, 'Gandalf');
    await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
    await page.locator('#me-menu [data-me=out]').click();
    await addPlayer(page, 'Jeffrey');
    await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
    await page.locator('#me-menu [data-me=out]').click();
    await expect(page.locator('#screen .profile')).toHaveCount(2);
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size).toEqual([1920, 1080]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/login-desktop.png' });
    await page.locator('#screen .profile').first().click();
    await expect.poll(() => route(page)).toBe('dashboard');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/dashboard-desktop.png' });
    await page.locator('#screen [data-do=bot]').click();
    await expect(page.locator('#app .bar').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
