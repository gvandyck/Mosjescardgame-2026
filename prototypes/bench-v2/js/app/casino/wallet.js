/* ObbyCasino: your own coins at the tables. A bet or a win counts at once on screen; the save gets them together a moment
   later, so a coin pusher with five coins a second is one save and not five. Every coin goes through the ledger ('casino').
   MosjesCasinoWallet: coins(), add(n) → false when you don't have it, flush(). */
(function (G) {
  'use strict';
  const WAIT = 1500;
  const Save = () => G.MosjesSave;
  let owed = 0, timer = null;                                                     // won (+) or bet (-) since the last save

  const coins = () => { const me = Save().current(); return Math.max(0, ((me && me.coins) || 0) + owed); };
  function flush() {
    G.clearTimeout(timer); timer = null;
    const n = owed; owed = 0;
    if (!n || !Save().current()) return;
    /* Coins spent somewhere else in the meantime (another tab): take what is there, never below zero. */
    Save().changeMe((p) => { if (!G.MosjesLedger.change(p, n, 'casino')) G.MosjesLedger.change(p, -(p.coins || 0), 'casino'); });
  }
  function add(n) {
    const d = Math.round(n);
    if (!Number.isFinite(d)) throw new Error('Casino coins without an amount');
    if (d < 0 && coins() + d < 0) return false;
    owed += d;
    if (!timer) timer = G.setTimeout(flush, WAIT);
    return true;
  }
  G.MosjesCasinoWallet = { WAIT, coins, add, flush };
})(typeof window !== 'undefined' ? window : globalThis);
