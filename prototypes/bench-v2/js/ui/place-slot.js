/* Bench v2 battle: the Place slot of one player. Both players can have a Place on their own side (Gandalf, 2 Jan 2027);
   without one the slot stays an empty dashed slot. It works only for its own player. A tap opens the
   card big (inspectPlace). The slot never changes size. */
(function (UI, E) {
  'use strict';
  /* A boost that drops (Eendjes Voeren) shows what it gives now. */
  const now = (s, c) => ((E.FRIEND_PLACE[c.id] || {}).less ? '<small>Now +' + E.placeBoost(s, c) + '</small>' : '');

  UI.placeSlot = function (s, p, cls) {
    const c = E.placeOf(s, p), open = '<div class="pslot ' + cls + '" data-place="' + p + '">';
    if (!c) return open + '<div class="tile empty" style="--tw:var(--bw)">Place</div></div>';
    const who = p === UI.st.viewer ? 'Your' : 'Their';
    return open + '<button class="dplacecard" style="' + UI.tiltStyle(c.uid, 'place') + '" data-do="inspectPlace" data-p="' + p + '" aria-label="' + who + ' Place: ' + UI.esc(E.def(c).name) + '">' +
      UI.card(c, 'var(--bw)') + '</button><p class="plab' + (now(s, c) ? ' two' : '') + '" aria-hidden="true"><span>Place</span>' + now(s, c) + '</p></div>';
  };
})(window.UI, window.MosjesEngine);
