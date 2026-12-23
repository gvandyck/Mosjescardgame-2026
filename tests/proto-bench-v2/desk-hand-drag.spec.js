// Bench v2 desktop battle: drag a Mosje from the hand onto de Bank (Gandalf, 19 Dec).
// Letting go on an empty de Bank slot plays it (the same path as the pop-up's Play); anywhere else it goes back.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Your turn 5 vs the bot, one Mosje on de Bank (two empty slots), a hand of two Mosjes and an Energy. */
async function setup(page) {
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
    const me = UI.st.g.players[0];
    me.bench = me.bench.slice(0, 1);
    me.hand = [{ uid: 'h0', id: 'gandoe-destroyer' }, { uid: 'h1', id: 'energy-physical' }, { uid: 'h2', id: 'dj-8020' }];
    UI.clearPopups(); UI.closeSheet(); UI.render();
  });
  await expect(page.locator('#app .dcard')).toHaveCount(3);
}
const state = (page) => page.evaluate(() => { const me = window.UI.st.g.players[0]; return { hand: me.hand.map((c) => c.uid), bench: me.bench.map((m) => m.uid) }; });
const centre = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

    test('drag a Mosje onto an empty de Bank slot: it plays there, like Play in the pop-up', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await setup(page);
      const card = page.locator('#app .dcard[data-uid="h2"]');
      const from = await centre(card);
      const slot = page.locator('#app .dbench.you .tile.empty').first();
      const to = await centre(slot);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 8 });
      await expect(page.locator('#app .ddrag')).toBeVisible();
      await expect(page.locator('#app .dbench.you .tile.empty.target')).toHaveCount(2);   // the two empty slots light up
      await expect(page.locator('#app .dact .tile.target')).toHaveCount(0);
      await page.mouse.move(to.x, to.y, { steps: 6 });
      await expect(page.locator('#app .dbench.you .tile.empty.over')).toHaveCount(1);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/drag-' + w + '.png' });
      await page.mouse.up();
      await expect.poll(() => state(page)).toEqual({ hand: ['h0', 'h1'], bench: [expect.any(String), 'h2'] });
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      await expect(page.locator('#layer .panel')).toHaveCount(0);   // no pop-up
      expect(await page.evaluate(() => window.UI.st.g.log.some((l) => /DJ 80\/20.* on de Bank/.test(l.text)))).toBe(true);
      expect(errors).toEqual([]);
    });

    test('let go anywhere else: the card goes back to the hand and nothing is played', async ({ page }) => {
      await setup(page);
      const before = await state(page);
      const from = await centre(page.locator('#app .dcard[data-uid="h0"]'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(w / 2, h * 0.42, { steps: 10 });     // over the VS line, not a slot
      await page.mouse.up();
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      await expect(page.locator('#app .tile.target')).toHaveCount(0);
      expect(await state(page)).toEqual(before);
      await expect(page.locator('#layer .panel')).toHaveCount(0);
      await expect(page.locator('#app .dcard[data-uid="h0"]')).not.toHaveClass(/dragsrc/);
    });

    test('a dropped Energy off a Mosje does nothing; a plain click still opens the pop-up', async ({ page }) => {
      await setup(page);
      const before = await state(page);
      const e = await centre(page.locator('#app .dcard[data-uid="h1"]'));
      await page.mouse.move(e.x, e.y);
      await page.mouse.down();
      await page.mouse.move(w / 2, h * 0.3, { steps: 8 });
      await expect(page.locator('#app .ddrag')).toHaveCount(1);   // Energy drags now (desk-energy-drag.spec.js)
      await page.mouse.up();                                       // ...but the VS line is no Mosje: nothing changes, a hint
      expect(await state(page)).toEqual(before);
      await expect(page.locator('#toast')).toHaveText('Drop Energy on one of your Mosjes');
      await page.keyboard.press('Escape');
      const m = await centre(page.locator('#app .dcard[data-uid="h0"]'));
      await page.mouse.move(m.x, m.y);
      await page.waitForTimeout(250);
      await page.mouse.click(m.x, m.y);
      await expect(page.locator('#layer .panel')).toBeVisible();
    });
  });
}
