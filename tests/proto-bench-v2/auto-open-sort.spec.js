// Gandalf, 26 Dec 2026: "add the sent to grader/sell etc like regular unpacking to the admins". A card tapped in the admin's
// auto opener opens "Look closer" with the Collection's own buttons: Grade, Express, Instant, Sell to the shop, Sell to players.
// Run: BENCH_PORT=5677 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs auto-open-sort
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&godmode';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

const me = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me();
  return { coins: p.coins, uids: Object.values(p.copies).flat().map((c) => c.uid), grading: p.slabVault.grading.map((g) => g.copy.uid), opened: p.stats.packsOpened };
});
const cards = (page) => page.locator('.ao-hit .ao-card');
const view = (page) => page.locator('.cond-zoom');
const toggle = (page) => page.locator('[data-do=toggle]');

/* Every pack ends in a Wavey Gym, so one step stops with five of them. */
async function stopped(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSinks.level.packEvery = 100000;
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 100000; p.slabVault = { grading: [] }; });
    const S = window.MosjesStore, roll = S.roll;
    S.roll = (id) => roll(id).map((c, i, l) => (i === l.length - 1 ? { id: 'gym', finish: 'wavey' } : Object.assign(c, { finish: 'normal' })));
    location.hash = '#auto-open';
  });
  await toggle(page).click();
  await expect(cards(page)).toHaveCount(5);
  await expect(toggle(page)).toBeEnabled();
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });

    test('grade one, sell one, and stay in the opener', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await stopped(page);
      const uid = (n) => cards(page).nth(n).getAttribute('data-uid');
      const [first, second] = [await uid(0), await uid(1)], before = await me(page);

      await cards(page).nth(0).click();
      await expect(view(page).locator('[data-speed=regular]')).toContainText('Grade');
      await expect(view(page).locator('[data-speed=express]')).toBeVisible();
      await expect(view(page).locator('[data-sell]')).toContainText('Sell for');
      await expect(view(page).locator('[data-list-raw]')).toHaveText('Sell to players');
      await expect(view(page).locator('[data-copy], .cc-strip, .cond-deck')).toHaveCount(0);   // this one card only
      const fits = await view(page).evaluate((v) => v.scrollHeight <= v.clientHeight && v.scrollWidth <= v.clientWidth);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-look.png' });
      expect(fits).toBe(true);   // card and buttons without scrolling
      await view(page).locator('[data-speed=regular]').click();
      await expect(view(page)).toHaveCount(0);
      await expect(page.locator('body')).toHaveAttribute('data-route', 'auto-open');
      await expect(cards(page).nth(0)).toContainText('Sent to grading');
      await expect(cards(page).nth(0)).toBeDisabled();
      await expect(page.locator('.ao-shelf [data-uid="' + first + '"]')).toBeDisabled();   // the shelf below says so too
      let now = await me(page);
      expect(now.grading).toEqual([first]);
      expect(now.uids).not.toContain(first);
      expect(now.coins).toBeLessThan(before.coins);

      await cards(page).nth(1).click();
      await view(page).locator('[data-sell]').click();
      await expect(page.locator('.mk-confirm h3')).toHaveText('Sell this card?');
      await page.keyboard.press('Escape');   // only the question closes
      await expect(page.locator('.mk-confirm')).toHaveCount(0);
      await expect(view(page)).toHaveCount(1);
      await view(page).locator('[data-sell]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(view(page)).toHaveCount(0);
      await expect(cards(page).nth(1)).toContainText('Sold');
      const coins = now.coins; now = await me(page);
      expect(now.uids).not.toContain(second);
      expect(now.uids.length).toBe(before.uids.length - 2);
      expect(now.coins).toBeGreaterThan(coins);
      await expect(page.locator('.app-head [data-k=coins]')).toHaveText(String(now.coins));
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-after.png' });

      await cards(page).nth(2).click();   // nothing is the third choice: close it and the card stays yours
      await view(page).locator('[data-zclose]').click();
      expect(await me(page)).toEqual(now);
      expect(errors).toEqual([]);
    });

    test('sell to players', async ({ page }) => {
      await stopped(page);
      const uid = await cards(page).nth(0).getAttribute('data-uid');
      await cards(page).nth(0).click();
      await view(page).locator('[data-list-raw]').click();
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(cards(page).nth(0)).toContainText('For sale');
      expect((await me(page)).uids).not.toContain(uid);
    });
  });
}

test('while you look at a card no packs are opened; closing it goes on', async ({ page }) => {
  await stopped(page);
  for (const f of ['confetti', 'wavey', 'dubbel']) await page.locator('[data-foil=' + f + ']').click();
  await toggle(page).click();
  await expect(page.locator('.ao-count')).toContainText('10 packs');
  await page.locator('.ao-shelf .ao-card').first().click();
  await expect(view(page)).toHaveCount(1);
  const n = (await me(page)).opened;
  await page.waitForTimeout(2500);
  expect((await me(page)).opened).toBe(n);
  await view(page).locator('[data-zclose]').click();
  await expect.poll(async () => (await me(page)).opened).toBeGreaterThan(n);
});
