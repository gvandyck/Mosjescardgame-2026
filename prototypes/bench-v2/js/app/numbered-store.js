/* Bench v2: the shared list of buyers of a numbered thing (js/app/numbered.js). Two backends, like the shared profiles:
   - Signed in: Firestore numbered/{key} { list: [uid, …] }, written in ONE transaction with your own player document, so
     firestore.rules can check you paid the price. Only added at the end.
   - ?local: the same list in localStorage, for the players on this device.
   MosjesNumberedStore.sold(key) → how many are sold (null = can't tell); buy(key) → { no } or { error }. Never rejects. */
(function (global, Save) {
  'use strict';
  const KEY = 'mosjes.benchv2.numbered';
  const N = () => global.MosjesNumbered;
  const cloud = () => Save.mode === 'cloud';
  const read = () => { try { return JSON.parse(global.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const ref = (a, key) => a.fs.doc(a.db, 'numbered', key);

  async function sold(key) {
    try {
      if (!cloud()) return (read()[key] || []).length;
      const a = Save.cloud.api(), s = await a.fs.getDoc(ref(a, key));
      return s.exists() ? s.data().list.length : 0;
    } catch (e) { console.warn('[numbered]', e); return null; }
  }

  function buyLocal(key) {
    const all = read();
    let out = { error: 'Sign in first.' };
    Save.changeMe((p) => { out = N().claim(p, all[key] || [], Save.current().id, key, Date.now()); });
    if (!out.error) {
      all[key] = out.list;
      try { global.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* private mode */ }
    }
    return out.error ? out : { no: out.no };
  }

  async function buyCloud(key) {
    const a = Save.cloud.api(), uid = Save.cloud.uid();
    await Save.cloud.flush();
    const out = await a.fs.runTransaction(a.db, async (tx) => {
      const player = a.fs.doc(a.db, 'players', uid);
      const ps = await tx.get(player), ns = await tx.get(ref(a, key));
      if (!ps.exists()) return { error: 'Sign in first.' };
      const p = Object.assign(Save.defaults(), ps.data());
      /* Its XP can bring a level that pays coins; the rules want exactly the price gone, so those coins come after. */
      const r = global.MosjesLevelReward.holdCoins(() => N().claim(p, ns.exists() ? ns.data().list : [], uid, key, Date.now()));
      if (r.error) return r;
      const doc = Save.cloud.toDoc(p);
      tx.set(player, doc);
      tx.set(ref(a, key), { list: r.list });
      return { no: r.no, doc };
    });
    if (out.doc) {
      Save.cloud.adopt(out.doc);
      Save.changeMe((p) => { global.MosjesLevel.settle(p); });   // the level's coins that waited
    }
    return out.error ? out : { no: out.no };
  }

  async function buy(key) {
    try { return cloud() ? await buyCloud(key) : buyLocal(key); }
    catch (e) { console.warn('[numbered] buy failed', e); return { error: 'That did not work. Check your connection and try again.' }; }
  }

  global.MosjesNumberedStore = { sold, buy };
})(window, window.MosjesSave);
