/* Bench v2 battle: the turn switches after the attack is finished (Gandalf, 25 Dec 2026: "wait till the happening is
   finished before pulling a card for the other player, so the turn switch needs delaying").
   The engine does an attack, the end of the turn and the next player's draw in one step. The board shows them as two:
   first the attack (hit, Knock Out, its pop-ups) on the board as it was before the switch, then the switch (end-of-turn
   effects, the draw, YOUR TURN / THEIR TURN). UI.st.g is always the real game; only what is drawn waits.
   UI.st.held = the board to show until then (E.apply hands it to UI.dispatch), or null. UI.tick (app.js) lets it go once the effects and pop-ups are done. */
(function (UI) {
  'use strict';
  const SWITCH = { type: 'turnSwitch' };

  /* Draw the held board. The swap is only for the time of the drawing. */
  UI.withHeld = function (draw) {
    const st = UI.st, real = st.g;
    if (st.held) st.g = st.held;
    try { draw(); } finally { st.g = real; }
  };

  /* The attack is finished: show the turn switch. */
  UI.releaseTurn = function () {
    const st = UI.st, from = st.held;
    st.held = null;
    UI.queuePopups(from, st.g, SWITCH, from.current);   // only a Knock Out or a win from an end-of-turn effect
    UI.queueFx(from, st.g, SWITCH, from.current);
    UI.render();
    UI.playFx();
    UI.tick();
  };

  /* Pop-ups thrown away (Skip to the result, a reload, a new game): nothing left to wait for. */
  UI.dropHeld = function () {
    if (!UI.st || !UI.st.held) return;
    UI.st.held = null;
    UI.render();
  };
})(window.UI);
