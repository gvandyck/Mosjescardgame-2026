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

  /* Dubbel of Niks (Jeffrey, The Silent Gambler; Gandalf, 25 Dec 2026): 30, or roll: a hit doubles it, a miss makes it 0. Up to dice.double
     times, and before each roll you may stop. f.doubled = the hits so far, -1 = a miss. Only the printed 30 doubles; boosts go on top. */
  const attackOf = (s, f) => { const m = s.players[s.current].active, atk = E.def(m).attacks[f.index]; return { atk, dice: E.diceOf(m, atk) }; };
  E.askDouble = function (s, f) {
    f.stage = 'gamble'; f.goRoll = false;
    s.queue.push({ type: 'double', player: s.current });
  };
  /* a: { roll: true | false (stop, the damage as it is now) } */
  E.double = function (s, a) {
    s.queue.shift();
    s.flow.goRoll = !!a.roll;
    if (!a.roll) E.log(s, s.players[s.current].name + ' stops.', { p: s.current });
  };
  E.ATTACK_STEPS.gamble = function (s, f) {
    if (!f.goRoll) { f.stage = 'damage'; return; }
    const x = attackOf(s, f);
    f.stage = 'gambled';
    E.rollAttack(s, f, x.atk, x.dice);
  };
  E.ATTACK_STEPS.gambled = function (s, f) {
    f.doubled = E.hits(f) ? f.doubled + 1 : -1;
    if (f.doubled > 0 && f.doubled < attackOf(s, f).dice.double) E.askDouble(s, f); else f.stage = 'damage';
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
