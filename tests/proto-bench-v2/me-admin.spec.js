// Bench v2: Admin in your menu, under Settings (Gandalf, 26 Dec 2026: "just add these as a sub menu 'admin', same for the new
// changelist"): Card index, Battles and the Changelist (every release: full time stamp + what changed, in a scroll list). Owner only.
// Run: BENCH_PORT=5598 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs me-admin
import { test, expect } from '@playwright/test';
import { openAdmin } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const SHOTS = process.env.SHOT_DIR;
const LIST = [{ at: '2026-12-26T00:16:02Z', text: 'Coert (KasteLuck) & <b>friends</b> work from de Bank.' }]
  .concat(Array.from({ length: 60 }, (_, i) => ({ at: new Date(Date.UTC(2026, 11, 25, 20, 0) - i * 3600000).toISOString(), text: 'Change number ' + (i + 1) + ': slabs at Daggoe are much bigger, so you can read which card is No. 1.' })));

async function home(page, owner, answer) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/changelist\.json/, answer || ((r) => r.fulfill({ json: process.env.REAL_LIST ? JSON.parse(process.env.REAL_LIST) : LIST })));
  await page.goto(URL + (owner ? '&godmode' : ''));
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#dashboard';
  });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return errors;
}
const menu = (page) => page.locator('#me-menu');
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('Admin sits under Settings and holds Card index, Battles and Changelist; the top bar has none of them', async ({ page }) => {
      const errors = await home(page, true);
      await expect(page.locator('.dash-top')).not.toContainText(/Card index|Battles/);
      await page.locator('[data-me-menu]:visible').first().click();
      await expect(menu(page).locator('[data-me]')).toHaveText(['Nice or Ice', 'Settings', 'Admin', 'Switch player']);
      await shot(page, 'menu-' + name);
      await menu(page).locator('[data-me=admin]').click();
      await expect(menu(page).locator('.me-item')).toHaveText(['Admin', 'Card index', 'Battles', 'Changelist']);
      await shot(page, 'admin-' + name);
      await menu(page).getByRole('button', { name: 'Back to the menu' }).click();
      await expect(menu(page).locator('[data-me=admin]')).toBeFocused();
      await page.keyboard.press('Escape');
      for (const [row, route] of [['Card index', 'card-index'], ['Battles', 'battles']]) {
        await openAdmin(page, row);
        await expect(page.locator('body')).toHaveAttribute('data-route', route);
        await expect(menu(page)).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });

    test('Changelist: newest first, full time stamp in Dutch time, scrolls inside the menu', async ({ page }) => {
      const errors = await home(page, true);
      await openAdmin(page, 'Changelist');
      const log = menu(page).locator('.me-log');
      await expect(log.locator('li').first()).toBeVisible();
      await shot(page, 'changelist-' + name);
      if (process.env.REAL_LIST) return;
      await expect(log.locator('li')).toHaveCount(LIST.length);
      await expect(log.locator('time').first()).toHaveText('26 Dec 2026, 01:16');
      await expect(log.locator('p').first()).toHaveText('Coert (KasteLuck) & <b>friends</b> work from de Bank.');   // text, never markup
      const box = await menu(page).evaluate((m) => { const r = m.getBoundingClientRect(), l = m.querySelector('.me-log');
        return { inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, outer: m.scrollHeight <= m.clientHeight, inner: l.scrollHeight > l.clientHeight, wide: l.scrollWidth <= l.clientWidth }; });
      expect(box).toEqual({ inside: true, outer: true, inner: true, wide: true });
      await log.evaluate((l) => { l.scrollTop = l.scrollHeight; });
      await expect(log.locator('li').last()).toBeInViewport();
      await expect(menu(page).locator('.me-back')).toBeInViewport();
      await menu(page).getByRole('button', { name: 'Back to Admin' }).click();
      await expect(menu(page).locator('[data-me=changes]')).toBeFocused();
      expect(errors).toEqual([]);
    });
  });
}

test('the list can not be read: it says so, and opening it again tries again', async ({ page }) => {
  let down = true;
  await home(page, true, (r) => (down ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ json: LIST })));
  await openAdmin(page, 'Changelist');
  await expect(menu(page).locator('.me-log')).toHaveText('The list could not be loaded.');
  down = false;
  await menu(page).getByRole('button', { name: 'Back to Admin' }).click();
  await menu(page).locator('[data-me=changes]').click();
  await expect(menu(page).locator('.me-log li')).toHaveCount(LIST.length);
});

test('a friend has no Admin', async ({ page }) => {
  await home(page, false);
  await page.locator('[data-me-menu]:visible').first().click();
  await expect(menu(page).locator('[data-me]')).toHaveText(['Nice or Ice', 'Settings', 'Switch player']);
});

/* Gandalf, 31 Dec 2026: "show a small counter of firebase reads/writes ... in the profile-dropdown ... as plain simple texts". */
const USE = { at: Date.parse('2026-12-31T01:45:00Z'), today: { reads: 29104, writes: 20032, deletes: 7 }, free: { reads: 50000, writes: 20000, deletes: 20000 } };
const setUsage = (page, u) => page.evaluate((x) => window.MosjesMeAdmin.setUsage(x), u);
for (const [name, viewport, mobile] of SIZES) {
  test.describe('Firebase counter, ' + name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 });
    test('the menu shows the Firebase reads and writes of today as plain text, and new counts come in while it is open', async ({ page }) => {
      const errors = await home(page, true);
      await page.locator('[data-me-menu]:visible').first().click();
      const use = menu(page).locator('#me-usage');
      await expect(use).toBeEmpty();   // no counts yet: no line at all
      await setUsage(page, USE);
      await expect(use.locator('p')).toHaveText(['Firebase today 02:45', 'Reads 29.104 of 50.000 free', 'Writes 20.032 of 20.000 free']);
      await expect(use.locator('a, button')).toHaveCount(0);
      expect(await menu(page).evaluate((m) => m.getBoundingClientRect().bottom <= innerHeight && m.scrollHeight <= m.clientHeight && m.scrollWidth <= m.clientWidth)).toBe(true);
      await shot(page, 'usage-' + name);
      await setUsage(page, { ...USE, today: { reads: 30000, writes: 20100 } });
      await expect(use).toContainText('30.000 of 50.000 free');
      await page.keyboard.press('Escape');
      await page.locator('[data-me-menu]:visible').first().click();
      await expect(use).toContainText('20.100 of 20.000 free');   // still there the next time
      expect(errors).toEqual([]);
    });
  });
}

test('a friend never gets the Firebase counter', async ({ page }) => {
  await home(page, false);
  await setUsage(page, USE);
  await page.locator('[data-me-menu]:visible').first().click();
  await expect(menu(page).locator('[data-me=settings]')).toBeVisible();
  await expect(menu(page)).not.toContainText('Firebase');
});
