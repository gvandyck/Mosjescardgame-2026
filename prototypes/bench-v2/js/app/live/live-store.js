/* Bench v2 friend match: the only file of it that talks to the database (benchMatches/{id}, firestore.rules).
   Cloud save only. Times come back as milliseconds (null while the database hasn't stamped them yet). */
(function (global, Save) {
  'use strict';
  const KEEP_DONE = 7 * 86400000;   // finished matches are tidied away after a week (the rules say the same)

  const api = () => Save.cloud.api();
  const uid = () => Save.cloud.uid();
  const ready = () => Save.mode === 'cloud' && !!(Save.cloud && api() && uid());
  const col = () => api().fs.collection(api().db, 'benchMatches');
  const ref = (id) => api().fs.doc(api().db, 'benchMatches', id);
  const now = () => api().fs.serverTimestamp();

  const millis = (t) => (t && t.toMillis ? t.toMillis() : null);
  function toMatch(snap) {
    const d = snap.data();
    return Object.assign({}, d, { id: snap.id, joinedAt: millis(d.joinedAt), updatedAt: millis(d.updatedAt), createdAt: millis(d.createdAt),
      pending: !!(snap.metadata && snap.metadata.hasPendingWrites), cached: !!(snap.metadata && snap.metadata.fromCache) });
  }

  /* A new open match with your side in it → its id (also the secret in the invite link). */
  async function create(side) {
    const r = api().fs.doc(col());
    await api().fs.setDoc(r, { v: 1, players: [uid()], host: side, guest: null, status: 'open', moves: [], state: '',
      turnOf: -1, turn: 0, winner: null, end: '', createdAt: now(), joinedAt: null, updatedAt: now() });
    return r.id;
  }
  /* The match, or null when it isn't there or isn't yours to read. */
  async function get(id) {
    try { const s = await api().fs.getDoc(ref(id)); return s.exists() ? toMatch(s) : null; }
    catch (e) { if (e && e.code === 'permission-denied') return null; throw e; }
  }
  /* Take the free seat. Throws when somebody else was first. */
  async function join(match, side) {
    await api().fs.updateDoc(ref(match.id), { players: [match.players[0], uid()], guest: side, status: 'playing', joinedAt: now(), updatedAt: now() });
  }
  /* cb(match) on every change, cb(null) when it's gone, cb(null, why) when watching stopped. Returns a stop function. */
  function watch(id, cb) {
    return api().fs.onSnapshot(ref(id), (s) => { if (s.exists()) cb(toMatch(s)); else if (!s.metadata.fromCache) cb(null); },
      (e) => { console.warn('[live] watch', e && e.code); cb(null, (e && e.code) || 'error'); });
  }
  /* cb([matches]) with every match you are in; returns a stop function. */
  function mine(cb, fail) {
    const q = api().fs.query(col(), api().fs.where('players', 'array-contains', uid()));
    return api().fs.onSnapshot(q, (s) => {
      const list = s.docs.map(toMatch), old = list.filter((m) => m.status === 'done' && m.updatedAt && m.updatedAt < Date.now() - KEEP_DONE - 60000);
      old.forEach((m) => cancel(m.id).catch(() => {}));
      cb(list.filter((m) => old.indexOf(m) < 0));
    }, (e) => { console.warn('[live] list', e && e.code); if (fail) fail(e); });
  }
  /* A move (MosjesLiveRules.after). Resolves when the database took it; rejects when it refused. */
  const send = (id, patch) => api().fs.updateDoc(ref(id), Object.assign({ updatedAt: now() }, patch));
  const giveUp = (id, seat) => api().fs.updateDoc(ref(id), { status: 'done', end: 'giveup', winner: 1 - seat, turnOf: -1, updatedAt: now() });
  const cancel = (id) => api().fs.deleteDoc(ref(id));

  global.MosjesLiveStore = { ready, uid, create, get, join, watch, mine, send, giveUp, cancel };
})(window, window.MosjesSave);
