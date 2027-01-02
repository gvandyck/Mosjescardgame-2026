// Auto battle: the bot thinks ahead for both sides, also in Skip to the result (Gandalf, 2 Jan 2027: "make the bot play better in
// autobattle etc too right, both sides?"). The page keeps working, the button says it is busy, and leaving stops it.
import { test, expect } from '@playwright/test';
import { login } from './fx-helpers.js';

async function fight(page, size) {
  await page.setViewportSize(size);
  const errors = await login(page, 'Gandalf');
  await page.evaluate(async () => {
    window.__bench.anim('off');
    const B = window.MosjesBot, real = B.thinker;
    window.__thought = [0, 0];
    B.thinker = (s, p, how) => { window.__thought[p]++; return real(s, p, how); };
    window.MosjesAutoPlay.fight((await window.MosjesAutoPool.list()).opponents[0]);
  });
  return errors;
}

for (const size of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
  test(size.width + ' wide: Skip thinks for both decks and then shows the result', async ({ page }) => {
    const errors = await fight(page, size);
    await expect.poll(() => page.evaluate(() => window.__thought[0] + window.__thought[1])).toBeGreaterThan(0);   // the watched fight thinks too
    await page.evaluate(() => {
      window.__thought = [0, 0]; window.__gap = 0; window.__t0 = performance.now();
      let last = performance.now();
      const beat = () => { const t = performance.now(); window.__gap = Math.max(window.__gap, t - last); last = t; if (window.UI.st.g.phase !== 'over') setTimeout(beat, 0); else window.__ms = t - window.__t0; };
      beat();
    });
    const skip = page.locator('#app [data-do=skip]:visible');
    await skip.click();
    await expect(skip).toHaveText('Playing the fight…');
    await expect(skip).toBeDisabled();
    await page.waitForFunction(() => window.UI.st.g.phase === 'over' && window.__ms, null, { timeout: 20000 });
    const r = await page.evaluate(() => ({ thought: window.__thought, gap: window.__gap, ms: window.__ms, errors: window.UI.st.errors, moves: window.UI.st.actions.length }));
    console.log(size.width + ' wide: ' + Math.round(r.ms) + ' ms, longest pause ' + Math.round(r.gap) + ' ms, ' + r.moves + ' moves');
    expect(r.thought[0]).toBeGreaterThan(0);
    expect(r.thought[1]).toBeGreaterThan(0);
    expect(r.ms).toBeLessThan(9500);
    expect(r.gap).toBeLessThan(200);
    expect(r.errors).toEqual([]);
    await expect.poll(() => page.evaluate(() => window.UI.st.ended)).toBe(true);   // the result is on the screen
    expect(errors).toEqual([]);
  });
}

test('leaving during Skip stops it: nothing is paid and the next fight is a normal one', async ({ page }) => {
  const errors = await fight(page, { width: 1920, height: 1080 });
  await page.evaluate(() => { window.__g = window.UI.st.g; window.UI.skipToEnd(); window.UI.leaveGame(); });
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__g.phase)).not.toBe('over');
  await page.evaluate(async () => { window.MosjesAutoPlay.fight((await window.MosjesAutoPool.list()).opponents[0]); });
  await expect(page.locator('#app [data-do=skip]:visible')).toHaveText('Skip to the result');
  await expect(page.locator('#app [data-do=skip]:visible')).toBeEnabled();
  expect(errors).toEqual([]);
});
