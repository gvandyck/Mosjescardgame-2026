/* Bench v2 engine: attacks of the Mosjes added 9 Dec 2026 (approved: docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md). Loads after attack-2.js.
   Damage maths for Wild Card, God Pack, Crescendo and FPS West's ability: damage.js and sets.js. */
(function (E) {
  'use strict';
  const draws = (s, p, n, from) => { const got = E.draw(s, p, n); E.log(s, from + ': ' + s.players[p].name + ' draws ' + got + '.', { p }); };

  Object.assign(E.ATTACK_EXTRA, {
    'Tot De Ochtend'(s, p, f, att) { if (E.putDamage(s, att, 10, p)) E.log(s, E.nm(att) + ' takes 10 damage from her own Tot De Ochtend.', { p }); },
    'Overhoren'(s, p) { draws(s, p, 1, 'Overhoren'); },
    'Pakje Openen'(s, p) { draws(s, p, 2, 'Pakje Openen'); },
    'Siësta'(s, p, f, att) { E.log(s, 'Siësta: ' + E.nm(att) + ' heals ' + E.heal(att, 20) + '.', { p }); },
    '¡Olé!'(s, p) {
      const def = s.players[E.other(p)].active;
      if (!def) return;
      def.oleOn = s.turn + 1;
      E.log(s, '¡Olé!: ' + E.nm(def) + ' can’t attack during ' + s.players[E.other(p)].name + '’s next turn.', { p });
    },
    'Flank'(s, p, f) {
      const bench = s.players[E.other(p)].bench, t = bench.find((m) => m.uid === f.target) || bench[0];
      if (t && E.putDamage(s, t, 10, p)) E.log(s, E.nm(t) + ' (de Bank) takes 10 damage.', { p });
    }
  });

  /* God Pack: show the top 3 cards (no dice, so no rerolls), a hit for each Mosje or Special Energy, then they go to the bottom. */
  E.revealTop = function (s, f, atk) {
    const pl = s.players[s.current], top = pl.deck.splice(0, 3);
    const hit = (c) => E.def(c).kind === 'mosje' || (E.def(c).kind === 'energy' && E.def(c).energy === 'special');
    f.fixedHits = top.filter(hit).length;
    pl.deck.push.apply(pl.deck, top);
    f.shown = top.map((c) => c.uid);
    E.log(s, atk.name + ' shows ' + (top.length ? top.map(E.full).join(' · ') : 'nothing (the deck is empty)') + ': ' + f.fixedHits + '× +20. They go to the bottom of the deck.', { p: s.current, big: true });
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
