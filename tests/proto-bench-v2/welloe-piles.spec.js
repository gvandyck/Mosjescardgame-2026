// Bench v2 battle: the deck and the Welloe pile (the discard pile) as real cards on the board (Gandalf, 24 Dec 2026).
// The numbers on the piles are the engine's own deck.length and discard.length after every action of a whole game
// (playing, discarding, paying, a Knock Out, drawing). The deck stack never shows a card's name. "You" is always the
// player at the bottom, in every way to play.
import { test, expect } from '@playwright/test';
import { DESK, URL, board, change } from './welloe-setup.js';

const pilesOnScreen = (page) => page.evaluate(() => {
  const n = (kind, p) => +document.querySelector('#app [data-pile="' + kind + '"][data-p="' + p + '"] .plab b').textContent;
  return [0, 1].map((p) => [n('deck', p), n('wel', p)]);
});

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('a whole game: after every action the piles show deck.length and discard.length', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      const seen = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
        window.__bench.anim('off');
        window.__bench.start('welloe-piles', 'bot');
        const read = () => [0, 1].map((p) => ['deck', 'wel'].map((kind) => { const el = document.querySelector('#app [data-pile="' + kind + '"][data-p="' + p + '"] .plab b'); return el ? +el.textContent : null; }));
        const seen = { actions: 0, drew: 0, discarded: 0, ko: 0, wrong: [], kinds: {} };
        for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
          const s = UI.st.g, st = UI.st;
          clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.closeSheet();
          const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
          if (!UI.dispatch(a) && a.type !== 'endTurn') UI.dispatch({ type: 'endTurn' });
          UI.clearPopups();   // after an attack the turn switch (the draw) shows once its pop-up is gone (25 Dec)
          const g = UI.st.g, want = g.players.map((pl) => [pl.deck.length, pl.discard.length]), got = read();
          if (g.phase !== 'over' && JSON.stringify(want) !== JSON.stringify(got)) seen.wrong.push({ i, a: a.type, want, got });
          seen.actions++; seen.kinds[a.type] = 1;
          g.players.forEach((pl, p) => {
            if (pl.deck.length < s.players[p].deck.length) seen.drew++;
            if (pl.discard.length > s.players[p].discard.length) seen.discarded++;
            if (pl.ko.length > s.players[p].ko.length) seen.ko++;
          });
        }
        seen.kinds = Object.keys(seen.kinds).sort();
        seen.over = UI.st.g.phase;
        return seen;
      });
      expect(seen.wrong).toEqual([]);
      expect(seen.over).toBe('over');
      expect(seen.drew).toBeGreaterThan(5);         // drawing
      expect(seen.discarded).toBeGreaterThan(5);    // playing, discarding, paying
      expect(seen.ko).toBeGreaterThan(0);           // a Knock Out
      for (const kind of ['attach', 'attack', 'bench', 'endTurn', 'play']) expect(seen.kinds).toContain(kind);
      expect(errors).toEqual([]);
    });

    test('the Welloe pile: the newest card on top, up to 2 older ones under it, a real button', async ({ page }) => {
      await board(page, { place: null, discard: [0, 0], hand: 5 });
      const pile = page.locator('#app [data-pile=wel][data-p="0"]');
      await expect(pile).toHaveAttribute('aria-label', 'Your Welloe pile, 0 cards');
      await expect(pile.locator('.tile.empty')).toHaveText('Welloe');
      expect(await pile.evaluate((el) => el.tagName)).toBe('BUTTON');
      for (const n of [1, 2, 3, 9]) {
        await change(page, (s, UI, n) => { const pl = s.players[0]; pl.discard = pl.discard.concat(pl.deck.splice(0, n - pl.discard.length)); }, n);
        const want = await page.evaluate(() => { const E = window.__bench.E, d = window.UI.st.g.players[0].discard; return { last: E.nm(d[d.length - 1]), ids: d.map((c) => c.id) }; });
        await expect(pile).toHaveAttribute('aria-label', 'Your Welloe pile, ' + n + ' card' + (n === 1 ? '' : 's') + ', last: ' + want.last);
        await expect(pile.locator('.plab')).toHaveText('Welloe ' + n);
        await expect(pile.locator('.pstk .mc')).toHaveCount(Math.min(3, n));
        const look = await pile.evaluate((el) => {
          const top = el.querySelector('.top'), cs = getComputedStyle(top), m = new DOMMatrix(cs.transform);
          return { turn: Math.round(Math.atan2(m.b, m.a) * 1800 / Math.PI) / 10, filter: cs.filter, under: Array.from(el.querySelectorAll('.un')).map((u) => getComputedStyle(u).filter) };
        });
        expect(look.turn).toBe(1.5);
        expect(look.filter).toBe('saturate(0.62) brightness(0.86)');
        look.under.forEach((f) => expect(f).toBe('brightness(0.42) saturate(0.5)'));
      }
    });

    test('the deck: card backs only, one layer per 5 cards, no card name anywhere', async ({ page }) => {
      await board(page, { place: 0, hand: 5 });
      const info = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, s = UI.st.g;
        return [0, 1].map((p) => {
          const el = document.querySelector('#app [data-pile=deck][data-p="' + p + '"]');
          return { n: s.players[p].deck.length, layers: el.querySelectorAll('.pstk i').length, label: el.getAttribute('aria-label'), text: el.textContent, html: el.outerHTML,
            names: s.players[p].deck.map((c) => E.nm(c)), ids: s.players[p].deck.map((c) => c.id), uids: s.players[p].deck.map((c) => String(c.uid)), back: getComputedStyle(el.querySelector('.pstk i')).backgroundImage };
        });
      });
      info.forEach((d, p) => {
        expect(d.layers).toBe(Math.max(1, Math.ceil(d.n / 5)));
        expect(d.label).toBe((p === 0 ? 'Your' : 'Their') + ' deck, ' + d.n + ' cards left');
        expect(d.text).toBe('Deck ' + d.n);
        expect(d.back).toContain('card-back.svg');
        d.names.concat(d.ids, d.uids.filter((u) => u.length > 2)).forEach((word) => expect(d.html).not.toContain(word));
      });
      /* an empty deck: the dashed slot with the word Deck and the number 0 */
      await change(page, (s) => { s.players.forEach((pl) => { pl.discard = pl.discard.concat(pl.deck.splice(0)); }); });
      for (const p of [0, 1]) {
        const deck = page.locator('#app [data-pile=deck][data-p="' + p + '"]');
        await expect(deck.locator('.tile.empty')).toHaveText('Deck');
        await expect(deck.locator('.plab')).toHaveText('Deck 0');
        expect(await deck.evaluate((el) => el.tagName)).toBe('DIV');
      }
    });

    test('"You" is the player at the bottom: Vs bot, a friend match, hot-seat, Auto battle and Bot vs Bot', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const desk = name.startsWith('desktop');
      const you = desk ? '.dpiles.you' : '.zone.you .fpiles', them = desk ? '.dpiles.them' : '.zone.them .fpiles';
      const ways = [
        ['Vs bot', { mode: 'bot' }, 0, true],
        ['hot-seat, player 2 holds the phone', { mode: 'hot', viewer: 1 }, 1, true],
        ['a friend match, you are player 2', { mode: 'live', viewer: 1 }, 1, true],
        ['Auto battle', { mode: 'watch', auto: true }, 0, true],
        ['Bot vs Bot', { mode: 'watch' }, 0, false]
      ];
      for (const [way, o, viewer, opens] of ways) {
        await board(page, { place: viewer, hand: 5, mode: o.mode === 'live' ? 'hot' : o.mode, viewer: o.viewer });
        await change(page, (s, UI, o) => {
          if (o.mode === 'live') { UI.st.mode = 'live'; UI.st.live = { look: {}, uid: '' }; }
          if (o.auto) UI.st.auto = { opp: {}, names: s.players.map((pl) => pl.name), decks: null };
          clearTimeout(UI.st.botTimer); UI.st.botTimer = null;
        }, o);
        const got = await page.evaluate(([you, them]) => {
          const q = (sel) => document.querySelector('#app ' + sel);
          return { you: [q(you + ' [data-pile=deck]').dataset.p, q(you + ' [data-pile=wel]').dataset.p], them: [q(them + ' [data-pile=deck]').dataset.p, q(them + ' [data-pile=wel]').dataset.p],
            labels: [q(you + ' [data-pile=deck]').getAttribute('aria-label'), q(you + ' [data-pile=wel]').getAttribute('aria-label'), q(them + ' [data-pile=deck]').getAttribute('aria-label'), q(them + ' [data-pile=wel]').getAttribute('aria-label')],
            yourDeck: q(you + ' [data-pile=deck]').tagName, theirDeck: q(them + ' [data-pile=deck]').tagName, place: !!q((you.includes('dpiles') ? '.dplace.you' : '.zone.you .fplace') + ' .dplacecard') };
        }, [you, them]);
        expect(got.you, way).toEqual([String(viewer), String(viewer)]);
        expect(got.them, way).toEqual([String(1 - viewer), String(1 - viewer)]);
        expect(got.labels.map((l) => l.split(' ')[0]), way).toEqual(['Your', 'Your', 'Their', 'Their']);
        expect(got.place, way + ': your Place on your side').toBe(true);
        expect(got.yourDeck, way).toBe(opens ? 'BUTTON' : 'DIV');     // your own deck opens; between two bots no deck is yours
        expect(got.theirDeck, way).toBe('DIV');                         // the other deck never opens
        await page.locator('#app ' + you + ' [data-pile=wel]').click();
        await expect(page.locator('#layer .panel.cg h2')).toHaveText('Welloe pile');
      }
      expect(errors).toEqual([]);
    });
  });
}
