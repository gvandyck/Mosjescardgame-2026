/* Bench v2: supply (Gandalf, 7 Dec 2026: "a market that actually responds to players opening packs and selling/buying").
   How many copies of a card exist in a version (everyone's loose copies, slabs, cards at the grader, and what the Market
   or its traders hold), and what that does to the price: few = dearer, many = cheaper (config.supply).
   Pure: the numbers come in through `source`, set by the market service (js/market/supply-local.js / supply-fire.js).
   Without a source, or while it knows nothing yet, every factor is 1.
   MosjesSupply: key, countsOf(player), countsOfSlabs(slabs), merge(maps), source(), of(cardId, finish), factor(cardId, finish). */
(function (global) {
  'use strict';
  const key = (cardId, finish) => cardId + '|' + (finish || 'normal');
  const bump = (m, cardId, finish) => { const k = key(cardId, finish); m[k] = (m[k] || 0) + 1; };

  function countsOfSlabs(slabs, into) {
    const m = into || {};
    (slabs || []).forEach((s) => { if (s && s.cardId && !s.ruil) bump(m, s.cardId, s.finish || (s.holo ? 'holo' : 'normal')); });   // a Traded Slab is its own version
    return m;
  }
  /* The loose cards the Market holds (js/market/loose.js): they still exist. */
  function countsOfLoose(recs, into) {
    const m = into || {};
    (recs || []).forEach((r) => { const n = ((r && r.list) || []).length; if (n) { const k = key(r.cardId, r.finish); m[k] = (m[k] || 0) + n; } });
    return m;
  }
  /* Everything one player holds. A listed slab is still in their vault, so listings are never counted again. */
  function countsOf(p) {
    const m = {};
    const copies = (p && p.copies) || {};
    Object.keys(copies).forEach((id) => (copies[id] || []).forEach((c) => bump(m, id, c.finish)));
    countsOfSlabs(p && p.slabs, m);
    countsOfSlabs(((p && p.slabVault && p.slabVault.grading) || []).map((g) => g.slab), m);
    return m;
  }
  function merge(maps) {
    const out = {};
    // A player who has not opened the new version yet still counts under the foil's old name.
    maps.forEach((m) => Object.keys(m || {}).forEach((k) => { const n = m[k], to = k.replace(/\|vissa$/, '|wavey'); if (Number.isFinite(n) && n > 0) out[to] = (out[to] || 0) + Math.floor(n); }));
    return out;
  }

  const S = {
    key, countsOf, countsOfSlabs, countsOfLoose, merge,
    source: null,   // () → { 'cardId|finish': n } or null when nothing is known yet
    /* Copies that exist, or null when unknown. */
    of(cardId, finish) {
      const t = S.source && S.source();
      return t ? t[key(cardId, finish)] || 0 : null;
    },
    /* config.supply: rows [up to this many copies, factor]; the row with 0 is "more than that". */
    factor(cardId, finish) {
      const C = (global.MosjesMarketConfig || {}).supply;
      const n = C && C.on ? S.of(cardId, finish) : null;
      if (n == null) return 1;
      const rows = (!finish || finish === 'normal' ? C.normal : C.foil) || [];
      const row = rows.find((r) => r[0] === 0 || Math.max(1, n) <= r[0]);
      return row ? row[1] : 1;
    }
  };
  global.MosjesSupply = S;
})(typeof window !== 'undefined' ? window : globalThis);
