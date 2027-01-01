// Bench v2 (Gandalf, 1 Jan 2027: "i wanna see the log/be able to click the popup away/open it back up t leave"):
// the Game over pop-up goes away with a click next to it, Esc or its Battle log button, and a Result button on the board brings it back.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs end-away
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = {
  desktop: { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false },
  phone: { viewport: { width: 412, height: 820 }, isMobile: true, hasTouch: true }
};

/* A real bot game, played to its end by the bot on both sides. */
async function finished(page, auto) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((auto) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('end-away', auto ? 'watch' : 'bot');
    let g = UI.st.g;
    for (let i = 0; i < 20000 && g.phase !== 'over'; i++) g = E.apply(g, B.next(g, E.actor(g)) || { type: 'endTurn' });
    clearTimeout(UI.st.botTimer); UI.clearPopups(); UI.clearFx(); UI.closeSheet();
    Object.assign(UI.st, { g, recorded: true, fxOverDone: true });
    if (auto) UI.st.auto = { names: ['Gandalf', 'Bot'], decks: UI.st.decksUsed };
    UI.render(); UI.tick();
  }, auto);
  await expect(page.locator('#layer .panel.end')).toBeVisible();
  return errors;
}

for (const [size, use] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ ...use, deviceScaleFactor: 1 });
    const end = (page) => page.locator('#layer .panel.end'), back = (page) => page.locator('#app [data-do=result]');
    const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '-' + size + '.png' }) : null);

    for (const auto of [false, true]) {
      test('a click next to it puts it away, Result brings the same one back' + (auto ? ' (Auto battle)' : ''), async ({ page }) => {
        const errors = await finished(page, auto);
        const text = await end(page).innerText();
        await shot(page, 'popup' + (auto ? '-auto' : ''));
        await page.mouse.click(8, 8);
        await expect(end(page)).toHaveCount(0);
        await expect(back(page)).toBeInViewport({ ratio: 1 });
        await expect(page.locator('#app [data-do=endTurn], #app [data-do=skip]')).toHaveCount(0);
        const box = await back(page).boundingBox();
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
        await shot(page, 'board' + (auto ? '-auto' : ''));
        await page.waitForTimeout(900);
        await expect(end(page)).toHaveCount(0);   // it stays away
        await back(page).click();
        expect(await end(page).innerText()).toBe(text);
        await end(page).getByRole('button', { name: 'Home' }).click();
        await expect(end(page)).toHaveCount(0);
        await page.waitForFunction(() => window.UI.st.g === null);   // really left
        expect(errors).toEqual([]);
      });
    }

    test('Battle log opens the log; closed again, the board and Result are there', async ({ page }) => {
      const errors = await finished(page);
      await end(page).getByRole('button', { name: 'Battle log' }).click();
      const log = page.locator(size === 'desktop' ? '#app .ddrawer' : '#layer .panel');
      await expect(log.locator('.log')).toContainText(await page.evaluate(() => window.UI.st.g.reason));
      await shot(page, 'log');
      await log.locator(size === 'desktop' ? '[data-do=logClose]' : '[data-do=close]').click();
      await expect(log).toHaveCount(0);
      await back(page).click();
      await expect(end(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(end(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('a stopped game put away can be looked at, not played on; a new game has End turn again', async ({ page }) => {
      await page.goto(URL);
      const r = await page.evaluate(() => {
        const UI = window.UI;
        window.__bench.start('end-stop', 'bot');
        clearTimeout(UI.st.botTimer); UI.clearPopups(); UI.clearFx(); UI.closeSheet();
        UI.showEnd(true);
        document.querySelector('#layer .scrim').click();
        const before = UI.st.g, done = UI.dispatch(window.MosjesBot.next(before, window.__bench.E.actor(before)) || { type: 'endTurn' });
        return { done, same: UI.st.g === before };
      });
      expect(r).toEqual({ done: false, same: true });
      await expect(back(page)).toBeVisible();
      await page.evaluate(() => window.__bench.start('end-new', 'bot'));
      await expect(back(page)).toHaveCount(0);
      await expect(page.locator('#app [data-do=endTurn]')).toHaveCount(1);
    });
  });
}
