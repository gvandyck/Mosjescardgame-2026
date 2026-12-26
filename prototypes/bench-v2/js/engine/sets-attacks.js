/* Bench v2 engine: attacks of the Mosjes added 9 Dec 2026 (approved: docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md). Loads after attack-2.js.
   Damage maths for Wild Card, Crescendo and FPS West's ability: damage.js and sets.js. */
(function (E) {
  'use strict';
  const draws = E.FX.draw;

  Object.assign(E.ATTACK_EXTRA, {
    'Tot De Ochtend'(s, p, f, att) { if (E.putDamage(s, att, 10, p)) E.log(s, E.nm(att) + ' takes 10 damage from her own Tot De Ochtend.', { p }); },
    'Overhoren'(s, p) { draws(s, p, 1, 'Overhoren'); }
  });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
