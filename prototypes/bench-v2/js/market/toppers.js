/* Bench v2: numbered 10s (Gandalf, 7 Dec 2026; every version since 8 Dec). Every grade 10 gets the next number for that card
   in that version: the first Normal 10 of a card is "No. 1", its first Holo 10 is "No. 1" too. There is no limit
   ("remove the 3 limit, drop rate decides it"). Which versions the computer never makes a 10 of is something else: config.toppers.
   The list of numbered slabs lives in the market (local world, or toppers/{cardId}_{finish} online); this file is the pure part.
   A Traded Slab is a Wavey 10 and takes its number from the card's Wavey list (Gandalf, 2 Jan 2027: a traded No. 1 is THE
   No. 1, so no pack gives it out again). From 9 Dec to 2 Jan it had a list of its own, {cardId}_ruil_vissa: that one is only
   read now. Its numbers stay taken: fill() copies it into the shared list as far as it reaches past it.
   MosjesToppers: numbered(slab), finishOf(slab), key(slab), oldKey(key), listOf(doc), fill(ids, old), next(ids, old),
   claim(ids, slabId), stamp(no), text(slab). */
(function (global) {
  'use strict';
  const T = {
    /* Does this slab get a number? Every 10, a Traded Slab (js/app/ruil.js) too. */
    numbered: (s) => !!(s && s.grade >= 10),
    /* A slab from before finishes had names only says `holo`. */
    finishOf: (s) => s.finish || (s.holo ? 'holo' : 'normal'),
    /* The list is stored under the foil's first name, so a number given out before the rename (7 Dec) stays taken.
       Players never see this. */
    stored: (finish) => (finish === 'wavey' ? 'vissa' : finish),
    key: (s) => s.cardId + '_' + T.stored(T.finishOf(s)),
    /* The Traded Slabs' list from before 2 Jan that belongs to this list; '' when it is no Wavey list. */
    oldKey: (key) => (/_vissa$/.test(key) && !/_ruil_vissa$/.test(key) ? key.replace(/_vissa$/, '_ruil_vissa') : ''),
    /* The online list. It is saved as `list`; `ids` is the field from when there was a limit. A tab from then finds no
       `ids`, and the rules refuse what it writes: it gives no number instead of turning a 10 into a 9.5. */
    listOf: (d) => (d && (d.list || d.ids)) || [],
    /* The shared list with ONE more entry of the old list (firestore.rules take one per write); null when it is long enough. */
    fill: (ids, old) => ((old || []).length > (ids || []).length ? (ids || []).concat([old[(ids || []).length]]) : null),
    /* The No. the next 10 gets. */
    next: (ids, old) => Math.max((ids || []).length, (old || []).length) + 1,
    /* ids = the slabs numbered so far, in order. Asking twice gives the same number. */
    claim(ids, slabId) {
      const list = (ids || []).slice(), at = list.indexOf(slabId);
      if (at >= 0) return { ids: list, no: at + 1 };
      list.push(slabId);
      return { ids: list, no: list.length };
    },
    /* What a slab keeps. `of` is never shown: it only keeps a tab from before the limit went (7 Dec) from printing "4/undefined". */
    stamp: (no) => ({ no, of: no }),
    /* "4"; '' for a slab without a number. */
    text: (s) => (s && s.topper && s.topper.no ? String(s.topper.no) : '')
  };
  global.MosjesToppers = T;
})(typeof window !== 'undefined' ? window : globalThis);
