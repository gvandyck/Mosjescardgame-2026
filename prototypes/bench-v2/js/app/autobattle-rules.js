/* Bench v2 Auto battle: the rules as pure functions (Gandalf's answers, 3 Dec 2026).
   Your deck (the deck-builder) fights a friend's saved deck or a starter deck; the bot plays both sides.
   - Rewards as in Player vs Bot (game-rewards.js; 7 Dec). Free to enter. Only the first 10 fights of a day pay (coins,
     the 3-0 pack and the Daily challenge); after that you fight for fun.
   - A fight stops after 30 turns each: more Knock Outs wins, the same number is a draw (the engine's tieBreak 'ko').
   - Your cards wear like in Vs bot (js/app/wear.js). A friend's deck keeps a win/loss record; no coins for the defender.
   Loaded in the browser and in the unit tests (vm), so: no DOM, no save, no clock of its own. */
(function (G) {
  'use strict';
  const A = {
    DAILY_PAID: Infinity,   // no daily limit on paid fights (Gandalf, 23 Dec)
    TURN_LIMIT: 30,
    /* The local calendar day, like the Daily Pack ('2026-12-03'). */
    day(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    /* The game's winner → 'win' | 'loss' | 'draw', seen from seat 0 (your deck). */
    result: (winner) => (winner === 0 ? 'win' : winner === 1 ? 'loss' : 'draw'),
    /* How many paid fights are left today. auto = p.daily.auto ({ day, paid }) or undefined. */
    paidLeft(auto, today) { return A.DAILY_PAID - (auto && auto.day === today ? auto.paid || 0 : 0); },
    /* A finished fight → what it pays and the new p.daily.auto. */
    payout(auto, result, today) {
      const prev = auto && auto.day === today ? auto.paid || 0 : 0;   // fights already paid today (counted even with no limit)
      const left = A.DAILY_PAID - prev, paid = left > 0;
      return { coins: paid ? G.MosjesRewards.COINS[result] || 0 : 0, capped: !paid, left: Math.max(0, left - (paid ? 1 : 0)), auto: { day: today, paid: prev + (paid ? 1 : 0) } };
    },
    /* A deck's cards {cardId: n} → a short fixed string, to tell whether the published deck changed. */
    sig(cards) { return Object.keys(cards || {}).sort().map((k) => k + ':' + cards[k]).join(','); },
    size: (cards) => Object.values(cards || {}).reduce((a, b) => a + (+b || 0), 0),
    /* Why a friend's published deck can't be fought now, '' when it can (Gandalf, 24 Dec 2026: only their real current deck).
       cards {} = they have no deck that can play. More or fewer cards than its own size says = a copy from before 24 Dec,
       which kept every card ever taken out; it is right again once that friend opens the game. */
    off(cards, size) {
      const n = A.size(cards);
      return !n ? 'Can’t play yet' : n !== size ? 'Old deck' : '';
    },
    /* Opponents for the list: friends with a deck (never you; at least 1 card) first, by name, the ones that can't play now
       (off) after them, then the starter decks. */
    pool(friends, starters, myKey) {
      const f = (friends || []).filter((d) => d && d.key !== myKey && (d.off || A.size(d.cards) > 0))
        .map((d) => Object.assign({ kind: 'friend', wins: 0, losses: 0 }, d, { size: A.size(d.cards) }))
        .sort((a, b) => !!a.off - !!b.off || String(a.name).localeCompare(String(b.name)));
      const s = (starters || []).map((d) => ({ key: 'starter:' + d.id, kind: 'starter', name: 'Bot', deckName: d.name, cards: d.cards, size: A.size(d.cards) }));
      return f.concat(s);
    },
    /* Record after a fight, for one deck: { wins, losses } + the result from that deck's side (a draw changes nothing). */
    record(rec, result) {
      const r = { wins: (rec && rec.wins) || 0, losses: (rec && rec.losses) || 0 };
      if (result === 'win') r.wins += 1;
      if (result === 'loss') r.losses += 1;
      return r;
    },
    flip: (result) => (result === 'win' ? 'loss' : result === 'loss' ? 'win' : 'draw')
  };
  G.MosjesAutoRules = A;
})(typeof window !== 'undefined' ? window : globalThis);
