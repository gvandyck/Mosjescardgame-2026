/* Bench v2: numbered toppers (Gandalf, 7 Dec 2026: "Allebei": price follows how many exist AND numbered toppers).
   Per card at most config.toppers[finish] slabs of grade 10 in that version (Vissa 1, Confetti 3), stamped "1/1", "2/3"…
   The list of numbered slabs lives in the market (local world, or toppers/{cardId}_{finish} online); this file is the pure part.
   MosjesToppers: max(slab), key(slab), claim(ids, slabId, max), text(slab). */
(function (global) {
  'use strict';
  const T = {
    /* How many numbered slabs this slab's version has; 0 = this slab is no topper. */
    max(s) {
      const caps = (global.MosjesMarketConfig || {}).toppers || {};
      return s && s.grade >= 10 ? caps[s.finish] || 0 : 0;
    },
    key: (s) => s.cardId + '_' + s.finish,
    /* ids = the slabs numbered so far, in order. Asking twice gives the same number. no = null: every number is taken. */
    claim(ids, slabId, max) {
      const list = (ids || []).slice(), at = list.indexOf(slabId);
      if (at >= 0) return { ids: list, no: at + 1 };
      if (list.length >= max) return { ids: list, no: null };
      list.push(slabId);
      return { ids: list, no: list.length };
    },
    /* "1/1", "2/3"; '' for a slab without a number. */
    text: (s) => (s && s.topper && s.topper.no ? s.topper.no + '/' + s.topper.of : '')
  };
  global.MosjesToppers = T;
})(typeof window !== 'undefined' ? window : globalThis);
