/* Bench v2: the numbers the trophies need that the game did not keep yet (8 Dec 2026).
   - p.stats.graded: slabs you sent to grading. Starts once from what you still have: slabs without a price stamp (not
     bought) plus the cards at the grader. (slabVault.cert is no count: it never went up, js/app/slabs.js.)
   - p.stats.salesCoins: coins from sales to the shop. Starts at 0: older sales were never written down.
   - p.stats.casino { won, lost }: what every finished round in the ObbyCasino won or lost (29 Dec 2026). Starts once from
     the ledger, which has one number a day: a day you went home with more is won, a day with less is lost.
     .games { <game>: { rounds, wins, losses, net } }: your results per game (30 Dec 2026). Starts at 0; a round that gave
     your coins back is no win and no loss.
   The first two follow the ledger's reasons (sinks-config saleReasons / gradeReasons): listen() hears every coin change. */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.trophies;
  const saved = (p) => { const n = p && p.stats && p.stats.graded; return Number.isInteger(n) && n >= 0 ? n : null; };
  const fromSlabs = (p) => ((p && p.slabs) || []).filter((s) => !s.paid && !s.ruil && !s.swapped).length + ((p && p.slabVault && p.slabVault.grading) || []).length;
  const graded = (p) => (saved(p) != null ? saved(p) : fromSlabs(p));

  const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);
  const kept = (p) => (p && p.stats && p.stats.casino) || null;
  function fromLedger(p) {
    const days = (p && p.ledger && p.ledger.days) || {}, out = { won: 0, lost: 0 };
    Object.keys(days).forEach((d) => { const n = days[d] && days[d].by && days[d].by.casino; out.won += whole(n); out.lost += whole(-n); });
    return out;
  }
  const casino = (p) => { const c = kept(p); return c ? { won: whole(c.won), lost: whole(c.lost) } : fromLedger(p); };
  /* Before the coins of a round go through the ledger: fromLedger must not see them too. */
  const seedCasino = (p) => { if (!kept(p)) p.stats = Object.assign({}, p.stats, { casino: fromLedger(p) }); };
  const casinoGames = (p) => Object.assign({}, (kept(p) || {}).games);
  /* A round that is over: n coins won (+) or lost (-) in all, in this game. */
  function played(p, n, game) {
    const c = casino(p), games = casinoGames(p), next = { won: c.won + whole(n), lost: c.lost + whole(-n) };
    if (game) {
      const g = games[game] || { rounds: 0, wins: 0, losses: 0, net: 0 };
      games[game] = { rounds: g.rounds + 1, wins: g.wins + (n > 0 ? 1 : 0), losses: g.losses + (n < 0 ? 1 : 0), net: g.net + n };
    }
    if (Object.keys(games).length) next.games = games;
    p.stats = Object.assign({}, p.stats, { casino: next });
  }

  /* Write the starting counts down once. True when it wrote. */
  function seed(p) {
    if (seeded(p)) return false;
    seedCasino(p);
    if (saved(p) == null) p.stats = Object.assign({}, p.stats, { graded: fromSlabs(p) });
    return true;
  }
  const seeded = (p) => saved(p) != null && !!kept(p);

  /* A coin change that went through. */
  function coins(p, delta, reason) {
    if (delta > 0 && C().saleReasons.includes(reason)) {
      p.stats = Object.assign({}, p.stats);
      p.stats.salesCoins = (p.stats.salesCoins || 0) + delta;
    }
    if (delta < 0 && C().gradeReasons.includes(reason)) {
      seed(p);
      p.stats = Object.assign({}, p.stats, { graded: p.stats.graded + 1 });
    }
  }

  /* A card taken back from the grader ungraded (js/app/grade-cancel.js): it was counted when you sent it. */
  function cancelled(p) {
    if (saved(p) > 0) p.stats = Object.assign({}, p.stats, { graded: p.stats.graded - 1 });
  }

  /* Once, on MosjesLedger.on: the ledger sends every coin change as an event { kind: reason, coins: delta }. */
  let heard = null;
  function listen() {
    const L = g.MosjesLedger;
    if (!L || !L.on || heard === L) return false;
    heard = L;
    L.on((p, ev) => coins(p, ev.coins, ev.kind));
    return true;
  }

  g.MosjesTrophyCount = { graded, casino, casinoGames, seedCasino, played, seed, seeded, coins, cancelled, listen };
  listen();   // ledger.js is loaded long before this file
})(typeof window !== 'undefined' ? window : globalThis);
