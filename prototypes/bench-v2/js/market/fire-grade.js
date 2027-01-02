/* Bench v2 shared Slab Market: the two numbers a slab carries, both handed out inside a transaction (firestore.rules).
   - Cert: one shared counter, market/certs { n }, up by exactly 1 per write. Every slab ever made has its own.
   - No.: every grade 10, per card and version: toppers/{cardId_finish} { finish, list }, only ever added to (js/market/toppers.js).
   FirestoreMarketService.claimCert() / claimTopper(slab) for your own cards; F.mint(tx, kind) for a slab the Market makes. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const Tp = () => global.MosjesToppers;
  const UNREACHABLE = 'The grader could not be reached. Try again in a moment.';

  /* The Traded Slabs' old numbers count on the card's Wavey list (js/market/toppers.js): copy what is missing, one entry
     per write, each in a transaction of its own. Once per list per visit; 1 read when there is nothing to copy. */
  const joined = new Set();
  const listIn = (d) => Tp().listOf(d.exists() && d.data());
  F.joinNos = async function (key) {
    const from = Tp().oldKey(key);
    if (!from || joined.has(key)) return;
    const old = listIn(await F.fs().getDoc(F.ref('toppers/' + from)));
    for (let more = old.length > 0; more;) {
      more = await F.fs().runTransaction(F.api().db, async (tx) => {
        const ref = F.ref('toppers/' + key), list = Tp().fill(listIn(await tx.get(ref)), old);
        if (list) tx.set(ref, { finish: 'vissa', list });
        return !!list;
      });
    }
    joined.add(key);
  };

  /* Read a 10's list now (all reads of a transaction come before its writes); the answer writes it:
     number(slab, holder) puts the No. on the slab. holder = what stands in the list (default: the slab's id). */
  async function readNumber(tx, kind) {
    if (!Tp().numbered(kind)) return () => null;
    await F.joinNos(Tp().key(kind));
    const ref = F.ref('toppers/' + Tp().key(kind)), had = listIn(await tx.get(ref));
    return (slab, holder) => {
      const r = Tp().claim(had, holder || slab.id);
      if (r.ids.length > had.length) tx.set(ref, { finish: Tp().stored(Tp().finishOf(kind)), list: r.ids });
      slab.topper = Tp().stamp(r.no);
      return r.no;
    };
  }
  async function readCert(tx) {
    const ref = F.ref('market/certs'), doc = await tx.get(ref);
    const n = ((doc.exists() && doc.data().n) || 0) + 1;
    return () => { tx.set(ref, { n }, { merge: true }); return n; };
  }
  /* For a new slab of this kind { cardId, grade, finish }: mint(slab, holder) gives it its cert and, for a 10, its No. */
  F.mint = async function (tx, kind) {
    const cert = await readCert(tx), number = await readNumber(tx, kind), pop = F.popRead ? await F.popRead(tx) : null;   // the population (js/market/fire-pop.js)
    return (slab, holder) => { slab.cert = cert(); number(slab, holder); if (pop) pop(slab); return slab; };
  };

  /* One transaction of its own. Two at the same moment: the rules can refuse the slower one before Firestore's own retry
     kicks in, so try again. A claim that stays refused or gets no answer is an error the player sees, never silent. */
  F.grading = async function (run) {
    for (let again = 3; ; again--) {
      try {
        await F.start();
        return await F.fs().runTransaction(F.api().db, run);
      } catch (e) {
        if (e && e.code === 'permission-denied' && again) continue;
        console.warn('[market] grader', e);
        return { error: UNREACHABLE };
      }
    }
  };

  Object.assign(Fire, {
    /* The cert for a card you send to grading. */
    claimCert() {
      if (!global.navigator.onLine) return Promise.resolve({ error: UNREACHABLE });
      return F.grading(async (tx) => ({ cert: (await readCert(tx))() }));
    },
    /* A card back from the grader, ungraded (js/app/grade-cancel.js): one transaction on the newest save, so a second tab or
       device finds it gone. Offline: nothing happens. { cardId } or { error }. */
    cancelGrading(id) {
      if (!global.navigator.onLine) return Promise.resolve({ error: UNREACHABLE });
      return F.act({ world: false }, null, (c) => {
        const r = global.MosjesGradeCancel.take(c.p, id);
        return r.error ? F.stop(r.error) : r;
      });
    },
    /* The No. this slab would get next, nothing claimed (the Trader's "You get" preview). { no } or {}. */
    async nextNo(slab) {
      if (!Tp().numbered(slab)) return {};
      try {
        await F.start();
        const key = Tp().key(slab), from = Tp().oldKey(key), read = (k) => F.fs().getDoc(F.ref('toppers/' + k)).then(listIn);
        const [list, old] = await Promise.all([read(key), from && !joined.has(key) ? read(from) : []]);
        return { no: Tp().next(list, old) };
      } catch (e) { return {}; }
    },
    /* The No. for a 10 you reveal, or one in your vault without it. Asking twice gives the same number. */
    claimTopper(slab) {
      if (!Tp().numbered(slab)) return Promise.resolve({});
      return F.grading(async (tx) => ({ no: (await readNumber(tx, slab))({}, slab.id) }));
    }
  });
})(window);
