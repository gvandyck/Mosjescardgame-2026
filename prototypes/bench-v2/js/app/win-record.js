/* Bench v2: the win record players see (Gandalf, 15 Dec 2026: "Count everything"): your own games + your Auto battles.
   p.stats.wins / losses / games = games you played yourself, live friend matches among them (so never add p.stats.live);
   p.stats.auto = Auto battles. For showing only: XP, trophies and rewards read p.stats themselves.
   MosjesWinRecord: of(p) → { games, wins, losses }, text({ games, wins, losses }) → "29 wins · 14 losses".
   No DOM, no save: the unit test loads it in a vm. */
(function (global) {
  'use strict';
  const int = (v) => Math.max(0, Math.round(+v || 0));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  function of(p) {
    const st = (p && p.stats) || {}, a = st.auto || {};
    const wins = int(a.wins), losses = int(a.losses);
    return { games: int(st.games) + wins + losses + int(a.draws), wins: int(st.wins) + wins, losses: int(st.losses) + losses };
  }
  /* A friend's shared profile already holds the sum (profile-share.js), so it goes straight in here. */
  const text = (r) => (r.games ? plural(int(r.wins), 'win', 'wins') + ' · ' + plural(int(r.losses), 'loss', 'losses') : 'No games played yet');

  global.MosjesWinRecord = { of, text };
})(globalThis);
