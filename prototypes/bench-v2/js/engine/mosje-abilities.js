/* Bench v2 engine: "Once during your turn" abilities printed on a Mosje (24 Dec 2026, the kits). E.mosjeAbility(id, a) adds one:
   a = { key, name (on the button), why(s, p, m) → why it is off, or '', run(s, p, m, f), after(s, p, m, f) }.
   run and after return true while they wait for a choice or dice; the answer comes to after (f.choice, f.dice).
   The button itself: sets-abilities.js (E.moreAbilities). Loads after it. What an ability does: effects-lib.js. */
(function (E) {
  'use strict';
  E.MOSJE_ABILITY = {};
  E.mosjeAbility = function (id, a) {
    E.MOSJE_ABILITY[id] = a;
    E.ABILITY_RUN[a.key] = function (s, p, info) {
      const m = E.findMos(s, info.uid).mos, f = { kind: 'ability', stage: 'chosen', p, key: a.key, card: { uid: m.uid, id: m.id } };
      m.abilityOn = s.turn;
      s.flow = f;
      if (!a.run(s, p, m, f)) s.flow = null;
    };
    E.ABILITY_AFTER[a.key] = function (s, f) { if (a.after(s, f.p, E.findMos(s, f.card.uid).mos, f)) f.stage = 'chosen'; };
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
