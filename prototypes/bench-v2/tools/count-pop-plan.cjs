/* Bench v2: the population recount (Gandalf, 20 Dec 2026: "count the old slabs once"). Pure: the documents in, the tally out;
   tools/count-pop.cjs reads the database and writes it. Every slab that exists now is counted once: in a vault, at the grader,
   on the Market's shelf, or listed with nobody else holding it (the same places as the renumber, tools/renumber-plan.cjs).
   Not counted: a slab taken out of the game (recalled). upTo = the cert counter when it was read: a slab with that cert or
   lower is in this count, so the game never counts it again (js/market/pop.js counts).
   count(db) → { doc: { cards, upTo }, report: { slabs, byPlace, cards } } */
'use strict';
const { places, follow } = require('./renumber-plan.cjs');

const finishOf = (s) => { const f = s.finish || (s.holo ? 'holo' : 'normal'); return f === 'vissa' ? 'wavey' : f; };
const version = (s) => finishOf(s) + (s.ruil ? '_ruil' : '');
const grade = (g) => String(Math.round((+g || 0) * 2) / 2);

function count(db) {
  const { primary, followers } = places(db);
  follow(primary, followers);
  const seen = new Set(), cards = {}, byPlace = {};
  primary.filter((p) => p.kind !== 'recalled' && +p.slab.grade > 0).forEach((p) => {
    const key = p.slab.cert ? 'c' + p.slab.cert : 'i' + p.col + p.id + p.path.join('.');   // one slab, one count
    if (seen.has(key)) return;
    seen.add(key);
    const e = cards[p.slab.cardId] || (cards[p.slab.cardId] = {}), row = e[version(p.slab)] || (e[version(p.slab)] = {}), g = grade(p.slab.grade);
    row[g] = (row[g] || 0) + 1;
    byPlace[p.kind] = (byPlace[p.kind] || 0) + 1;
  });
  return { doc: { cards, upTo: (db.certs && db.certs.n) || 0 }, report: { slabs: seen.size, byPlace, cards: Object.keys(cards).length } };
}

module.exports = { count };
