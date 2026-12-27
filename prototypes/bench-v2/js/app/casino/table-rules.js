/* Playing together: what a shared table (benchTables/<game>, table.js) means. Pure, no database.
   table = { n: which round, at: what the last turn gave (the wheel's pocket, or the number the deck is shuffled with), spunAt, last: the seats of that turn, seats: { uid: { name, pic, bets, n, ready, readyAt, at } } }, times in ms.
   A seat counts while its owner is there (at: "I'm here"). One turn for all: once everybody is ready, or WAIT after the first.
   In Caribbean Stud a hand goes on after the deal: every player raises or folds (bets.did), within CHOOSE. */
(function (G) {
  'use strict';
  const STALE = 100000, WAIT = 25000, BACKUP = 2000, CHOOSE = 30000, MOST = 1e8;
  const TYPES = ['physical', 'digital', 'creative'];
  /* spots: which bets exist; top: at is 0 to top - 1; keep: your chips stay for the next round; seats: who gets cards; choose: ms after the deal. */
  const GAMES = {
    spin: { spots: /^(?:zero|(?:physical|digital|creative)(?:-[0-7])?)$/, top: 25, keep: true, seats: Infinity, choose: 0 },
    stud: { spots: /^(?:ante|did)$/, top: 2147483647, keep: false, seats: 9, choose: CHOOSE }
  };
  const RAISE = 1, FOLD = 2;

  /* Another player's chips are their own writing: only real spots and whole amounts count. */
  function clean(bets, game) {
    const out = {};
    Object.keys(bets && typeof bets === 'object' ? bets : {}).forEach((id) => { const v = bets[id]; if (GAMES[game || 'spin'].spots.test(id) && Number.isInteger(v) && v > 0 && v <= MOST) out[id] = v; });
    return out;
  }
  /* Who is at the table now, in a fixed order. */
  function here(table, now, game) {
    const seats = (table && table.seats) || {};
    return Object.keys(seats).filter((u) => seats[u] && seats[u].at > now - STALE).sort()
      .map((u) => ({ uid: u, name: String(seats[u].name || '?').slice(0, 20), pic: typeof seats[u].pic === 'string' ? seats[u].pic : '', bets: clean(seats[u].bets, game), now: seats[u].n === table.n, ready: seats[u].ready === true && seats[u].n === table.n, readyAt: seats[u].readyAt || 0 }));
  }
  /* Who got something in the last turn, the same list on every phone: the seats as they were, at the database's time. */
  const dealt = (table, game) => here({ n: table.n - 1, seats: table.last }, table.spunAt || 0, game).filter((s) => s.ready).slice(0, GAMES[game || 'spin'].seats);
  /* How long the hand on the table still goes on: until everybody who is still there chose, or the time is up. */
  function hold(table, now, game) {
    const ms = GAMES[game || 'spin'].choose; if (!ms) return 0;
    const all = here(table, now, game), open = dealt(table, game).some((d) => { const s = all.find((x) => x.uid === d.uid); return s && !(s.now && s.bets.did); });
    return open ? Math.max(0, (table.spunAt || 0) + ms + 5000 - now) : 0;
  }
  /* When the next turn is: ms from now (0 = now), or null while nobody is ready. */
  function due(table, now, game) {
    const all = here(table, now, game), ready = all.filter((s) => s.ready);
    if (!ready.length) return null;
    const busy = hold(table, now, game);
    if (ready.length === all.length) return busy;
    return Math.max(busy, Math.min(...ready.map((s) => s.readyAt || now)) + WAIT - now);
  }
  /* My extra wait before I turn it: the first ready seat turns at once, the next one only if that didn't happen. null = not me. */
  function turn(table, now, uid) {
    const i = here(table, now).filter((s) => s.ready).findIndex((s) => s.uid === uid);
    return i < 0 ? null : i * BACKUP;
  }
  G.MosjesCasinoRules = { STALE, WAIT, BACKUP, CHOOSE, RAISE, FOLD, GAMES, TYPES, clean, here, dealt, hold, due, turn };
})(typeof window !== 'undefined' ? window : globalThis);
