/* League try-out: the champion's belt (Gandalf, 1 Jan 2027: "like UFC, you get a belt, each defence (you stay champ) gives you an
   extra ruby in the belt"). S.belt = { i: the club that has it, rubies, old: who had it before }. A season won again = one defence. */
(function (G) {
  'use strict';
  const L = G.League;
  const FIRST = { i: 1, rubies: 0 };                     // in the try-out Coert won the season before
  const belt = (S) => S.belt || (S.belt = Object.assign({}, FIRST));
  /* Once, after the last evening. */
  function crown(S) {
    const b = belt(S), w = L.table(S)[0].i;
    if (S.crowned) return;
    S.crowned = true;
    S.belt = { i: w, rubies: w === b.i ? b.rubies + 1 : 0, old: b.i };
  }
  Object.assign(L, { belt, crown });
})(typeof window !== 'undefined' ? window : globalThis);
