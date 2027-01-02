/* Bench v2: a low "No." is worth more (Gandalf, 26 Dec 2026: "the No1 being more pricey, but then the no1 breaks and no2
   gets a chance"). A 10's price goes up by its place among the numbers that are LEFT for that card in that foil:
   config.lowNo.place = [lowest number left, second, third]. The printed number never changes: No. 2 stays No. 2, it just
   takes the top price once No. 1 is gone. A number is gone only when its slab breaks (js/app/studio.js), never by selling.
   Broken numbers: { key: [no, …] }, key as in js/market/toppers.js. Local: the world's `broken`; online: market/broken.
   Pure; the list comes in through `source` (js/market/low-no-local.js, low-no-fire.js).
   An autograph on a No. 1 (the printed number, so there is one per card and foil) is worth config.lowNo.signed coins on top,
   after everything else, so Heat and the foil never multiply it (Gandalf, 29 Dec 2026). On any other slab it adds nothing.
   MosjesLowNo: place(slab), factor(slab), signed(slab), price(price without its No., slab) → its price in whole coins, add(broken, key, no) → the new list of that key, or null when it is in already. */
(function (global) {
  'use strict';
  const C = () => (global.MosjesMarketConfig || {}).lowNo;
  const Tp = () => global.MosjesToppers;
  const gone = (key) => { const all = L.source && L.source(); return (all && all[key]) || []; };
  const L = {
    source: null,   // () → { key: [no, …] } or null when nothing is known yet
    /* 1 = the lowest number left. 0 for a slab without a number, and for a Traded Slab (no Market price). */
    place(s) {
      const no = s && !s.ruil && Tp() && Tp().numbered(s) && s.topper ? +s.topper.no || 0 : 0;
      return no > 0 ? no - gone(Tp().key(s)).filter((n) => n < no).length : 0;
    },
    factor(s) {
      const c = C(), at = c && c.on ? L.place(s) : 0;
      return (at > 0 && c.place[at - 1]) || 1;
    },
    signed(s) {
      const c = C(), Ex = global.MosjesSlabExtras;
      if (!c || !c.on || !c.signed || !s || s.ruil || !s.signedBy || !Ex || !Tp() || !Tp().numbered(s)) return 0;
      return s.topper && +s.topper.no === 1 && Ex.read(s).signedBy ? c.signed : 0;
    },
    price: (plain, s) => Math.round(plain * L.factor(s)) + L.signed(s),
    add(broken, key, no) {
      const had = (broken && broken[key]) || [];
      return had.indexOf(no) >= 0 ? null : had.concat([no]);
    }
  };
  global.MosjesLowNo = L;
})(typeof window !== 'undefined' ? window : globalThis);
