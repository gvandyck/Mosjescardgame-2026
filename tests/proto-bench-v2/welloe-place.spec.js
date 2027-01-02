// Bench v2 battle: the Place lies on the side of the player who played it (Gandalf, 24 Dec 2026).
// Both sides always have a Place slot; only one can be filled. The label says PLACE / BOTH PLAYERS: the card lies on one
// side but works for both. A new Place sends the old one to its OWNER'S Welloe pile; so does a destroyed Place.
// These go through the real engine (UI.dispatch), on the desktop board and on the phone board.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const SIDES = { desk: { you: '.dplace.you', them: '.dplace.them' }, phone: { you: '.zone.you .fplace', them: '.zone.them .fplace' } };
const game = (page) => page.evaluate(() => {
  const s = window.UI.st.g;
  return { place: s.place && { id: s.place.id, owner: s.place.owner }, discard: s.players.map((pl) => pl.discard.map((c) => c.uid)), hand: s.players[0].hand.map((c) => c.uid) };
});
/* Play a card from your hand through the real engine, paying what it costs with the bot's own choice of Energy. */
const play = (page, uid) => page.evaluate((uid) => {
  const UI = window.UI, E = window.__bench.E, B = window.MosjesBot, s = UI.st.g;
  const c = s.players[0].hand.find((x) => x.uid === uid), info = E.playInfo(s, 0, c);
  if (!info.ok) return info.reason || 'not playable';
  const want = (B.legalActions ? B.legalActions(s, 0) : []).find((a) => a.uid === uid);
  const ok = UI.dispatch(want || { type: info.kind === 'place' ? 'place' : 'play', uid });
  UI.clearPopups(); UI.closeSheet();
  return ok ? '' : 'refused';
}, uid);

for (const [name, use, sel] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }, SIDES.desk], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }, SIDES.phone]]) {
  test.describe(name, () => {
    test.use(use);

    test('your Place lies on your side, their Place on theirs; the other side shows the empty slot', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: 0, hand: 5 });
      for (const [owner, mine, other] of [[0, sel.you, sel.them], [1, sel.them, sel.you]]) {
        await change(page, (s, UI, owner) => { s.place = { uid: 'pl', id: 'arcade', owner }; }, owner);
        await expect(page.locator('#app .dplacecard')).toHaveCount(1);
        await expect(page.locator('#app ' + mine + ' .dplacecard')).toHaveCount(1);
        await expect(page.locator('#app ' + mine + ' .dplacecard')).toHaveAttribute('aria-label', (owner === 0 ? 'Your' : 'Their') + ' Place, works for both players: Arcade');
        await expect(page.locator('#app ' + mine + ' .plab')).toHaveText('PlaceBoth players');
        await expect(page.locator('#app ' + other + ' .tile.empty')).toHaveText('Place');
        await expect(page.locator('#app ' + other + ' .plab')).toHaveCount(0);
        /* the card is exactly as big as a de Bank slot */
        const size = await page.evaluate((mine) => {
          const card = document.querySelector('#app ' + mine + ' .dplacecard'), bank = document.querySelector('#app .tile.empty[style*="--bw"]');
          return [card.offsetWidth, card.offsetHeight, bank.offsetWidth, bank.offsetHeight];
        }, mine);
        expect(size.slice(0, 2)).toEqual(size.slice(2));
      }
      /* no Place: both slots empty */
      await change(page, (s) => { s.place = null; });
      await expect(page.locator('#app .dplacecard')).toHaveCount(0);
      await expect(page.locator('#app ' + sel.you + ' .tile.empty')).toHaveText('Place');
      await expect(page.locator('#app ' + sel.them + ' .tile.empty')).toHaveText('Place');
      expect(errors).toEqual([]);
    });

    test('one tap or click on the Place opens the card big', async ({ page }) => {
      await board(page, { place: 1, hand: 5 });
      await page.locator('#app ' + sel.them + ' .dplacecard').click();
      await expect(page.locator('#layer .panel')).toBeVisible();
      await expect(page.locator('#layer .panel')).toContainText('Arcade');
    });

    /* Only one Place at a time (Gandalf, 24 Dec; tests/proto-bench-v2/one-place.spec.js has the rule itself): a Place
       over theirs can't be played, so nothing on the board moves. Your own can be replaced (2 Jan 2027). */
    test('a Place over theirs is refused: the first stays on its owner\'s side and both Welloe piles keep their cards', async ({ page }) => {
      await board(page, { place: 1, hand: ['gym', 'energy-physical'], discard: [2, 3] });
      await change(page, (s) => { s.players[1].hand = []; });
      const before = await game(page);
      expect(await play(page, 'h0')).toBe('Arcade is your opponent’s. You can only replace your own Place');
      const after = await game(page);
      expect(after.place).toEqual({ id: 'arcade', owner: 1 });
      expect(after.discard).toEqual(before.discard);
      await expect(page.locator('#app ' + sel.them + ' .dplacecard')).toHaveCount(1);
      await expect(page.locator('#app ' + sel.you + ' .tile.empty')).toHaveText('Place');
      await expect(page.locator('#app [data-pile=wel][data-p="1"] .plab')).toHaveText('Welloe 3');
      await expect(page.locator('#app [data-pile=wel][data-p="0"] .plab')).toHaveText('Welloe 2');
    });

    test('a Place played on a table without one lands on your side', async ({ page }) => {
      await board(page, { place: null, hand: ['gym', 'energy-physical'], discard: [2, 3] });
      expect(await play(page, 'h0')).toBe('');
      expect((await game(page)).place).toEqual({ id: 'gym', owner: 0 });
      await expect(page.locator('#app ' + sel.you + ' .dplacecard')).toHaveAttribute('aria-label', 'Your Place, works for both players: Gym');
      await expect(page.locator('#app ' + sel.them + ' .tile.empty')).toHaveText('Place');
    });

    test('a destroyed Place goes to its owner\'s Welloe pile and both slots are empty', async ({ page }) => {
      await board(page, { place: 1, hand: ['slecht-gezet', 'energy-physical'], discard: [2, 3] });
      await change(page, (s) => { s.players[1].hand = []; });
      const before = await game(page);
      expect(await play(page, 'h0')).toBe('');
      const after = await game(page);
      expect(after.place).toBeNull();
      expect(after.discard[1]).toEqual(before.discard[1].concat(['pl']));
      expect(after.discard[0]).toEqual(before.discard[0].concat(['h0']));   // the card you played is in your own pile
      await expect(page.locator('#app .dplacecard')).toHaveCount(0);
      await expect(page.locator('#app ' + sel.you + ' .tile.empty')).toHaveText('Place');
      await expect(page.locator('#app ' + sel.them + ' .tile.empty')).toHaveText('Place');
      await expect(page.locator('#app [data-pile=wel][data-p="1"] .plab')).toHaveText('Welloe 4');
      await expect(page.locator('#app [data-pile=wel][data-p="0"] .plab')).toHaveText('Welloe 3');
    });
  });
}
