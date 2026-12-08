/* Bench v2: everyone's coin totals for Gandalf (coin sinks phase 0, 8 Dec 2026).
   Signed in: your last 7 days of totals go to Firestore ledgerTotals/{uid} { name, updatedAt, days }, a few seconds after
   they change. Only the accounts on the allowlist can read that collection (firestore.rules), never your friends.
   ?local: the profiles on this device. MosjesLedgerShare: summary(p), publish(), all() → [{ key, name, in, out, by }]. */
(function (global, Save) {
  'use strict';
  const L = () => global.MosjesLedger;
  const days = () => global.MosjesSinks.ledger.shareDays;
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  let lastSig = null, timer = null;

  function summary(p) {
    const mine = {};
    L().sum(p.ledger, days()).days.forEach((t) => { mine[t.day] = { in: t.in, out: t.out, by: t.by }; });
    return { name: String(p.name || '?').slice(0, 20), updatedAt: Date.now(), days: mine };
  }
  async function publish() {
    if (!cloud() || !Save.me()) return false;
    const d = summary(Save.me()), sig = JSON.stringify(d.days);
    if (sig === lastSig || (lastSig === null && sig === '{}')) return false;   // nothing to say yet
    const was = lastSig; lastSig = sig;
    try { const a = Save.cloud.api(); await a.fs.setDoc(a.fs.doc(a.db, 'ledgerTotals', Save.cloud.uid()), d); return true; }
    catch (e) { lastSig = was; console.warn('[ledger] publish failed', e); return false; }
  }
  const row = (key, name, ledger) => { const s = L().sum(ledger, days()); return { key, name, in: s.in, out: s.out, by: s.by }; };
  /* Rejects when this account may not look. */
  async function all() {
    let rows;
    if (!cloud()) rows = Save.profiles().map((p) => row(p.id, p.name, p.ledger));
    else {
      const a = Save.cloud.api(), snap = await a.fs.getDocs(a.fs.collection(a.db, 'ledgerTotals'));
      rows = [];
      snap.forEach((x) => { rows.push(row(x.id, x.data().name, x.data())); });
    }
    return rows.sort((a, b) => b.in - a.in);
  }

  global.MosjesLedgerShare = { summary, publish, all };
  if (Save.cloud && Save.cloud.onChange) Save.cloud.onChange(() => { if (!timer) timer = global.setTimeout(() => { timer = null; publish(); }, 5000); });
})(window, window.MosjesSave);
