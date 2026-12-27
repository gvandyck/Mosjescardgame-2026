/* Dikke Sp*n together: what the shared table (benchTables/spin, table.js) means. Pure, no database.
   table = { n: which round, at: pocket of the last spin, seats: { uid: { name, pic, bets, n, ready, readyAt, at } } }, times in ms.
   A seat counts while its owner is there (at: "I'm here"). One spin for all: once everybody is ready, or WAIT after the first. */
(function (G) {
  'use strict';
  const STALE = 100000, WAIT = 25000, BACKUP = 2000, POCKETS = 25, MOST = 1e6;
  const TYPES = ['physical', 'digital', 'creative'];
  const SPOT = /^(?:zero|(?:physical|digital|creative)(?:-[0-7])?)$/;

  /* Another player's chips are their own writing: only real spots and whole amounts count. */
  function clean(bets) {
    const out = {};
    Object.keys(bets && typeof bets === 'object' ? bets : {}).forEach((id) => { const v = bets[id]; if (SPOT.test(id) && Number.isInteger(v) && v > 0 && v <= MOST) out[id] = v; });
    return out;
  }
  /* Who is at the table now, in a fixed order. */
  function here(table, now) {
    const seats = (table && table.seats) || {};
    return Object.keys(seats).filter((u) => seats[u] && seats[u].at > now - STALE).sort()
      .map((u) => ({ uid: u, name: String(seats[u].name || '?').slice(0, 20), pic: typeof seats[u].pic === 'string' ? seats[u].pic : '', bets: clean(seats[u].bets), ready: seats[u].ready === true && seats[u].n === table.n, readyAt: seats[u].readyAt || 0 }));
  }
  /* When the wheel turns: ms from now (0 = now), or null while nobody is ready. */
  function due(table, now) {
    const all = here(table, now), ready = all.filter((s) => s.ready);
    if (!ready.length) return null;
    if (ready.length === all.length) return 0;
    return Math.max(0, Math.min(...ready.map((s) => s.readyAt || now)) + WAIT - now);
  }
  /* My extra wait before I turn it: the first ready seat turns at once, the next one only if that didn't happen. null = not me. */
  function turn(table, now, uid) {
    const i = here(table, now).filter((s) => s.ready).findIndex((s) => s.uid === uid);
    return i < 0 ? null : i * BACKUP;
  }
  G.MosjesCasinoRules = { STALE, WAIT, BACKUP, POCKETS, TYPES, clean, here, due, turn };
})(typeof window !== 'undefined' ? window : globalThis);
