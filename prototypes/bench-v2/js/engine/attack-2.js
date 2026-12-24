/* Bench v2 engine: attacks of the Mosjes added 5 Dec 2026 (approved 6 Dec) (Aad, The Master Key; Chris, Widestance).
   Each returns early after asking (E.ask); the extra flow steps below read the answer from f.choice. Loads after attack.js. */
(function (E) {
  'use strict';

  E.ATTACK_EXTRA = {
    'Sleuteltje Bijmaken'(s, p, f) { if (E.FX.toolFromDeck(s, p, f, 'Sleuteltje Bijmaken')) f.stage = 'keyTool'; },
    'Op Slot'(s, p) {
      const opp = s.players[E.other(p)];
      opp.noSnelleUntil = s.turn + 2;
      E.log(s, 'Op Slot: ' + opp.name + ' can’t play Snelle until the end of ' + s.players[p].name + '’s next turn.', { p });
    },
    'Stepchart (Widestance)'(s, p, f) {
      const n = s.players[p].deck.length;
      if (n < 2) { E.log(s, 'Stepchart: ' + (n ? 'only 1 card' : 'no cards') + ' left in the deck.', { p }); return; }
      if (E.FX.reorderTop(s, p, f, 'Stepchart', 'stepchart')) f.stage = 'stepNext';
    }
  };

  Object.assign(E.ATTACK_STEPS, {
    keyTool(s, f) { if (!E.FX.toolFromDeck(s, s.current, f, 'Sleuteltje Bijmaken')) f.stage = 'ko'; },
    stepNext(s, f) { if (!E.FX.reorderTop(s, s.current, f, 'Stepchart', 'stepchart')) f.stage = 'ko'; }
  });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
