/* Bench v2: broken numbers online (the rule: js/market/low-no.js). ONE document, market/broken { nos: { key: [no, …] }, last: { key, no } },
   live in the small copies (js/market/fire-mirror.js → F.broken). Every write adds one number at the end (firestore.rules).
   A break happens in your own save first, so it waits on this device until the list has it: offline or refused, it goes
   again a little later, when the connection is back, and each time the Market is read.
   Also the next No. of a Daily Deal 10 (F.dealNo): its price counts the number it will get. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const Tp = () => global.MosjesToppers;
  const WAIT = 'mosjes.broken.wait', KEEP = 5 * 60e3;
  const waiting = () => { try { return JSON.parse(global.localStorage.getItem(WAIT) || '[]'); } catch (e) { return []; } };
  const keep = (l) => { try { global.localStorage.setItem(WAIT, JSON.stringify(l)); } catch (e) { /* private mode */ } };

  let sending = null, tries = 0;
  F.sendBroken = function () {
    if (sending || !waiting().length || !global.navigator.onLine) return sending || Promise.resolve();
    sending = (async () => {
      for (const x of waiting()) {
        const r = await F.grading(async (tx) => {
          const ref = F.ref('market/broken'), d = await tx.get(ref), nos = (d.exists() && d.data().nos) || {};
          const list = global.MosjesLowNo.add(nos, x.key, x.no), now = list ? Object.assign({}, nos, { [x.key]: list }) : nos;
          if (list) tx.set(ref, { nos: now, last: x });
          return { nos: now };
        });
        if (r.error) { if (tries++ < 4) setTimeout(F.sendBroken, 5000 * tries); return; }
        tries = 0;
        F.broken = r.nos;   // the live copy can take a minute after a lost connection
        F.changed();
        keep(waiting().filter((y) => y.key !== x.key || y.no !== x.no));
      }
    })().finally(() => { sending = null; });
    return sending;
  };
  global.addEventListener('online', () => { tries = 0; F.sendBroken(); });
  Fire.breakNo = function (slab, no) {
    keep(waiting().concat([{ key: Tp().key(slab), no }]));
    return F.sendBroken().then(() => ({}));
  };

  const next = {};   // key → { at, no }
  /* Look up the next No. of these deals (only an unsold 10 costs a read, kept 5 minutes). */
  F.readDealNos = (deals) => Promise.all(deals.filter((d) => !d.soldTo && Tp().numbered(d)).map(async (d) => {
    const key = Tp().key(d);
    if (next[key] && Date.now() - next[key].at < KEEP) return;
    const r = await Fire.nextNo(d);
    if (r.no) next[key] = { at: Date.now(), no: r.no };
  }));
  /* Not known (yet): No. 1, so a deal never costs more than its tile said. */
  F.dealNo = (d) => (Tp().numbered(d) ? (next[Tp().key(d)] || { no: 1 }).no : 0);
})(window);
