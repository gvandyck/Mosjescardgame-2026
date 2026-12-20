/* Bench v2: the loose-card summary, market/looseIndex (20 Dec 2026, the free daily reads ran out; Gandalf: "build the
   summary doc"). The Market screens need, per card and finish, only how many copies the shop holds and what the record
   asks; that is one document instead of ~300 loose/{cardId_finish} records.
   market/looseIndex { recs: { 'cardId_finish': { c: cardId, f: finish, n: copies, ask } } }. Every move that writes a
   loose record writes its entry in the same transaction; firestore.rules refuses a loose write whose entry does not match.
   The copies themselves (their uids, for Track) are read only for the records asked for, and only when an entry changed.
   MosjesFire: INDEX (path) · looseEntry(rec) · looseFromIndex(data) → records with list = n placeholders ·
   seedLooseIndex() (once, when it is missing: reads every loose record) · looseFull(keep(cardId)) → the full records. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  if (!F) return;
  const INDEX = 'market/looseIndex';
  const Clean = () => global.MosjesClean;
  F.INDEX = INDEX;
  F.looseEntry = (rec) => ({ c: rec.cardId, f: rec.finish, n: rec.list.length, ask: rec.ask });

  /* What the screens read (L.groups, supply counts): the same shape as a record, the copies left out. */
  F.looseFromIndex = function (data) {
    const recs = (data && data.recs) || {};
    return Object.keys(recs).map((k) => {
      const e = recs[k] || {};
      return F.named({ id: k, cardId: e.c, finish: e.f, ask: e.ask, list: Array.from({ length: Math.max(0, e.n | 0) }, () => ({})) });
    }).filter((x) => x.list.length && typeof x.cardId === 'string' && typeof x.finish === 'string' && Clean().card(x.cardId) && !global.MosjesRecall.about(x));
  };

  /* The first visit after this change: build the summary from the records (one time, ~300 reads). */
  let seeding = null;
  F.seedLooseIndex = function () {
    if (!seeding) {
      seeding = (async () => {
        const fs = F.fs(), recs = {};
        (await fs.getDocs(F.col('loose'))).forEach((d) => { const x = d.data(); if (Array.isArray(x.list) && typeof x.cardId === 'string' && typeof x.finish === 'string' && Number.isInteger(x.ask)) recs[d.id] = F.looseEntry(x); });
        await fs.runTransaction(F.api().db, async (tx) => {
          if ((await tx.get(F.ref(INDEX))).exists()) return;   // somebody else was first
          tx.set(F.ref(INDEX), { recs });
        });
      })().finally(() => { seeding = null; });
    }
    return seeding;
  };

  /* The full records (with their copies) of the cards keep(cardId) wants; read again only when its entry changed. */
  const full = {};
  F.looseFull = async function (keep) {
    const fs = F.fs(), want = (F.loose || []).filter((r) => keep(r.cardId));
    await Promise.all(want.map(async (r) => {
      const sig = r.list.length + '|' + r.ask;
      if (full[r.id] && full[r.id].sig === sig) return;
      const s = await fs.getDoc(F.ref('loose/' + r.id));
      const d = s.exists() ? F.named(Object.assign({}, s.data(), { id: s.id })) : null;
      full[r.id] = { sig, rec: d && Clean().loose(d) ? d : null };
    }));
    return want.map((r) => full[r.id] && full[r.id].rec).filter(Boolean);
  };
})(window);
