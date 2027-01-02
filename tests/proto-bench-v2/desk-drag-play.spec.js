// Bench v2 desktop battle: any card in your hand can be dragged onto the field to play it (Gandalf, 24 Dec 2026: "should be
// able to drag any card onto the field UI and play it. If it requires energy obviously it has to select a paying mosje,
// otherwise the play is cancelled"). Before this only Mosjes and Energy could be dragged; a Place or a Piecie needed its
// pop-up's Play button. A drop on the field is that same Play (UI.flow.playHand): same rules, same questions, same log.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';
import { drag, press, middle, table, game } from './drag-setup.js';

const FIELD = [600, 462];   // on the table between the two rows: no card lies there
const energy = (n, tag) => Array.from({ length: n }, (x, i) => ({ uid: tag + i, id: 'energy-physical' }));

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + ' x ' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });

    test('a Place: let go anywhere on the field and it is played; your Place spot lights up while you hold it', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: null, hand: ['gym', 'energy-physical'] });
      await drag(page, 'h0', await table(page, ...FIELD), true);
      await expect(page.locator('#app .ddrag')).toBeVisible();
      await expect(page.locator('#app .dplace.you .tile.empty.target')).toHaveCount(1);
      await expect(page.locator('#app .dbench.you .tile.target, #app .dplace.them .tile.target')).toHaveCount(0);
      await page.mouse.up();
      await expect.poll(() => game(page)).toMatchObject({ hand: ['h1'], place: ['h0', 0] });
      await expect(page.locator('#app .dplace.you .dplacecard')).toHaveCount(1);
      await expect(page.locator('#app .ddrag')).toHaveCount(0);
      await expect(page.locator('#layer .panel')).toHaveCount(0);   // no pop-up
      expect(errors).toEqual([]);
    });

    test('a Piecie that asks nothing: let go on the field and it is played', async ({ page }) => {
      await board(page, { place: null, hand: ['te-hard-gaan', 'energy-physical'] });
      await drag(page, 'h0', await table(page, ...FIELD));
      await expect.poll(() => game(page)).toMatchObject({ hand: ['h1'] });
      expect((await game(page)).welloe).toContain('h0');
      expect(await page.evaluate(() => window.UI.st.g.log.some((l) => /Te Hard Gaan/.test(l.text)))).toBe(true);
    });
  });
}

test.describe('1920 x 1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });
  const hurt = (s) => { s.players[0].active.damage = 50; s.players[0].bench[0].damage = 40; };

  test('a Piecie for one of your Mosjes: let go on that Mosje and it is the target', async ({ page }) => {
    await board(page, { place: null, hand: ['texas-pizza'] });
    await change(page, hurt);
    await drag(page, 'h0', await middle(page, '#app [data-mos="b00"]'), true);
    await expect(page.locator('#app .tile.attach')).toHaveCount(2);      // the two hurt Mosjes glow: the card may go there
    await expect(page.locator('#app [data-mos="b00"].attach.over')).toHaveCount(1);
    await page.mouse.up();
    await expect.poll(() => game(page)).toMatchObject({ hand: [] });
    expect(await page.evaluate(() => window.UI.st.g.players[0].bench[0].damage)).toBe(0);
    expect(await page.evaluate(() => window.UI.st.g.players[0].active.damage)).toBe(50);
    expect(await page.evaluate(() => !!window.UI.st.pick)).toBe(false);
  });

  test('…let go elsewhere on the field and the game asks which Mosje, as the pop-up\'s Play does; Cancel plays nothing', async ({ page }) => {
    await board(page, { place: null, hand: ['texas-pizza'] });
    await change(page, hurt);
    await drag(page, 'h0', await table(page, ...FIELD));
    await expect(page.locator('#app .tile.target')).toHaveCount(2);      // the normal question: pick one of the two
    expect((await game(page)).hand).toEqual(['h0']);
    await expect(page.locator('#app .dcard[data-uid="h0"]')).not.toHaveClass(/dragsrc/);
    await page.evaluate(() => window.UI.flow.cancelPick());
    expect((await game(page)).hand).toEqual(['h0']);
    await drag(page, 'h0', await table(page, ...FIELD));
    await page.waitForTimeout(450);                                     // the let-go's own click is swallowed for 0.4 s
    await page.locator('#app [data-mos="a0"]').click();
    await expect.poll(() => game(page)).toMatchObject({ hand: [] });
    expect(await page.evaluate(() => window.UI.st.g.players[0].active.damage)).toBe(0);
  });

  test('a card that costs Energy asks which Energy pays; Cancel means the card was not played', async ({ page }) => {
    await board(page, { place: null, hand: ['super-saiyan-mos'] });
    await change(page, (s) => { s.players[0].active.energy = [{ uid: 'ea', id: 'energy-physical' }]; s.players[0].bench[0].energy = [{ uid: 'eb', id: 'energy-physical' }]; });
    await drag(page, 'h0', await table(page, ...FIELD));
    await expect(page.locator('#layer .paylist .payrow')).toHaveCount(2);   // Energy on two Mosjes: you say which one pays
    await page.locator('#layer [data-do=no]').click();
    await expect(page.locator('#layer .paylist')).toHaveCount(0);
    expect(await game(page)).toMatchObject({ hand: ['h0'], welloe: expect.not.arrayContaining(['h0']) });
    await expect(page.locator('#app .dcard[data-uid="h0"]')).not.toHaveClass(/dragsrc/);   // back in the hand, not greyed out
    expect(await page.evaluate(() => window.UI.st.g.players[0].active.energy.length + window.UI.st.g.players[0].bench[0].energy.length)).toBe(2);
    /* Again, and now the Mosje on de Bank pays */
    await drag(page, 'h0', await table(page, ...FIELD));
    await page.locator('#layer .paypip[data-uid="eb"]').click();
    await page.locator('#layer [data-do=ok]').click();
    await expect.poll(() => game(page)).toMatchObject({ hand: [] });
    expect(await page.evaluate(() => [window.UI.st.g.players[0].active.energy.length, window.UI.st.g.players[0].bench[0].energy.length])).toEqual([1, 0]);
  });

  test('too little Energy, or a card for the other player\'s turn: a short reason and the card stays in the hand', async ({ page }) => {
    await board(page, { place: null, hand: ['super-saiyan-mos', 'bodyguard'] });
    const before = await game(page);
    for (const [uid, why] of [['h0', /Needs 1 attached Energy/], ['h1', /opponent/]]) {
      const to = await table(page, ...FIELD);
      await press(page, uid);
      await page.mouse.move(to.x, to.y, { steps: 8 });
      await expect(page.locator('#toast')).toHaveText(why);
      await expect(page.locator('#app .ddrag')).toHaveCount(0);       // nothing to drag
      await page.mouse.up();
      expect(await game(page)).toEqual(before);
      await expect(page.locator('#layer .panel')).toHaveCount(0);     // and the let-go is no click on the card
    }
  });

  test('let go on your hand, on the top bar or press Esc: back to the hand, nothing played', async ({ page }) => {
    await board(page, { place: null, hand: ['gym', 'te-hard-gaan', 'energy-physical'] });
    const before = await game(page);
    await drag(page, 'h0', await table(page, 960, 1000));             // over the hand
    await drag(page, 'h1', await table(page, 960, 40));               // the top bar is not the field
    await drag(page, 'h0', await table(page, ...FIELD), true);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator('#app .ddrag')).toHaveCount(0);
    expect(await game(page)).toEqual(before);
    await expect(page.locator('#app .tile.target')).toHaveCount(0);
  });

  test('a Place while their Place is in play: the reason and no drag', async ({ page }) => {
    await board(page, { place: 1, hand: ['gym'] });
    const to = await table(page, ...FIELD);
    await press(page, 'h0');
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await expect(page.locator('#toast')).toContainText('You can only replace your own Place');
    await expect(page.locator('#app .ddrag')).toHaveCount(0);
    await page.mouse.up();
    expect((await game(page)).place).toEqual(['pl', 1]);
  });

  test('a Place over your own (Gandalf, 2 Jan 2027): your Place lights up, let go and it is replaced', async ({ page }) => {
    await board(page, { place: 0, hand: ['gym'] });
    await drag(page, 'h0', await middle(page, '#app .dplace.you .dplacecard'), true);
    await expect(page.locator('#app .dplace.you .dplacecard.attach.over')).toHaveCount(1);
    if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/drag.png' }); }
    await page.mouse.up();
    await expect.poll(() => game(page)).toMatchObject({ hand: [], place: ['h0', 0] });
    expect((await game(page)).welloe).toContain('pl');
    await expect(page.locator('#app .dplacecard.attach')).toHaveCount(0);
  });

  test('a Place while Shhh, popo komt! is on: the reason, and nothing is played', async ({ page }) => {
    await board(page, { place: null, hand: ['gym'] });
    await change(page, (s) => { s.lasting = (s.lasting || []).concat([{ id: 'shhh-popo', p: 1, until: s.turn + 2 }]); });
    const to = await table(page, ...FIELD);
    await press(page, 'h0');
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await expect(page.locator('#toast')).toContainText('nobody can play a Place');
    await page.mouse.up();
    expect((await game(page)).place).toBeNull();
  });
});
