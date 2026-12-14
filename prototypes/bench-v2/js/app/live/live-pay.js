/* Bench v2 friend match: what a finished match pays (Gandalf, 14 Dec 2026: "more than any other fight").
   Win 500 coins + 1 pack, loss or draw 150 coins. Only your first 3 matches a day with the same friend pay. A match
   given up before turn 6 counts for nothing, for both. Pure (the unit tests load it in a vm): no DOM, no save, no clock.
   Save: p.daily.live = { day, n: { friendUid: paid matches that day }, done: [keys of matches already settled] }. */
(function (G) {
  'use strict';
  const P = { COINS: { win: 500, loss: 150, draw: 150 }, WIN_PACKS: 1, PER_FRIEND: 3, EARLY_TURN: 6, KEEP: 200 };

  /* Matches that ended before rewards existed (14 Dec, 20:00 UTC) stay unpaid: their screen said they paid nothing. */
  P.SINCE = Date.UTC(2026, 11, 14, 20, 0);
  P.tooOld = (match) => !!match.updatedAt && match.updatedAt < P.SINCE;
  /* One key per game played (an id can come back long after its match is gone). */
  P.key = (match) => match.id + ':' + match.joinedAt;
  P.settled = (live, key) => !!(live && Array.isArray(live.done) && live.done.indexOf(key) >= 0);

  /* game = { key, friend, turn, gaveUp } → { kind, left, live }.
     kind: 'paid' | 'limit' (no pay, still a game) | 'early' (counts for nothing) | 'done' (settled before). */
  P.settle = function (live, game, today) {
    if (P.settled(live, game.key)) return { kind: 'done', left: 0, live };
    const n = Object.assign({}, live && live.day === today ? live.n : null);
    const done = ((live && live.done) || []).concat(game.key).slice(-P.KEEP);
    const had = n[game.friend] || 0;
    let kind = 'paid';
    if (game.gaveUp && game.turn < P.EARLY_TURN) kind = 'early';
    else if (had >= P.PER_FRIEND) kind = 'limit';
    else n[game.friend] = had + 1;
    return { kind, left: Math.max(0, P.PER_FRIEND - (n[game.friend] || 0)), live: { day: today, n, done } };
  };

  G.MosjesLivePay = P;
})(typeof window !== 'undefined' ? window : globalThis);
