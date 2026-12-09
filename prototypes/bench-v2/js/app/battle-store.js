/* Bench v2: keeps the battle records (battle tracking, 9 Dec 2026). One door, two backends, like the market:
   - Signed in (cloud save): one document per fight in Firestore benchBattles/{uid}_{start time}. Create only: nobody changes or
     deletes it afterwards. You write your own; only the accounts on the allowlist (Gandalf) read them (firestore.rules).
   - ?local (one device, the Playwright specs): the last 500 records in localStorage.
   Writing is fire and forget: it runs after the fight screen, never waits, and a failure is only a console warning.
   MosjesBattles: finished(s) (called by boot.js when a fight ends), save(rec), all() → Promise<records[]> (rejects when not allowed). */
(function (global, Save) {
  'use strict';
  const KEY = 'mosjes.benchv2.battles', KEEP = 500, READ = 2000;
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  const uid = () => (Save.mode === 'cloud' ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id) || null;

  function readLocal() { try { const l = JSON.parse(global.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function writeLocal(list) { try { global.localStorage.setItem(KEY, JSON.stringify(list.slice(-KEEP))); } catch (e) { /* private mode */ } }

  function save(rec) {
    if (!rec) return false;
    if (cloud()) {
      const a = Save.cloud.api();
      Promise.resolve().then(() => a.fs.setDoc(a.fs.doc(a.db, 'benchBattles', rec.uid + '_' + rec.at), rec))
        .catch((e) => { if (global.console) global.console.warn('[battles] not saved', e && e.code); });
    } else {
      const list = readLocal();
      if (!list.some((r) => r.uid === rec.uid && r.at === rec.at)) { list.push(rec); writeLocal(list); }
    }
    return true;
  }

  /* A fight is over (boot.js UI.onGameOver). Never throws, never waits. */
  function finished(s) {
    try {
      const UI = global.UI, st = UI && UI.st, me = Save.current();
      if (!st || !me || !uid()) return false;
      const rec = global.MosjesBattleRecord.build(s, { mode: st.mode, auto: st.auto, decks: st.decksUsed, uid: uid(), name: me.name });
      return save(rec);
    } catch (e) {
      if (global.console) global.console.warn('[battles] not recorded', e);
      return false;
    }
  }

  /* Every record you may read, newest first. Online: the last 2000, only for the allowlist. */
  async function all() {
    if (!cloud()) return readLocal().slice().reverse();
    const a = Save.cloud.api(), q = a.fs.query(a.fs.collection(a.db, 'benchBattles'), a.fs.orderBy('at', 'desc'), a.fs.limit(READ));
    const snap = await a.fs.getDocs(q), out = [];
    snap.forEach((x) => out.push(x.data()));
    return out;
  }

  global.MosjesBattles = { finished, save, all, READ };
})(window, window.MosjesSave);
