/* Bench v2: win rates out of the battle records (battle tracking, 9 Dec 2026). Pure functions, no DOM: the unit tests load it in a vm.
   Every fight has two decks, so each fight counts for both: seat 0 and seat 1 each get a win, a loss or a draw.
   summarize(records, { mode, minDeck, minCard }) → { fights, byMode, byEnd, avgTurns, firstWins, decisive, decks[], cards[] }. */
(function (G) {
  'use strict';
  const R = () => G.MosjesBattleRecord;
  const num = (x) => (Number.isFinite(x) ? x : 0);

  /* What the seat did in this record: 'win' | 'loss' | 'draw'. */
  const outcome = (r, seat) => (r.winner === null || r.winner === undefined ? 'draw' : r.winner === seat ? 'win' : 'loss');
  const rate = (o) => (o.games ? Math.round((o.wins / o.games) * 1000) / 10 : 0);   // % with one decimal

  /* A readable name for a deck label: starter decks by their name, your own deck by the player's name. */
  function deckName(label, name, starters) {
    if (starters && starters[label]) return starters[label];
    if (label === 'my-deck') return name + '’s deck';
    if (label === 'random') return 'Random deck';
    if (/^opp:/.test(label)) return /^opp:(bot|starter):/.test(label) ? name : name + '’s deck';   // 'Bot · Aad & Tuk'
    return label;
  }

  function summarize(records, opt) {
    opt = opt || {};
    const all = (records || []).filter((r) => r && (!opt.mode || r.mode === opt.mode));
    const out = { fights: all.length, byMode: {}, byEnd: {}, avgTurns: 0, firstWins: 0, decisive: 0, decks: [], cards: [] };
    const decks = {}, cards = {};
    let turns = 0;
    all.forEach((r) => {
      out.byMode[r.mode] = (out.byMode[r.mode] || 0) + 1;
      out.byEnd[r.end] = (out.byEnd[r.end] || 0) + 1;
      turns += num(r.turns);
      if (r.winner === 0 || r.winner === 1) { out.decisive++; if (r.winner === r.first) out.firstWins++; }
      [0, 1].forEach((seat) => {
        const sig = r['d' + seat], res = outcome(r, seat);
        if (!sig) return;
        const d = decks[sig] || (decks[sig] = { sig, name: deckName(r['l' + seat], r['n' + seat], opt.starters), games: 0, wins: 0, losses: 0, draws: 0 });
        d.games++; d[res === 'win' ? 'wins' : res === 'loss' ? 'losses' : 'draws']++;
        const played = R().parse(r['p' + seat]);
        Object.keys(R().parse(sig)).forEach((id) => {
          const c = cards[id] || (cards[id] = { id, games: 0, wins: 0, losses: 0, draws: 0, played: 0 });
          c.games++; c[res === 'win' ? 'wins' : res === 'loss' ? 'losses' : 'draws']++;
          c.played += played[id] || 0;
        });
      });
    });
    out.avgTurns = all.length ? Math.round((turns / all.length) * 10) / 10 : 0;
    const by = (a, b) => b.rate - a.rate || b.games - a.games;
    out.decks = Object.keys(decks).map((k) => Object.assign(decks[k], { rate: rate(decks[k]) })).filter((d) => d.games >= (opt.minDeck || 1)).sort(by);
    out.cards = Object.keys(cards).map((k) => Object.assign(cards[k], { rate: rate(cards[k]), perGame: cards[k].games ? Math.round((cards[k].played / cards[k].games) * 100) / 100 : 0 }))
      .filter((c) => c.games >= (opt.minCard || 1)).sort(by);
    return out;
  }

  G.MosjesBattleStats = { summarize, outcome, rate };
})(typeof window !== 'undefined' ? window : globalThis);
