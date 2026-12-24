// Bench v2 battle: a Copy button on the log (Gandalf, 24 Dec 2026: "make the copy-log button a thing").
// It copies the whole log as plain text, oldest line first, whatever filter is on, and says "Copied" on the button itself.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function game(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('log-copy', 'bot');
    for (let i = 0; i < 600; i++) {
      const s = UI.st.g;
      if (s.turn >= 6 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (a.type === 'attack' || !UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });   // no attacks: the game must not end
    }
    UI.clearPopups(); UI.closeSheet(); UI.render();
  });
}
const wanted = (page) => page.evaluate(() => window.UI.st.g.log.map((l) => l.text).join('\n'));
const pasted = (page) => page.evaluate(() => navigator.clipboard.readText()).then((t) => t.replace(/\r\n/g, '\n'));

for (const [name, open, root, use] of [
  ['desktop', '#app .dlogtab', '#app .ddrawer', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }],
  ['phone', '#app [data-do=log]', '#layer .panel', {}]
]) {
  test.describe(name, () => {
    test.use({ ...use, permissions: ['clipboard-read', 'clipboard-write'] });

    test('Copy puts the whole log on the clipboard and says so', async ({ page }) => {
      await game(page);
      await page.locator(open).click();
      const box = page.locator(root), copy = box.locator('[data-do=copyLog]');
      await expect(copy).toHaveText('Copy');
      if (name === 'desktop') await box.locator('[data-do=logFilter][data-v=dmg]').click();   // a filter hides lines, it never shortens the copy
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-1.png' });
      const size = await copy.boundingBox();
      await copy.click();
      await expect(copy).toHaveText('Copied');
      expect((await copy.boundingBox()).width).toBeCloseTo(size.width, 0);   // nothing jumps
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-2.png' });
      const text = await wanted(page);
      expect(text.split('\n').length).toBeGreaterThan(10);
      expect(await pasted(page)).toBe(text);
      await expect(page.locator('#toast')).toBeHidden();
      await expect(box).toBeVisible();
      await expect(copy).toHaveText('Copy', { timeout: 5000 });
    });

    test('when the browser refuses to copy, the text is there to select by hand', async ({ page }) => {
      await game(page);
      await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); document.execCommand = () => false; });
      await page.locator(open).click();
      await page.locator(root + ' [data-do=copyLog]').click();
      await expect(page.locator('#layer textarea')).toHaveValue(await wanted(page));
    });
  });
}
