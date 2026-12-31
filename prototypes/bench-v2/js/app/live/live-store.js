/* Bench v2 friend match: the only file of it that talks to the database (benchMatches/{id}, firestore.rules).
   Cloud save only. Times come back as milliseconds (null while the database hasn't stamped them yet). */
(function (global, Save) {
  'use strict';
  /* Finished matches are tidied away after a month: each player collects their reward from it first (live-reward.js).
     The rules allow it after a week. */
  const KEEP_DONE = 30 * 86400000;

  const api = () => Save.cloud.api();
  const uid = () => Save.cloud.uid();
  const ready = () => Save.mode === 'cloud' && !(Save.cloud && Save.cloud.looking()) && !!(Save.cloud && api() && uid());
  const col = () => api().fs.collection(api().db, 'benchMatches');
  const ref = (id) => api().fs.doc(api().db, 'benchMatches', id);
  const now = () => api().fs.serverTimestamp();

  const millis = (t) => (t && t.toMillis ? t.toMillis() : null);
  function toMatch(snap) {
    const d = snap.data();
    return Object.assign({}, d, { id: snap.id, joinedAt: millis(d.joinedAt), updatedAt: millis(d.updatedAt), createdAt: millis(d.createdAt),
      pending: !!(snap.metadata && snap.metadata.hasPendingWrites), cached: !!(snap.metadata && snap.metadata.fromCache) });
  }

  const gone = new Set();   // matches taken away from this phone
  /* A new open match with your side in it → its id. Without `to` it's for whoever has the link (the id is the secret);
     with to = { uid, name } only that friend can take it. `id` fixes the id (a rematch). */
  async function create(side, to, id) {
    const r = id ? ref(id) : api().fs.doc(col());
    await api().fs.setDoc(r, Object.assign({ v: 1, players: to ? [uid(), to.uid] : [uid()], host: side, guest: null, status: 'open', moves: [],
      state: '', turnOf: -1, turn: 0, winner: null, end: '', createdAt: now(), joinedAt: null, updatedAt: now() }, to ? { toName: to.name } : null));
    gone.delete(r.id);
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
  const cancel = (id) => { gone.add(id); return api().fs.deleteDoc(ref(id)); };
  const cancelled = (id) => gone.has(id);

  /* "I'm here": benchOnline/{uid}, the time set by the database. */
  const beat = (look) => api().fs.setDoc(api().fs.doc(api().db, 'benchOnline', uid()), Object.assign({ at: now() }, look));
  /* cb({ uid: { at, pic, frame } }) on every change; returns a stop function. */
  function watchOnline(cb) {
    return api().fs.onSnapshot(api().fs.collection(api().db, 'benchOnline'), (s) => {
      const map = {};
      s.docs.forEach((x) => { const d = x.data(); map[x.id] = { at: millis(d.at) || Date.now(), pic: d.pic, frame: d.frame }; });
      cb(map);
    }, (e) => console.warn('[live] online', e && e.code));
  }

  global.MosjesLiveStore = { ready, uid, create, get, join, watch, mine, send, giveUp, cancel, cancelled, beat, watchOnline };
})(window, window.MosjesSave);
