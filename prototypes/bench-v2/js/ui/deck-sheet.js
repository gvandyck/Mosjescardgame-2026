/* Bench v2 battle: your own deck, opened. The cards still in it, sorted by kind and name: never in draw order, so
   opening it tells you nothing about what you draw next. Only your own deck opens (UI.deckOpens in pile-deck.js).
   A tap on a card opens it big with the normal card sheet; Back returns here. */
(function (UI, E) {
  'use strict';
  const KINDS = ['mosje', 'piecie', 'snelle', 'place', 'energy'];
  const rank = (c) => { const i = KINDS.indexOf(E.def(c).kind); return i < 0 ? KINDS.length : i; };
  const full = (c) => E.full(c);

  /* The deck in the order the list shows it. The same cards always come out the same way, whatever the draw order. */
  UI.deckSorted = (s, p) => s.players[p].deck.slice().sort((a, b) => rank(a) - rank(b) || full(a).localeCompare(full(b)) || a.id.localeCompare(b.id) || String(a.uid).localeCompare(String(b.uid)));

  UI.deckSheet = function (scroll) {
    const s = UI.st.g, v = UI.st.viewer;
    if (!s || UI.st.pick || !UI.deckOpens(s, v)) return;
    const cards = UI.deckSorted(s, v);
    UI.cardGrid({
      title: 'Your deck', count: cards.length, cards, scroll,
      onCard: (uid, id) => {
        const at = document.querySelector('#layer .panel.cg').scrollTop;
        UI.readCard(id, () => UI.deckSheet(at), () => document.querySelector('#layer .cg-card[data-uid="' + CSS.escape(uid) + '"]'));
      }
    });
  };
})(window.UI, window.MosjesEngine);
