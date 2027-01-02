/* ObbyCasino: your own coins at the tables. A bet or a win counts at once on screen; the save gets them together a moment
   later, so a coin pusher with five coins a second is one save and not five. Every coin goes through the ledger ('casino').
   MosjesCasinoWallet: coins(), add(n) → false when you don't have it, result(n, game): a round of that game is over and won (+) or
   lost (-) this much in all, 0 = your coins back, for the trophies and your results (js/app/trophy-count.js), results(): per game
   { rounds, wins, losses, net }, flush(). */
(function (G) {
  'use strict';
  const WAIT = 1500;
  const Save = () => G.MosjesSave;
  let owed = 0, ended = [], timer = null;                                         // since the last save: coins (won + or bet -), and the rounds that ended

  const coins = () => { const me = Save().current(); return Math.max(0, ((me && me.coins) || 0) + owed); };
  function flush() {
    G.clearTimeout(timer); timer = null;
    const n = owed, rounds = ended; owed = 0; ended = [];
    if (!(n || rounds.length) || !Save().current()) return;
    /* Coins spent somewhere else in the meantime (another tab): take what is there, never below zero. */
    Save().changeMe((p) => {
      G.MosjesTrophyCount.seedCasino(p);
      if (!G.MosjesLedger.change(p, n, 'casino')) G.MosjesLedger.change(p, -(p.coins || 0), 'casino');
      rounds.forEach((r) => G.MosjesTrophyCount.played(p, r.n, r.game));
    });
  }
  const soon = () => { if (!timer) timer = G.setTimeout(flush, WAIT); };
  function add(n) {
    const d = Math.round(n);
    if (!Number.isFinite(d)) throw new Error('Casino coins without an amount');
    if (d < 0 && coins() + d < 0) return false;
    owed += d;
    soon();
    return true;
  }
  function result(n, game) { ended.push({ n: Math.round(n), game }); soon(); }
  const results = () => { flush(); return G.MosjesTrophyCount.casinoGames(Save().current()); };
  G.MosjesCasinoWallet = { WAIT, coins, add, result, results, flush };
})(typeof window !== 'undefined' ? window : globalThis);
