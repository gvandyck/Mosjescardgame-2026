// Bench v2: both players can have a Place on their own side (Gandalf, 2 Jan 2027: "each player can place a PLace card on
// their own side"), and it works only for them ("Own side only"). Through the real board.
// SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';
const SHOTS = process.env.SHOT_DIR || '';

async function board(page, mine, theirs, active = 'jeffrey-strongman', hand = 'gym') {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(([mine, theirs, active, hand]) => {
    const b = window.__bench, E = b.E;
    b.start('two-places', 'hot');
    const s = b.st.g, en = (n) => [0, 1, 2].map((i) => ({ uid: n + i, id: 'energy-physical' }));
    Object.assign(s, { queue: [], phase: 'main', turn: 3, current: 0, places: [mine && { uid: 'pa', id: mine, owner: 0 }, theirs && { uid: 'pb', id: theirs, owner: 1 }] });
    s.players[0].active = Object.assign(E.toPlay({ uid: 'm1', id: active }), { energy: en('e') }); s.players[0].bench = [];
    s.players[1].active = E.toPlay({ uid: 'm2', id: 'cless-grinder' });
    s.players[0].hand = [{ uid: 'h1', id: hand }];
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  }, [mine, theirs, active, hand]);
}
const places = (page) => page.evaluate(() => [0, 1].map((p) => { const c = window.MosjesEngine.placeOf(window.UI.st.g, p); return c && c.id; }));
const gone = (page, p) => page.evaluate((p) => window.UI.st.g.players[p].discard.map((c) => c.id), p);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
const open = (page) => page.evaluate(() => window.UI.inspectHand('h1'));
const card = (p) => '#app [data-place="' + p + '"] .dplacecard';

for (const [name, width, height] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(name, () => {
    test.beforeEach(({ page }) => page.setViewportSize({ width, height }));
    test('yours lands on your side, theirs stays, and both open', async ({ page }) => {
      await board(page, null, 'perron');
      await open(page);
      await expect(page.locator('#layer [data-do=play]')).toHaveText('Play Place');
      await page.locator('#layer [data-do=play]').click();
      await expect.poll(() => places(page)).toEqual(['gym', 'perron']);
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.clearFx(); window.UI.render(); });
      await expect(page.locator(card(0))).toHaveAttribute('aria-label', 'Your Place: Gym');
      await expect(page.locator(card(1))).toHaveAttribute('aria-label', 'Their Place: Perron');
      await shot(page, name + '-both');
      for (const [p, title] of [[1, 'Perron'], [0, 'Gym']]) {
        await page.locator(card(p)).click();
        await expect(page.locator('#layer .panel')).toContainText(title);
        await expect(page.locator('#layer .panel')).not.toContainText('shared', { ignoreCase: true });   // the card's type line was "Place · shared"
        await page.locator('#layer [data-do=back]').click();
        await expect(page.locator('#layer .panel')).toHaveCount(0);
      }
    });
    test('over your own: the button names the one it replaces', async ({ page }) => {
      await board(page, 'arcade', 'perron');
      await open(page);
      await expect(page.locator('#layer [data-do=play]')).toHaveText('Replace Arcade');
      await page.locator('#layer [data-do=play]').click();
      await expect.poll(() => places(page)).toEqual(['gym', 'perron']);
      expect(await gone(page, 0)).toContain('arcade');
    });
    test('Ming, The Natural: the button says what it destroys', async ({ page }) => {
      await board(page, 'arcade', 'perron', 'ming-natural');
      await open(page);
      const btn = page.locator('#layer [data-do=play]');
      await expect(btn).toHaveText('Replace Arcade · destroy Perron');
      const box = await btn.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await shot(page, name + '-ming');
      await btn.click();
      await expect.poll(() => places(page)).toEqual(['gym', null]);
      expect(await gone(page, 1)).toContain('perron');
    });
    test('Slecht Gezet with only your own Place: the pop-up says why not', async ({ page }) => {
      await board(page, 'arcade', null, 'jeffrey-strongman', 'slecht-gezet');
      await open(page);
      await expect(page.locator('#layer .why')).toHaveText('Your opponent has no Place in play');
    });
    test('two Gyms: the Mosje pop-up lists only your own', async ({ page }) => {
      await board(page, 'gym', 'gym');
      await page.evaluate(() => window.UI.inspectMos('m1'));
      await expect(page.locator('#layer').getByText('Attacks do +30')).toHaveCount(1);
      await shot(page, name + '-two-gyms');
    });
  });
}
