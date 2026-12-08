/* Bench v2: "Track" a card (Gandalf, 7 Dec 2026): which copies for sale match what a player asked to be told about.
   A track: { slabs: bool, loose: bool, off: [finishes NOT wanted] } (so a new finish is on by itself).
   A player's doc: { cards: { cardId: track }, mine: [uids of loose copies you sold yourself] }.
   Pure; the game (js/app/track.js) and the push sender (tools/push/send.cjs) both use it, so the badge and the phone
   say the same. Never carries the score or grade of a loose copy. Tests: tests/proto-bench-v2/track.test.ts. */
(function (global) {
  'use strict';
  const finishOf = (f) => (f === 'vissa' ? 'wavey' : f || 'normal');   // the Wavey's first name

  /* A slab the Weekend Trader puts back on the shelf (w-{player}_{week}_{slot}-{n}, js/market/ruil-fire.js): who handed it in. */
  const handedIn = (id) => { const m = /^w-(.+)_\d+_\d+-\d+$/.exec(id || ''); return m ? m[1] : null; };

  /* Everything you can get right now, one row per copy:
     { key, kind: 'slab'|'loose', cardId, finish, grade (slabs only), seller (player id, if a player), copy (loose uid),
       at: 'trader' | 'offer' (not on the Market itself), only (a Trade offer is one player's own) }.
     m: { stock, listings, deals, loose (shop records), soldBy(stockId) → who put that slab on the shelf,
          visit: the Weekend Trader while he is in town { week, requests, done: [slot] }, offers: [{ uid, list }] };
     now = market time. */
  function items(m, now) {
    const out = [];
    const slab = (key, s, seller) => out.push({ key, kind: 'slab', cardId: s.cardId, finish: finishOf(s.finish), grade: s.grade, seller: seller || null });
    (m.stock || []).forEach((s) => { if (!(s.takeAt && s.takeAt <= now)) slab('s:' + s.id, s, (m.soldBy && m.soldBy(s.id)) || handedIn(s.id)); });
    (m.listings || []).forEach((l) => { if ((l.status || 'open') === 'open' && l.ends > now && l.slab) slab('l:' + l.id, l.slab, l.seller); });
    (m.deals || []).forEach((d) => { if (!d.soldTo && d.ends > now) slab('d:' + d.id, d, null); });
    (m.loose || []).forEach((r) => (r.list || []).forEach((c) => {
      if (c.uid) out.push({ key: 'c:' + c.uid, kind: 'loose', cardId: r.cardId, finish: finishOf(r.finish), seller: null, copy: c.uid });
    }));
    /* The Weekend Trader's prize is a Wavey 10 slab; one row per request you have not done. */
    const v = m.visit;
    ((v && v.requests) || []).forEach((r, i) => {
      if ((v.done || []).indexOf(i) < 0) out.push({ key: 'r:' + v.week + ':' + i, kind: 'slab', cardId: r.prize, finish: 'wavey', grade: 10, seller: null, at: 'trader' });
    });
    (m.offers || []).forEach((mine) => (mine.list || []).forEach((o) => {
      out.push({ key: 'o:' + o.id, kind: 'slab', cardId: o.get.cardId, finish: finishOf(o.get.finish), grade: o.get.grade, seller: null, at: 'offer', only: mine.uid });
    }));
    return out;
  }
  const wants = (track, item) => !!track && track[item.kind === 'loose' ? 'loose' : 'slabs'] !== false && (track.off || []).indexOf(item.finish) < 0;
  /* Is this a copy this player wants to hear about? Never your own sale, never somebody else's Trade offer. */
  const matches = (doc, item, me) => wants(((doc || {}).cards || {})[item.cardId], item) && !(item.seller && item.seller === me) &&
    !(item.only && item.only !== me) &&
    !(item.copy && ((doc || {}).mine || []).indexOf(item.copy) >= 0);
  /* { cardId: [rows] } of the rows this player wants. */
  function forPlayer(doc, list, me) {
    const out = {};
    list.forEach((x) => { if (matches(doc, x, me)) (out[x.cardId] || (out[x.cardId] = [])).push(x); });
    return out;
  }

  /* Where these rows are: 'trader' or 'offer' when that is the only place, else 'market'. */
  const place = (rows) => (rows.length && rows.every((x) => x.at === rows[0].at) && rows[0].at) || 'market';

  global.MosjesTrackMatch = { finishOf, items, wants, matches, forPlayer, place };
})(typeof window !== 'undefined' ? window : globalThis);
