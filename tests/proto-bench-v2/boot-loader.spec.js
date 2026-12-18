// Bench v2 start-up loader (Gandalf, 18 Dec 2026: "make this a bit nicer, while loading.. its off centre too lol").
// Firebase is held back (its requests never answer), so the page stays on the "Connecting…" loader.
// The loader must sit in the middle of the window on desktop and phone, and show the Obby mark.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs boot-loader
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html';   // no ?local: cloud mode, the real start-up
const SHOTS = process.env.SHOT_DIR;

for (const [w, h] of [[1920, 1080], [412, 820]]) {
  test('the loader is in the middle of the window at ' + w + 'x' + h, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 });
    const page = await ctx.newPage();
    await page.route(/gstatic\.com\/firebasejs/, () => { /* never answered: stuck on Connecting… */ });
    await page.goto(URL);
    const box = page.locator('#screen .boot-wait, #screen .cloud-wait').first();   // .cloud-wait = the old plain text
    await expect(box).toBeVisible();
    await expect(box).toContainText('Connecting');
    const r = await box.boundingBox();
    expect(Math.abs(r.x + r.width / 2 - w / 2)).toBeLessThan(4);
    expect(Math.abs(r.y + r.height / 2 - h / 2)).toBeLessThan(4);
    await expect(box.locator('img[src$="obby-mark.svg"]')).toBeVisible();
    if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/boot-loader-' + w + 'x' + h + '.png' }); }
    await ctx.close();
  });
}
