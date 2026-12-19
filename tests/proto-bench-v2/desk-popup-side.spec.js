// Bench v2 desktop battle: the "happening" pop-ups (card played, moved up, attack ...) show on the RIGHT of the
// board, between the Actives and the LOG tab, so the board stays in view (Gandalf, 19 Dec, with a sketch).
// The phone keeps the centred pop-up.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function midGame(page) {
  await page.goto(URL);
  await page.evaluate(() => {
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
    UI.clearPopups(); UI.closeSheet(); UI.render();
  });
}
async function pop(page) {
  await page.evaluate(() => {
    const UI = window.UI, s = UI.st.g, m = s.players[1].active;
    UI.popQueue.push({ id: m.id, lines: ['Bot moves ' + window.__bench.E.nm(m) + ' up to Active.'], who: 1 });
    UI.showPopups();
  });
  await expect(page.locator('#popup .pcap')).toBeVisible();
  await page.waitForTimeout(250);
}
const rect = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
const apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    test('the pop-up sits right of the Actives, clear of End turn and the LOG tab; tap still skips', async ({ page }) => {
      await midGame(page);
      await pop(page);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/popup-side-' + w + '.png' });
      const card = await rect(page, '#popup .pcard'), cap = await rect(page, '#popup .pcap');
      const you = await rect(page, '#app .dact.you'), them = await rect(page, '#app .dact.them');
      const end = await rect(page, '#app .dend'), tab = await rect(page, '#app .dlogtab');
      for (const box of [card, cap]) {
        expect(box.l).toBeGreaterThan(Math.max(you.r, them.r));   // right of both Actives
        expect(apart(box, end)).toBe(true);
        expect(apart(box, tab)).toBe(true);
        expect(box.t).toBeGreaterThanOrEqual(0);
        expect(box.b).toBeLessThanOrEqual(h);
      }
      const dim = await page.evaluate(() => getComputedStyle(document.querySelector('#popup .popup')).backgroundColor);
      expect(+dim.match(/[\d.]+\)$/)[0].slice(0, -1)).toBeLessThan(0.3);   // the board stays in view (light dim)
      await page.locator('#popup .popup').click({ position: { x: 20, y: 20 } });
      await expect(page.locator('#popup .popup')).toHaveCount(0);
    });
  });
}

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the phone keeps the pop-up in the middle', async ({ page }) => {
    await midGame(page);
    await pop(page);
    const card = await rect(page, '#popup .pcard');
    expect(Math.abs((card.l + card.r) / 2 - 195)).toBeLessThan(4);
    await expect(page.locator('#popup .popup.side')).toHaveCount(0);
  });
});
