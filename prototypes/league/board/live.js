/* League try-out: one league match on the game's own battle board, as in Auto battle. The address says which match:
   board.html#{ seed, names, ids: [deck, deck], swaps, boosts, styles, faces, mine, late }. late = how many seconds ago it began: you drop in at that moment. It tells the page around it 'ready', and 'done' at the end and 'skip' for the button. */
(function (G) {
  'use strict';
  const L = G.League, UI = G.UI, E = G.MosjesEngine, B = G.MosjesBot, M = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  const tell = (what) => G.parent.postMessage({ league: what, seed: M.seed, winner: UI.st.g && UI.st.g.winner, turn: UI.st.g && UI.st.g.turn }, '*');

  /* The same bonuses at the same moments as the quick result. */
  const newGame = E.newGame;
  E.newGame = (o) => L.deal(newGame(o), M.boosts);
  B.next = (s, p) => { L.power(s); return L.next(s, p); };
  B.thinker = (s, p) => ({ more: () => true, move: () => B.next(s, p) });   // the quick result was played by the quick bot, so this is too
  L.play(M.styles);

  E.deck.cards.forEach((c) => { if (c.art) c.art = 'cards/' + c.id + '.webp'; });
  UI.ART_BASE = '';
  UI.popWait = () => 'auto';                            // nobody has to tap: it plays by itself
  UI.skipToEnd = () => { clearTimeout(UI.st.botTimer); tell('skip'); };
  UI.showEnd = () => tell('done');                      // the morning paper is the end screen here
  G.MosjesPics.faces = M.faces;
  UI.st.auto = { opp: {}, names: M.names.map((n) => (n === 'You' ? 'Your team' : n)), decks: [L.tuned(M.ids[0], M.swaps), L.deck(M.ids[1])] };
  UI.st.mode = 'watch';
  if (!M.mine) UI.fxOver = (s) => (s.winner === null || UI.animMode() === 'off' ? false : (UI.fxRun([{ kind: 'win', name: s.players[s.winner].name, coins: 0, packs: 0, showName: true }]), true));
  UI.startGame(M.seed);
  /* Dropping in: the moves until now are played at once. A move with its card on the screen takes about 3.4 seconds, the rest about 1. */
  if (M.late > 0) {
    clearTimeout(UI.st.botTimer); UI.st.botTimer = null; UI.clearPopups(); UI.clearFx();
    let s = UI.st.g;
    for (let t = 0; t < M.late && s.phase !== 'over';) {
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      try { s = E.apply(s, a); } catch (e) { s = E.apply(s, { type: 'endTurn' }); }
      t += ['play', 'attach', 'attack', 'ability', 'place', 'bench', 'retreat'].includes(a.type) ? 3.4 : 1;
    }
    UI.st.g = s; UI.render(); UI.tick();
  }
  tell('ready');
})(window);
