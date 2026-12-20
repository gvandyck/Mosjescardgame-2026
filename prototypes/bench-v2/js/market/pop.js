/* Bench v2: the population report (Gandalf, 20 Dec 2026, like PSA's "Population" tab): how many slabs of a card exist across
   all players, per grade, per version. One running tally: online the document market/pop, locally the world's `pop`.
   Shape: { cards: { cardId: { version: { grade: count } } }, upTo }. version = the finish ('normal', 'holo', 'wavey', 'confetti',
   'dubbel'), with '_ruil' after it for a Traded Slab (its own version, js/market/toppers.js). grade = '10', '9.5', …
   upTo: the cert number up to which the one-time recount (tools/count-pop.cjs) counted every slab; a slab with that cert or
   lower is in the tally already and never counted again.
   When a slab is counted: your own grading when you REVEAL it (counting when you send would spoil the grade), and a slab the
   Market makes (F.mint / W.mint) when it is made.
   MosjesPop: version(slab), counts(slab) → whether it still needs counting, added(entry, slab), of(cards, cardId, version?). */
(function (global) {
  'use strict';
  const finishOf = (s) => { const f = s.finish || (s.holo ? 'holo' : 'normal'); return f === 'vissa' ? 'wavey' : f; };
  const P = {
    version: (s) => finishOf(s) + (s.ruil ? '_ruil' : ''),
    grade: (g) => String(Math.round((+g || 0) * 2) / 2),
    /* Does this slab still go on the tally? */
    counts: (doc, s) => !!(s && s.cardId && +s.grade > 0) && !(doc && doc.upTo && s.cert && s.cert <= doc.upTo),
    /* One card's entry with this slab added (a new object; the old one is not touched). */
    added(entry, s) {
      const out = {}, v = P.version(s), g = P.grade(s.grade);
      Object.keys(entry || {}).forEach((k) => { out[k] = Object.assign({}, entry[k]); });
      const row = out[v] || (out[v] = {});
      row[g] = (row[g] || 0) + 1;
      return out;
    },
    /* The report for one card: all versions together, or one version.
       { total, tens, rows: [{ grade, n }] highest first, higher(grade) = how many are graded higher }. */
    of(cards, cardId, version) {
      const entry = (cards && cards[cardId]) || {}, by = {};
      Object.keys(entry).filter((k) => !version || k === version).forEach((k) => {
        Object.keys(entry[k] || {}).forEach((g) => { const n = +entry[k][g] || 0; if (n > 0) by[g] = (by[g] || 0) + n; });
      });
      const rows = Object.keys(by).map((g) => ({ grade: +g, n: by[g] })).sort((a, b) => b.grade - a.grade);
      const total = rows.reduce((t, r) => t + r.n, 0);
      return { total, tens: by['10'] || 0, rows, higher: (grade) => rows.filter((r) => r.grade > +grade).reduce((t, r) => t + r.n, 0) };
    }
  };
  global.MosjesPop = P;
})(typeof window !== 'undefined' ? window : globalThis);
