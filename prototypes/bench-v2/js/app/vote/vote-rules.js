/* Bench v2 "Nice or Ice" (Gandalf, 28 Dec 2026: "a voting system on ugliest card and most beautiful card … tinder swipe nice or
   ice … results will be published at some time (week)"): the week and the count. Pure.
   A week runs from Sunday 20:00 to Sunday 20:00, Amsterdam time. firestore.rules works out the same number (cardVotes).
   MosjesVoteRules: round(ms) = the week's number; closesAt(ms) = when it ends and its results come out;
   tally(records, card ids) → { voters, cards: { id: [nice, ice] } }; rank(tally, ids, 'nice'|'ice') → [{ id, place, votes, of }],
   best first by nice minus ice (ugliest: the other way round); equal cards share a place, and a card with as many of both is in neither list. */
(function (global) {
  'use strict';
  const T = global.MosjesMarketTime, EARLY = 4 * T.HOUR;   // the calendar week ends on Sunday 24:00
  const round = (ms) => T.weekNo(ms + EARLY);
  const closesAt = (ms) => T.nextMonday(ms + EARLY) - EARLY;

  const list = (x, known) => (Array.isArray(x) ? [...new Set(x)].filter((id) => known.has(id)) : []);
  function tally(records, ids) {
    const known = new Set(ids), cards = {};
    let voters = 0;
    records.forEach((r) => {
      const nice = list(r && r.nice, known), ice = list(r && r.ice, known).filter((id) => !nice.includes(id));
      if (!nice.length && !ice.length) return;
      voters += 1;
      nice.forEach((id) => { (cards[id] = cards[id] || [0, 0])[0] += 1; });
      ice.forEach((id) => { (cards[id] = cards[id] || [0, 0])[1] += 1; });
    });
    return { voters, cards };
  }
  function rank(t, ids, side) {
    const i = side === 'nice' ? 0 : 1;
    const rows = ids.filter((id) => t.cards[id]).map((id) => ({ id, votes: t.cards[id][i], of: t.cards[id][0] + t.cards[id][1] }))
      .map((r) => Object.assign(r, { net: 2 * r.votes - r.of })).filter((r) => r.net > 0).sort((a, b) => b.net - a.net || b.votes / b.of - a.votes / a.of);
    const same = (a, b) => a.net === b.net && a.of === b.of;
    rows.forEach((r, n) => { r.place = n && same(rows[n - 1], r) ? rows[n - 1].place : n + 1; });
    return rows;
  }

  global.MosjesVoteRules = { round, closesAt, tally, rank };
})(typeof window !== 'undefined' ? window : globalThis);
