/* Dikke Sp*n together: the only casino file that talks to the database (benchTables/spin, firestore.rules). Friends' honour,
   like friend matches: the phone that turns the wheel picks the pocket, everybody pays out their own chips.
   MosjesCasinoTable.join(cb) → a seat { bets(b), ready(b), leave() }; cb: seats([others], me, secondsLeft), spin(at, counted, others), fail(why).
   counted: your chips were on the table when it turned. */
(function (G) {
  'use strict';
  const R = G.MosjesCasinoRules, Save = () => G.MosjesSave, BEAT = 30000;
  const api = () => Save().cloud.api(), ref = () => api().fs.doc(api().db, 'benchTables', 'spin'), stamp = () => api().fs.serverTimestamp();
  const online = () => Save().mode === 'cloud' && !!(Save().cloud && api() && Save().cloud.uid());
  const ms = (t) => (t && t.toMillis ? t.toMillis() : typeof t === 'number' ? t : 0);

  function read(snap) {
    const d = snap.data({ serverTimestamps: 'estimate' });
    const people = (all) => { const out = {}; Object.keys(all || {}).forEach((u) => { const s = all[u] || {}; out[u] = Object.assign({}, s, { at: ms(s.at), readyAt: ms(s.readyAt) }); }); return out; };
    /* raw: the seats exactly as the database has them, needed to turn the wheel; null while a change of mine is on its way. */
    return { n: d.n, at: d.at, seats: people(d.seats), last: people(d.last), raw: snap.metadata.hasPendingWrites ? null : d.seats };
  }

  function join(cb) {
    const uid = online() ? Save().cloud.uid() : null;
    let table = null, clock = false, mine = { bets: {}, ready: false }, off = null, gone = false, skew = 0, send = null, turning = null, tick = null, beat = null;
    const now = () => Date.now() + skew;                                          // the database's clock
    function fail(why) { if (gone) return; stop(); cb.fail(why); }
    function stop() { gone = true; if (off) off(); [send, turning].forEach(G.clearTimeout); [tick, beat].forEach(G.clearInterval); }
    const seat = () => {
      return { name: Save().current().name, pic: String(G.MosjesCasino.look().pic || ''), bets: mine.bets, n: table ? table.n : 0, ready: mine.ready, readyAt: mine.ready ? stamp() : null, at: stamp() };
    };
    const write = () => { G.clearTimeout(send); send = null; return api().fs.updateDoc(ref(), { ['seats.' + uid]: seat() }); };
    const soon = () => { if (!send) send = G.setTimeout(() => write().catch(() => {}), 500); };

    function show() {
      if (gone || !table) return;
      const left = R.due(table, now());
      cb.seats(R.here(table, now()).filter((s) => s.uid !== uid), mine, left == null ? null : Math.min(R.WAIT / 1000, Math.ceil(left / 1000)));
      if (left == null || !mine.ready || turning) return;
      const extra = R.turn(table, now(), uid);
      if (extra == null) return;
      const n = table.n;
      turning = G.setTimeout(() => {
        turning = null;
        if (gone || table.n !== n || !table.raw || R.due(table, now()) !== 0) return;   // the next look (each second) tries again
        /* The rules take round n + 1 only once, so two phones at the same moment give one spin; and only with the seats as they
           are (last), so everybody pays out the same chips, also when somebody is already choosing for the next round. */
        api().fs.updateDoc(ref(), { n: n + 1, at: Math.floor(Math.random() * R.POCKETS), by: uid, spunAt: stamp(), last: table.raw }).catch(() => {});
      }, left + extra);
    }
    function take(snap) {
      if (gone || !snap.exists()) return;
      const was = table, next = read(snap), own = next.seats[uid];
      if (snap.metadata.hasPendingWrites && was && next.n !== was.n) return;      // my own turn of the wheel: wait until the database took it
      if (!clock && own && own.at && !snap.metadata.hasPendingWrites) { skew = own.at - Date.now(); clock = true; }
      table = next;
      if (was && next.n !== was.n) {
        const all = R.here({ n: next.n - 1, seats: next.last }, now()), others = all.filter((s) => s.uid !== uid);
        const counted = mine.ready && next.n === was.n + 1 && all.some((s) => s.uid === uid && s.ready);
        mine = { bets: mine.bets, ready: false }; G.clearTimeout(turning); turning = null;
        cb.spin(next.at, counted, others);
      }
      show();
    }
    async function sit() {
      const fs = api().fs, first = await fs.getDoc(ref());
      if (gone) return;
      if (!first.exists()) {
        try { await fs.setDoc(ref(), { v: 1, n: 0, at: -1, by: uid, spunAt: stamp(), last: {}, seats: { [uid]: seat() } }); }
        catch (e) { if (!(await fs.getDoc(ref())).exists()) throw e; }              // a friend sat down first
      }
      table = read(await fs.getDoc(ref())); await write();
      if (gone) return leave();
      off = fs.onSnapshot(ref(), { includeMetadataChanges: true }, take, (e) => fail((e && e.code) || 'error'));
      tick = G.setInterval(show, 1000); beat = G.setInterval(() => { if (!mine.ready) write().catch(() => {}); else api().fs.updateDoc(ref(), { ['seats.' + uid + '.at']: stamp() }).catch(() => {}); }, BEAT);
    }
    function leave() { const was = !!table; stop(); if (was) api().fs.updateDoc(ref(), { ['seats.' + uid]: api().fs.deleteField() }).catch(() => {}); }
    if (!uid) G.setTimeout(() => fail('offline'), 0); else sit().catch((e) => fail((e && e.code) || 'error'));
    return {
      bets(b) { if (gone || mine.ready) return; mine.bets = Object.assign({}, b); if (table) soon(); },
      /* Resolves when the database has my chips; rejects when it refused (the wheel turned just before). */
      ready(b) { mine = { bets: Object.assign({}, b), ready: true }; return write().then(show, (e) => { mine.ready = false; throw e; }); },
      leave
    };
  }
  G.MosjesCasinoTable = { online, join };
})(window);
