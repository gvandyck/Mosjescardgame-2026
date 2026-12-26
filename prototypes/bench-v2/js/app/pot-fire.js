/* Bench v2 Daily spin: the jackpot online, shared by all friends: spinPot/pot { coins } (firestore.rules). Same methods
   as js/app/pot.js. Winning is ONE transaction with your own save, so two winners can never take the same pot. */
(function (global, Save) {
  'use strict';
  const P = global.MosjesPot;
  if (!Save || Save.mode !== 'cloud') return;
  const STEP = 5000;   // firestore.rules, spinPot: grows()
  const R = () => global.MosjesWheelRules;
  const api = () => Save.cloud.api();
  const ref = (a) => a.fs.doc(a.db, 'spinPot', 'pot');
  const inPot = (snap) => (snap.exists() ? snap.data().coins : R().POT_START);
  let value = null, forUid = null, stop = null, heldFor = null;
  /* A hidden tab stops listening (js/app/cloud/tab-pause.js); the next look at the amount listens again. */
  if (global.MosjesTabPause) global.MosjesTabPause.add('pot', () => { if (stop) stop(); stop = null; forUid = null; }, () => { if (heldFor) listen(); });

  function listen() {
    const uid = Save.cloud.uid(), a = api();
    if (!uid || !a || uid === forUid) return;
    if (stop) stop();
    if (uid !== heldFor) value = null;   // back from a pause: the last amount stands in until the answer
    forUid = uid; heldFor = uid;
    stop = a.fs.onSnapshot(ref(a), (s) => { value = inPot(s); P.tell(); },
      (e) => { console.warn('[pot] not readable', e && e.code); forUid = null; });
  }
  P.amount = () => { listen(); return value; };
  P.add = (cost) => {
    const share = R().potShare(cost), a = api();
    if (!(share > 0) || !a) return;
    /* The rules take at most 5000 at a time; several booster boxes at once add more, so that goes in steps. */
    const step = async (left) => {
      const part = Math.min(left, STEP);
      await a.fs.runTransaction(a.db, async (tx) => { tx.set(ref(a), { coins: inPot(await tx.get(ref(a))) + part }); });
      if (left > part) await step(left - part);
    };
    step(share).catch((e) => console.warn('[pot] share not added', e && e.code));
  };
  P.claim = async (apply) => {
    const a = api(), uid = Save.cloud.uid();
    if (!a || !uid) return null;
    try {
      await Save.cloud.flush();   // the transaction starts from the latest save
      let doc = null, coins = 0;
      await a.fs.runTransaction(a.db, async (tx) => {
        const mine = a.fs.doc(a.db, 'players', uid);
        const save = await tx.get(mine), pot = await tx.get(ref(a));
        doc = null;
        if (!save.exists()) return;
        const p = Object.assign(Save.defaults(), save.data(), { id: uid });
        coins = inPot(pot);
        if (!apply(p, coins)) return;
        doc = Save.cloud.toDoc(p);
        tx.set(mine, doc);
        tx.set(ref(a), { coins: R().POT_START });
      });
      if (!doc) return null;
      Save.cloud.adopt(doc);
      return coins;
    } catch (e) {
      console.warn('[pot] jackpot not taken', e && e.code);
      return null;
    }
  };
})(window, window.MosjesSave);
