// Bench v2 desktop battle: drag an Energy from the hand onto one of your Mosjes (Gandalf, 23 Dec).
// The same engine action and checks as the tap path (flows.js: playInfo 'attach', then dispatch 'attach').
// A drop that is not legal (the once-per-turn limit, a drop off your Mosjes) changes nothing and shows a short hint.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Your turn 5 vs the bot, your Active and one Bank Mosje, a hand of an Energy and a Mosje, no Energy attached this turn. */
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
    me.hand = [{ uid: 'h0', id: 'energy-physical' }, { uid: 'h1', id: 'gandoe-destroyer' }];
    window.__bench.E.mosjesOf(me).forEach((m) => { m.energyAttached = false; });
    UI.clearPopups(); UI.closeSheet(); UI.render();
  });
  await expect(page.locator('#app .dcard')).toHaveCount(2);
}
const state = (page) => page.evaluate(() => {
  const me = window.UI.st.g.players[0];
  return { hand: me.hand.map((c) => c.uid), mosjes: window.__bench.E.mosjesOf(me).map((m) => ({ uid: m.uid, energy: m.energy.map((c) => c.uid), attached: !!m.energyAttached })) };
});
const centre = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

    test('drag Energy from the hand onto your Mosje: it attaches, like the tap path', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await setup(page);
      const before = await state(page);
      const target = page.locator('#app .dbench.you [data-mos]').first();
      const targetUid = await target.getAttribute('data-mos');
      const from = await centre(page.locator('#app .dcard[data-uid="h0"]'));
      const to = await centre(target);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 8 });
      await expect(page.locator('#app .ddrag')).toBeVisible();
      await expect(page.locator('#app .tile.attach')).toHaveCount(2);   // both your Mosjes glow
      await expect(page.locator('#app .dact .tile.target, #app .dbench.you .tile.empty.target')).toHaveCount(0);
      await page.mouse.move(to.x, to.y, { steps: 6 });
      await expect(page.locator('#app .tile.attach.over')).toHaveCount(1);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/energy-drag-' + w + '.png' });
      await page.mouse.up();
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      const after = await state(page);
      expect(after.hand).toEqual(['h1']);
      const m = after.mosjes.find((x) => x.uid === targetUid);
      const was = before.mosjes.find((x) => x.uid === targetUid).energy;
      expect(m.energy).toEqual([...was, 'h0']);   // one more Energy on that Mosje, nowhere else
      expect(m.attached).toBe(true);
      expect(after.mosjes.filter((x) => x.uid !== targetUid)).toEqual(before.mosjes.filter((x) => x.uid !== targetUid));
      await expect(page.locator('#layer .panel')).toHaveCount(0);   // no pop-up after a drop
      expect(errors).toEqual([]);
    });

    test('an Energy dropped on the other side changes nothing and says why', async ({ page }) => {
      await setup(page);
      const before = await state(page);
      const from = await centre(page.locator('#app .dcard[data-uid="h0"]'));
      const to = await centre(page.locator('#app .dact.them [data-mos]').first());
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 10 });
      await page.mouse.up();
      expect(await state(page)).toEqual(before);
      await expect(page.locator('#toast')).toHaveText('Drop Energy on one of your Mosjes');
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      await expect(page.locator('#app .tile.attach')).toHaveCount(0);
    });

    test('once-per-turn Energy already used on every Mosje: no drag, a hint, nothing changes', async ({ page }) => {
      await setup(page);
      await page.evaluate(() => { window.__bench.E.mosjesOf(window.UI.st.g.players[0]).forEach((m) => { m.energyAttached = true; }); window.UI.render(); });
      const before = await state(page);
      const from = await centre(page.locator('#app .dcard[data-uid="h0"]'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(w / 2, h * 0.5, { steps: 8 });
      await expect(page.locator('#toast')).toHaveText('Every Mosje already has Energy this turn');
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      await page.mouse.up();
      expect(await state(page)).toEqual(before);
    });
  });
}
