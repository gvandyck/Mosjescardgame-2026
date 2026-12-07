/* Bench v2: shared profiles (Gandalf, 6 Dec 2026: "do we already have a shared profile page?" → "Yes: friends can open it").
   One door, two backends, like the Auto battle pool (js/app/autobattle-pool.js):
   - Signed in (the cloud save): your Profile's summary is published to Firestore benchProfiles/{uid}
     { name, updatedAt, worth {total, cards, slabs, coins}, owned, total, slabs, wins, losses, games, packsOpened, showcase [≤3 slabs] }.
     (packsOpened since 7 Dec: profiles published before that don't have it.)
     Everyone signed in reads them; only you write yours (firestore.rules). Your real save stays private.
   - ?local (one device, the Playwright specs): the other players on this device are the friends.
   MosjesShare: summary(p), publish(), list() → [{ key, ...summary }], get(key). Never rejects. */
(function (global, Save) {
  'use strict';
  let lastSig = null;   // what we published last, so an unchanged profile is not written again
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  const myKey = () => (Save.mode === 'cloud' ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const int = (n) => Math.max(0, Math.round(+n || 0));

  /* The public summary of a player (the same numbers as their Profile page). */
  function summary(p) {
    const W = global.MosjesWorth.of(p), all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [], st = p.stats || {};
    const open = Object.assign({}, p, { slabs: (p.slabs || []).filter((s) => !global.MosjesCopies.secret(s.finish)) });   // friends never see a secret version
    const show = global.MosjesProfile ? global.MosjesProfile.chosen(open) : [];
    return {
      name: String(p.name || '?').slice(0, 20), updatedAt: Date.now(),
      worth: { total: int(W.total), cards: int(W.cards.coins), slabs: int(W.slabs.coins), coins: int(W.coins) },
      owned: all.filter((c) => ((p.collection || {})[c.id] || 0) > 0).length, total: all.length, slabs: (p.slabs || []).length,
      wins: int(st.wins), losses: int(st.losses), games: int(st.games), packsOpened: int(global.MosjesPacksOpened.of(p)),
      showcase: show.map((x) => {
        const s = x.s, o = { cardId: s.cardId, grade: +s.grade, finish: s.finish || (s.holo ? 'holo' : 'normal'), cert: Number.isInteger(s.cert) && s.cert >= 0 ? s.cert : 0 };
        if (s.scores) { o.scores = {}; ['centering', 'corners', 'surface', 'print', 'v'].forEach((k) => { if (typeof s.scores[k] === 'number') o.scores[k] = s.scores[k]; }); }
        return o;
      })
    };
  }
  /* A profile published before a version became secret may still show it: not to a friend. */
  const open = (d) => Object.assign(d, { showcase: (d.showcase || []).filter((s) => !global.MosjesCopies.secret(s.finish)) });
  const ref = (uid) => { const a = Save.cloud.api(); return a.fs.doc(a.db, 'benchProfiles', uid); };

  const Share = {
    summary,
    /* Put your profile online (cloud only) when it changed since the last time. */
    async publish() {
      if (!cloud() || !Save.me()) return false;
      const d = summary(Save.me()), sig = JSON.stringify(Object.assign({}, d, { updatedAt: 0 }));
      if (sig === lastSig) return false;
      const was = lastSig; lastSig = sig;   // claim it first: two quick renders must not both write
      try { await Save.cloud.api().fs.setDoc(ref(Save.cloud.uid()), d); return true; }
      catch (e) { lastSig = was; console.warn('[profile] publish failed', e); return false; }
    },
    /* Everyone else's profile, newest first. */
    async list() {
      const me = myKey();
      try {
        if (!cloud()) return Save.profiles().filter((p) => p.id !== me).map((p) => Object.assign({ key: p.id }, summary(Object.assign(Save.defaults(), p))));
        const a = Save.cloud.api(), snap = await a.fs.getDocs(a.fs.collection(a.db, 'benchProfiles')), out = [];
        snap.forEach((x) => { if (x.id !== me) out.push(Object.assign({ key: x.id }, open(x.data()))); });
        return out.sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
      } catch (e) { console.warn('[profile] friends did not load', e); return []; }
    },
    async get(key) {
      try {
        if (!cloud()) { const p = Save.profiles().find((x) => x.id === key); return p ? Object.assign({ key }, summary(Object.assign(Save.defaults(), p))) : null; }
        const s = await Save.cloud.api().fs.getDoc(ref(key));
        return s.exists() ? Object.assign({ key }, open(s.data())) : null;
      } catch (e) { console.warn('[profile] friend did not load', e); return null; }
    },
    /* Tests only. */
    reset() { lastSig = null; }
  };
  global.MosjesShare = Share;
})(window, window.MosjesSave);
