// Bench v2: your menu under your picture and name in the top bar (Gandalf, 18 Dec 2026: "remove the settings and move them
// to the top Profile icon, like a simple menu"). Profile, Animations / Look / Sound, Sign out; none of it on the Profile page.
// Desktop: the top bar on every screen. Phone: the Lobby's top bar.
// Run: BENCH_PORT=5597 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs me-menu
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 820 }, true, '#dashboard'], ['desktop', { width: 1920, height: 1080 }, false, '#collection']];

async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000 }));
    localStorage.removeItem('mosjes.bench.theme');
  });
}
const chip = (page) => page.locator('.dash-top [data-me-menu]');
const menu = (page) => page.locator('#me-menu');

for (const [name, viewport, mobile, start] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('no settings on Profile; the chip opens a menu with Profile, settings and Sign out', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await page.goto(URL + '#profile');
      await expect(page.locator('.pf-hero')).toBeVisible();
      await expect(page.locator('#screen .profile-page').getByText(/^(Animations|Look|Sound)$/)).toHaveCount(0);
      await expect(page.locator('#screen .profile-page [data-do=anim], #screen .profile-page [data-do=theme], #screen .profile-page [data-do=sound]')).toHaveCount(0);

      await page.goto(URL + start);
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('.dash-top > [data-do=switch]')).toHaveCount(0);   // Sign out lives in the menu now
      await chip(page).click();
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(menu(page)).toBeVisible();
      await expect(page.locator('#me-menu .me-item').first()).toBeFocused();
      await expect(menu(page).locator('.me-set small')).toHaveText(['Animations', 'Look', 'Sound', 'Friends see my prices']);
      await expect(menu(page).getByRole('button', { name: 'Switch player' })).toBeVisible();
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/me-menu-' + name + '.png' });

      // Look → Light: applied at once, the menu stays open, and it is still Light after a reload.
      await menu(page).locator('[data-do=theme][data-v=light]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await expect(menu(page)).toBeVisible();
      await expect(menu(page).locator('[data-do=theme][data-v=light]')).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await chip(page).click();
      await expect(menu(page).locator('[data-do=theme][data-v=light]')).toHaveAttribute('aria-pressed', 'true');

      // Esc closes it and gives the focus back to the chip; a click outside closes it too.
      await page.keyboard.press('Escape');
      await expect(menu(page)).toHaveCount(0);
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(chip(page)).toBeFocused();
      await chip(page).click();
      // a click on the page outside it (the menu grew Friends + a prices row on 19 Dec: on a phone it reaches the bottom)
      await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await expect(menu(page)).toHaveCount(0);

      // Profile opens your profile and closes the menu.
      await chip(page).click();
      await menu(page).getByRole('link', { name: 'Profile' }).click();
      await expect(page).toHaveURL(/#profile$/);
      await expect(menu(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

// Animations and Sound keep their own saved setting (js/ui/fx-settings.js, js/app/sfx.js).
test('Animations and Sound from the menu are applied at once and kept', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 820 });
  await seed(page);
  await page.goto(URL + '#dashboard');
  await chip(page).click();
  for (const v of ['fast', 'off', 'normal']) {
    await menu(page).locator('[data-do=anim][data-v=' + v + ']').click();
    expect(await page.evaluate(() => [window.UI.animSetting(), document.documentElement.dataset.anim])).toEqual([v, v]);
  }
  await menu(page).locator('[data-do=anim][data-v=off]').click();
  await menu(page).locator('[data-do=sound][data-v=off]').click();
  await expect(menu(page).locator('[aria-pressed=true]')).toHaveCount(4);   // + Friends see my prices (19 Dec)
  await page.reload();
  await chip(page).click();
  await expect(menu(page).locator('[data-do=anim][data-v=off]')).toHaveAttribute('aria-pressed', 'true');
  await expect(menu(page).locator('[data-do=sound][data-v=off]')).toHaveAttribute('aria-pressed', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await chip(page).click();
  await expect(menu(page).locator('.me-set p')).toHaveText('Stays off: your device asks for reduced motion.');
});
