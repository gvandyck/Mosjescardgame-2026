/* Bench v2 desktop battle (docs/proto-bench-v2/BATTLE-FACE-OFF.md): the hand as a fan along the bottom edge.
   UI.fanSlot is pure maths (tests/proto-bench-v2/desk-fan.test.ts); UI.deskHand draws the cards with it. */
(function (UI, E) {
  'use strict';
  /* Bigger cards (Gandalf, 18 Dec: "make the card hand a bit bigger, it looks so teeny tiny"): 230 px resting (was 176),
     the step and arc scaled with it, the fan raised (sinks 24 px, was 44), at most 1000 px wide (rotated outer cards reach a little further) so it stays clear of
     "Your turn" bottom left and End turn bottom right. css/battle-desk.css: --hw, the lifted size and the nudge. */
  const FAN = UI.FAN = { STEP: 154, ROT: 7, ARC: 12, DROP: 24, CARD: 230, MAX_W: 1000 };
  const STEP = FAN.STEP, ROT = FAN.ROT, ARC = FAN.ARC, DROP = FAN.DROP, CARD = FAN.CARD, MAX_W = FAN.MAX_W;

  /* Card i of n: x offset from the centre (px), rotation (deg), how far it sinks below the bottom edge (px), z-index.
     Up to 6 cards the step is the full STEP; more cards shrink the whole fan (step, turn and arc together), so it never
     gets wider than MAX_W. */
  UI.fanSlot = function (i, n) {
    const step = n > 1 ? Math.min(STEP, (MAX_W - CARD) / (n - 1)) : STEP;
    const t = (i - (n - 1) / 2) * (step / STEP);
    const r = (v) => (v < 0 ? -1 : 1) * Math.round(Math.abs(v) * 100) / 100;   // the same both sides: an exact mirror
    return { x: r(t * STEP), rot: r(t * ROT), drop: r(DROP + t * t * ARC), z: i + 1 };
  };
  /* How wide the fan is, card edges included (px). */
  UI.fanWidth = (n) => (n ? UI.fanSlot(n - 1, n).x - UI.fanSlot(0, n).x + CARD : 0);

  UI.deskHand = function (s) {
    const v = UI.st.viewer, pl = s.players[v], n = pl.hand.length;
    if (!n) return '<section class="hand dhand" aria-label="Your hand"><p class="empty">No cards in hand</p></section>';
    const myTurn = E.inMain(s, v) && !UI.watching();
    return '<section class="hand dhand" aria-label="Your hand">' + pl.hand.map((c, i) => {
      const f = UI.fanSlot(i, n), ok = myTurn && E.playInfo(s, v, c).ok;
      return '<button class="handbtn dcard' + (myTurn && !ok ? ' dim' : '') + (UI.pileHeld(c.uid) ? ' coming' : '') + '" data-do="handCard" data-uid="' + UI.esc(c.uid) + '" data-holo=".6"' +
        ' aria-label="' + UI.esc(E.nm(c)) + (ok ? '' : myTurn ? ', can’t play now' : '') + '"' +
        ' style="--x:' + f.x + 'px;--r:' + f.rot + 'deg;--d:' + f.drop + 'px;z-index:' + f.z + '">' + UI.holoFace(c, 'var(--hw)') + '</button>';
    }).join('') + '</section>';
  };
})(window.UI = window.UI || {}, window.MosjesEngine);
