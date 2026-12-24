/* Bench v2 engine: attacks of the Mosjes added 5 Dec 2026 (approved 6 Dec) (Aad, The Master Key).
   More of them: sets-attacks.js. Loads after attack.js. */
(function (E) {
  'use strict';

  E.ATTACK_EXTRA = {
    'Op Slot'(s, p) {
      const opp = s.players[E.other(p)];
      opp.noSnelleUntil = s.turn + 2;
      E.log(s, 'Op Slot: ' + opp.name + ' can’t play Snelle until the end of ' + s.players[p].name + '’s next turn.', { p });
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
