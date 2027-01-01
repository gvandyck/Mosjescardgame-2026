/* League try-out: one league match on the game's own battle board, as in Auto battle. The address says which match:
   board.html#{ seed, names, ids: [deck, deck], boosts, faces }. It tells the page around it 'ready', and 'done' at the end or on Skip. */
(function (G) {
  'use strict';
  const L = G.League, UI = G.UI, E = G.MosjesEngine, B = G.MosjesBot, M = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  const tell = (what) => G.parent.postMessage({ league: what, seed: M.seed, winner: UI.st.g && UI.st.g.winner, turn: UI.st.g && UI.st.g.turn }, '*');

  /* The same bonuses at the same moments as the quick result. */
  const newGame = E.newGame, next = B.next;
  E.newGame = (o) => L.deal(newGame(o), M.boosts);
  B.next = (s, p) => { L.power(s); return next(s, p); };

  E.deck.cards.forEach((c) => { if (c.art) c.art = 'cards/' + c.id + '.webp'; });
  UI.ART_BASE = '';
  UI.popWait = () => 'auto';                            // nobody has to tap: it plays by itself
  UI.skipToEnd = () => { clearTimeout(UI.st.botTimer); tell('done'); };
  UI.showEnd = () => tell('done');                      // the morning paper is the end screen here
  G.MosjesPics.faces = M.faces;
  UI.st.auto = { opp: {}, names: M.names.map((n) => (n === 'You' ? 'Your team' : n)), decks: M.ids.map(L.deck) };
  UI.st.mode = 'watch';
  UI.startGame(M.seed);
  tell('ready');
})(window);
