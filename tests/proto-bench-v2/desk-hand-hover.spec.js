// Bench v2 desktop battle: the fanned hand's hover must be calm (Gandalf, 19 Dec: "too jittery").
// Sweep the mouse across the fan at a few heights; at every point hold still and watch which card is lifted.
// Jitter = the lifted card changes while the mouse is still, or the sweep goes back to an earlier card.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const HAND = ['gandoe-destroyer', 'energy-physical', 'dj-8020', 'energy-digital', 'kleine-taks', 'texas-pizza', 'energy-creative'];

async function setup(page) {
  await page.goto(URL);
  await page.evaluate((hand) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('desk-fan', 'bot');
    for (let i = 0; i < 600; i++) {
      const s = UI.st.g;
      if (s.turn >= 5 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.current === 0 && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    UI.st.g.players[0].hand = hand.map((id, i) => ({ uid: 'h' + i, id }));
    UI.clearPopups(); UI.closeSheet(); UI.render();
  }, HAND);
  await expect(page.locator('#app .dcard')).toHaveCount(HAND.length);
}

/* Which card is lifted right now (scaled up, straight): its index, or -1. */
const lifted = (page) => page.evaluate(() => [...document.querySelectorAll('#app .dcard')].findIndex((el) => {
  const m = getComputedStyle(el).transform.match(/matrix\(([^,]+),\s*([^,]+)/);
  return m && parseFloat(m[1]) > 1.1 && Math.abs(parseFloat(m[2])) < 0.02;
}));

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

    test('hover across the fan: one calm lift per point, no flicker, no going back', async ({ page }) => {
      await setup(page);
      const k = Math.min(w / 1920, h / 1080);
      const cards = page.locator('#app .dcard');
      const first = await cards.first().boundingBox(), last = await cards.last().boundingBox();
      const unstable = [], back = [];
      for (const up of [40, 150, 250]) {                       // stage px above the bottom edge
        const y = h - up * k;
        let prev = -1;
        for (let x = first.x + 6; x < last.x + last.width - 6; x += 14 * k) {
          await page.mouse.move(x, y, { steps: 2 });
          await page.waitForTimeout(260);                        // the lift has settled
          const seen = [];
          for (let i = 0; i < 5; i++) { seen.push(await lifted(page)); await page.waitForTimeout(40); }
          if (new Set(seen).size > 1) unstable.push({ x: Math.round(x), up, seen });
          const now = seen[seen.length - 1];
          if (now >= 0 && prev >= 0 && now < prev) back.push({ x: Math.round(x), up, from: prev, to: now });
          if (now >= 0) prev = now;
        }
      }
      expect(unstable).toEqual([]);
      expect(back).toEqual([]);
    });

    test('a lifted card stays lifted while the mouse moves over it, and leaving the hand drops it', async ({ page }) => {
      await setup(page);
      const k = Math.min(w / 1920, h / 1080);
      const c = await page.locator('#app .dcard').nth(3).boundingBox();
      await page.mouse.move(c.x + c.width / 2, h - 60 * k);
      await page.waitForTimeout(260);
      expect(await lifted(page)).toBe(3);
      for (const dy of [120, 220, 300]) {                        // up into the lifted card's picture
        await page.mouse.move(c.x + c.width / 2, h - dy * k, { steps: 4 });
        await page.waitForTimeout(120);
        expect(await lifted(page)).toBe(3);
      }
      await page.mouse.move(w / 2, h * 0.35, { steps: 4 });     // up over the board
      await page.waitForTimeout(260);
      expect(await lifted(page)).toBe(-1);
    });
  });
}
