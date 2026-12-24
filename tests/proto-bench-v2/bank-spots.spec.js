// Bench v2 desktop battle: a Mosje dragged to de Bank lands on the spot it is dropped on (Gandalf, 24 Dec 2026: "i should be
// able to put the mosje on the middle slot/right/left, now it always slots it on the most left one automatically").
// The rules know de Bank only as a list, so the spot is the table's own memory (js/ui/bank-spots.js) and changes nothing in
// the game: a Mosje keeps its spot, nothing slides over when a neighbour leaves, and the other player sees the same spot.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';
import { drag, middle, table, bank, game } from './drag-setup.js';

const MOSJES = ['gandoe-destroyer', 'dj-8020', 'alyssa-bulldozer'];
const spot = (page, i) => middle(page, '#app .dbench.you > :nth-child(' + (i + 1) + ')');

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + ' x ' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });

    test('a Mosje lands on the spot you drop it on: right, then left, then the middle', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { bench: [], hand: MOSJES });
      expect(await bank(page)).toEqual([null, null, null]);
      await drag(page, 'h0', await spot(page, 2), true);
      await expect(page.locator('#app .dbench.you .tile.empty.target')).toHaveCount(3);   // all three free spots light up
      await expect(page.locator('#app .dbench.you > :nth-child(3).over')).toHaveCount(1);
      await page.mouse.up();
      await expect.poll(() => bank(page)).toEqual([null, null, 'h0']);
      await drag(page, 'h1', await spot(page, 0));
      await expect.poll(() => bank(page)).toEqual(['h1', null, 'h0']);
      await drag(page, 'h2', await spot(page, 1));
      await expect.poll(() => bank(page)).toEqual(['h1', 'h2', 'h0']);
      /* The game itself only knows the order they came in: the rules did not change */
      expect((await game(page)).bench).toEqual(['h0', 'h1', 'h2']);
      await expect(page.locator('#layer .panel')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('1920 x 1080: the spot is kept', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });

  test('it stays there: drawn again, a neighbour leaves, a new one comes; nothing slides over', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await spot(page, 2));
    await drag(page, 'h1', await spot(page, 1));
    await expect.poll(() => bank(page)).toEqual([null, 'h1', 'h0']);
    await change(page, () => {});                                    // the board is drawn again
    expect(await bank(page)).toEqual([null, 'h1', 'h0']);
    await change(page, (s) => { s.players[0].bench.splice(0, 1); });   // the right one leaves de Bank (Knocked Out there)
    expect(await bank(page)).toEqual([null, 'h1', null]);
    /* A Mosje put down without a spot (a tap on the phone, the bot, a card) takes the first free one from the left */
    await page.evaluate(() => window.UI.flow.playHand('h2'));
    await expect.poll(() => bank(page)).toEqual(['h2', 'h1', null]);
  });

  test('let go next to the spots: the Mosje goes back to the hand', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await table(page, 600, 462));             // between the two rows
    await expect(page.locator('#app .ddrag')).toHaveCount(0);
    expect(await bank(page)).toEqual([null, null, null]);
    expect((await game(page)).hand).toEqual(['h0', 'h1', 'h2']);
  });

  test('a retreat: the Mosje that comes back takes the spot of the one that moved up', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await spot(page, 2));
    await drag(page, 'h1', await spot(page, 0));
    await change(page, (s) => { s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }, { uid: 'e2', id: 'energy-physical' }]; });
    expect(await page.evaluate(() => window.UI.dispatch({ type: 'retreat', target: 'h0', pay: ['e1', 'e2'] }))).toBe(true);
    await expect.poll(() => bank(page)).toEqual(['h1', null, 'a0']);
    expect((await game(page)).active).toBe('h0');
  });

  test('your Active is Knocked Out and one moves up: its spot stays empty', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await spot(page, 1));
    await drag(page, 'h1', await spot(page, 2));
    await change(page, (s) => { const pl = s.players[0]; pl.active = pl.bench.splice(0, 1)[0]; });   // as the engine's promote does
    expect(await bank(page)).toEqual([null, null, 'h1']);
  });

  test('the other player sees your Mosje on the same spot, and theirs fill from the left', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await spot(page, 2));
    await change(page, (s, UI) => { s.players[1].bench = [window.__bench.E.toPlay({ uid: 'x1', id: 'dj-8020' })]; });
    expect(await bank(page, 'them')).toEqual(['x1', null, null]);
    await change(page, (s, UI) => { UI.st.viewer = 1; });           // hot-seat: the other player holds the mouse
    expect(await bank(page, 'them')).toEqual([null, null, 'h0']);
    expect(await bank(page, 'you')).toEqual(['x1', null, null]);
  });

  test('a new game starts with an empty memory', async ({ page }) => {
    await board(page, { bench: [], hand: MOSJES });
    await drag(page, 'h0', await spot(page, 2));
    await expect.poll(() => bank(page)).toEqual([null, null, 'h0']);
    await board(page, { bench: ['gandoe-destroyer'], hand: MOSJES });   // a Mosje with a uid of its own, left spot
    expect(await bank(page)).toEqual(['b00', null, null]);
    await page.evaluate(() => { const UI = window.UI; window.__bench.start('again', 'hot'); const pl = UI.st.g.players[0]; pl.bench = [window.__bench.E.toPlay({ uid: 'h0', id: 'dj-8020' })]; UI.render(); });
    expect(await bank(page)).toEqual(['h0', null, null]);          // the same uid as before, but not the old game's spot
  });
});

test.describe('1920 x 1080: a game put back from its moves', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });

  /* A real game from a seed (no board made by hand), so its moves can be played again: the Replay line of a debug report,
     and a friend match that is opened again, both rebuild the board from the moves. */
  test('every Mosje is back on the spot it was dropped on', async ({ page }) => {
    await page.goto('/prototypes/bench-v2/index.html?local');
    const made = await page.evaluate(() => {
      const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
      window.__bench.anim('off');
      for (const seed of ['spots-1', 'spots-2', 'spots-3', 'spots-4', 'spots-5', 'spots-6']) {
        window.__bench.start(seed, 'hot');
        for (let i = 0; i < 60; i++) {
          const s = UI.st.g;
          if (s.phase === 'main' && !s.queue.length && !s.flow) break;
          UI.closeSheet();
          if (!UI.dispatch(B.next(s, E.actor(s)) || { type: 'endTurn' })) break;
        }
        const s = UI.st.g, p = s.current, mos = s.players[p].hand.filter((c) => E.def(c).kind === 'mosje');
        if (s.phase !== 'main' || mos.length < 2) continue;
        UI.st.viewer = p;
        UI.dispatch({ type: 'bench', uid: mos[0].uid, spot: 2 });
        UI.dispatch({ type: 'bench', uid: mos[1].uid, spot: 1 });
        UI.clearPopups(); UI.clearFx(); UI.closeSheet(); UI.render();
        return { seed, p, uids: [mos[0].uid, mos[1].uid], actions: UI.st.actions.slice(), decks: UI.st.decksUsed };
      }
      return null;
    });
    expect(made).not.toBeNull();
    expect(await bank(page)).toEqual([null, made.uids[1], made.uids[0]]);
    await page.evaluate((m) => {
      const UI = window.UI;
      window.__bench.replay({ seed: m.seed, mode: 'hot', limit: 0, actions: m.actions, decks: m.decks });
      UI.st.viewer = m.p; UI.clearPopups(); UI.clearFx(); UI.closeSheet(); UI.render();
    }, made);
    expect(await bank(page)).toEqual([null, made.uids[1], made.uids[0]]);
  });
});
