/* Bench v2: "Track" a card (Gandalf, 7 Dec 2026): which copies for sale match what a player asked to be told about.
   A track: { slabs: bool, loose: bool, off: [finishes NOT wanted] } (so a new finish is on by itself).
   A player's doc: { cards: { cardId: track }, mine: [uids of loose copies you sold yourself] }.
   Pure; the game (js/app/track.js) and the push sender (tools/push/send.cjs) both use it, so the badge and the phone
   say the same. Never carries the score or grade of a loose copy. Tests: tests/proto-bench-v2/track.test.ts. */
(function (global) {
  'use strict';
  const finishOf = (f) => (f === 'vissa' ? 'wavey' : f || 'normal');   // the Wavey's first name

  /* Everything for sale right now, one row per copy:
     { key, kind: 'slab'|'loose', cardId, finish, grade (slabs only), seller (player id, if a player), copy (loose uid) }.
     m: { stock, listings, deals, loose (shop records), soldBy(stockId) → who put that slab on the shelf }; now = market time. */
  function items(m, now) {
    const out = [];
    const slab = (key, s, seller) => out.push({ key, kind: 'slab', cardId: s.cardId, finish: finishOf(s.finish), grade: s.grade, seller: seller || null });
    (m.stock || []).forEach((s) => { if (!(s.takeAt && s.takeAt <= now)) slab('s:' + s.id, s, m.soldBy && m.soldBy(s.id)); });
    (m.listings || []).forEach((l) => { if ((l.status || 'open') === 'open' && l.ends > now && l.slab) slab('l:' + l.id, l.slab, l.seller); });
    (m.deals || []).forEach((d) => { if (!d.soldTo && d.ends > now) slab('d:' + d.id, d, null); });
    (m.loose || []).forEach((r) => (r.list || []).forEach((c) => {
      if (c.uid) out.push({ key: 'c:' + c.uid, kind: 'loose', cardId: r.cardId, finish: finishOf(r.finish), seller: null, copy: c.uid });
    }));
    return out;
  }
  const wants = (track, item) => !!track && track[item.kind === 'loose' ? 'loose' : 'slabs'] !== false && (track.off || []).indexOf(item.finish) < 0;
  /* Is this a copy this player wants to hear about? Never your own sale. */
  const matches = (doc, item, me) => wants(((doc || {}).cards || {})[item.cardId], item) && !(item.seller && item.seller === me) &&
    !(item.copy && ((doc || {}).mine || []).indexOf(item.copy) >= 0);
  /* { cardId: [rows] } of the rows this player wants. */
  function forPlayer(doc, list, me) {
    const out = {};
    list.forEach((x) => { if (matches(doc, x, me)) (out[x.cardId] || (out[x.cardId] = [])).push(x); });
    return out;
  }

  global.MosjesTrackMatch = { finishOf, items, wants, matches, forPlayer };
})(typeof window !== 'undefined' ? window : globalThis);
