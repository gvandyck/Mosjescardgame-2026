/* Bench v2 battle: the opened Welloe pile. All cards of one pile, newest first; two buttons switch between your pile
   and theirs (both players may see both). A tap on a card opens it big with the normal card sheet; Back returns here. */
(function (UI, E) {
  'use strict';
  /* "You" is the player at the bottom; a game between two bots has no "you". */
  const tabName = (s, p) => (p === UI.st.viewer && !(UI.watching() && !UI.st.auto) ? 'You' : s.players[p].name);

  UI.welloeSheet = function (p, scroll) {
    const s = UI.st.g, v = UI.st.viewer;
    if (!s || UI.st.pick) return;
    const tabs = [v, E.other(v)].map((q) => [q, tabName(s, q) + ' ' + UI.pileShown(s, q).length]);
    UI.cardGrid({
      title: 'Welloe pile', tabs, tab: p, scroll,
      cards: UI.pileShown(s, p).slice().reverse(),
      onTab: (q) => UI.welloeSheet(+q),
      onCard: (uid, id) => {
        const at = document.querySelector('#layer .panel.cg').scrollTop;
        UI.readCard(id, () => UI.welloeSheet(p, at), () => document.querySelector('#layer .cg-card[data-uid="' + CSS.escape(uid) + '"]'));
      }
    });
  };
})(window.UI, window.MosjesEngine);
