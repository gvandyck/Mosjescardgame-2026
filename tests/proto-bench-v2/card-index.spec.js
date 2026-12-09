// Bench v2: the admin's Card index (Gandalf, 7 Dec 2026: every card with its #number, a simple list).
// Run: BENCH_PORT=5577 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-index
// Who sees it online (the admin list): cloud/cloud.spec.js.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

async function lobby(page, godmode) {
  await page.goto(URL + (godmode ? '&godmode' : ''));
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#dashboard';
  });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the Lobby link opens every card by number, and search narrows the list', async ({ page }, info) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await lobby(page, true);
      await page.screenshot({ path: info.outputPath('lobby.png') });
      await page.locator('.dash-top .ci-link').click();
      await expect(page).toHaveURL(/#card-index$/);

      const cards = await page.evaluate(() => window.MOSJES_DECK.cards.map((c) => c.number).sort((a, b) => a - b));
      const rows = page.locator('.ci-list tbody tr');
      await expect(rows).toHaveCount(cards.length);
      expect(await rows.locator('.ci-no').allTextContents()).toEqual(cards.map((n) => '#' + String(n).padStart(3, '0')));
      await expect(rows.first()).toContainText('The Protector');   // card #001 since 7 Dec
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath('index.png') });

      await page.fill('.ci-search', 'iron tuk');
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(1);
      await expect(page.locator('.ci-list tbody tr:visible')).toContainText('#012');   // Michelle, Iron Tuk since the sets plan (9 Dec)
      await page.fill('.ci-search', 'zzzz');
      await expect(page.locator('.ci-empty')).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}

test('without admin there is no link, and the address goes back to the Lobby', async ({ page }) => {
  await lobby(page, false);
  await expect(page.locator('.ci-link')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#card-index'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await expect(page.locator('.ci-list')).toHaveCount(0);
});
