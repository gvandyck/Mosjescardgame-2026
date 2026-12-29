/* ObbyCasino: your own coins at the tables. A bet or a win counts at once on screen; the save gets them together a moment
   later, so a coin pusher with five coins a second is one save and not five. Every coin goes through the ledger ('casino').
   MosjesCasinoWallet: coins(), add(n) → false when you don't have it, result(n): a round is over and won (+) or lost (-) this much
   in all, for the trophies (js/app/trophy-count.js), flush(). */
(function (G) {
  'use strict';
  const WAIT = 1500;
  const Save = () => G.MosjesSave;
  let owed = 0, won = 0, lost = 0, timer = null;                                  // since the last save: coins (won + or bet -), and the rounds that ended

  const coins = () => { const me = Save().current(); return Math.max(0, ((me && me.coins) || 0) + owed); };
  function flush() {
    G.clearTimeout(timer); timer = null;
    const n = owed, up = won, down = lost; owed = won = lost = 0;
    if (!(n || up || down) || !Save().current()) return;
    /* Coins spent somewhere else in the meantime (another tab): take what is there, never below zero. */
    Save().changeMe((p) => {
      G.MosjesTrophyCount.seedCasino(p);
      if (!G.MosjesLedger.change(p, n, 'casino')) G.MosjesLedger.change(p, -(p.coins || 0), 'casino');
      if (up || down) G.MosjesTrophyCount.played(p, up, down);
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
  function result(n) { if (n > 0) won += Math.round(n); else lost -= Math.round(n); soon(); }
  G.MosjesCasinoWallet = { WAIT, coins, add, result, flush };
})(typeof window !== 'undefined' ? window : globalThis);
