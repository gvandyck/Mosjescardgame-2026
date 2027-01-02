/* Bench v2 battle: the Place slot of one player. Both sides always have one, in the same spot; the card lies on the side
   of the player who played it (s.place.owner), the other slot stays an empty dashed slot. The effect works for both
   players, which the label says. A tap opens the card big (inspectPlace). The slot never changes size. */
(function (UI, E) {
  'use strict';
  UI.placeOwner = (s) => (s.place ? (s.place.owner === 0 || s.place.owner === 1 ? s.place.owner : UI.st.viewer) : null);

  /* A boost that drops (Eendjes Voeren) shows what it gives now. */
  const now = (s) => ((E.FRIEND_PLACE[s.place.id] || {}).less ? 'Now +' + E.placeBoost(s) : 'Both players');

  UI.placeSlot = function (s, p, cls) {
    const open = '<div class="pslot ' + cls + '" data-place="' + p + '">';
    if (UI.placeOwner(s) !== p) return open + '<div class="tile empty" style="--tw:var(--bw)">Place</div></div>';
    const who = p === UI.st.viewer ? 'Your' : 'Their';
    return open + '<button class="dplacecard" style="' + UI.tiltStyle(s.place.uid, 'place') + '" data-do="inspectPlace" aria-label="' + who + ' Place, works for both players: ' + UI.esc(E.def(s.place).name) + '">' +
      UI.card(s.place, 'var(--bw)') + '</button><p class="plab two" aria-hidden="true"><span>Place</span><small>' + now(s) + '</small></p></div>';
  };
})(window.UI, window.MosjesEngine);
