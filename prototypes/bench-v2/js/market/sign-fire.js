/* Bench v2: paid signing at the Weekend Trader online. The weekend's count for all players together is
   signWeeks/{week} { n, by }: only while he is in town, it goes up by 1, never past the limit, and only while the signer
   pays (firestore.rules). ONE transaction with the player's save (js/market/fire-act.js). Rules: js/app/signing.js.
   Same methods as js/market/sign-local.js. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const G = () => global.MosjesSigning;
  const R = () => global.MosjesRuil;
  const UNREACHABLE = 'Daggoe Van Obby could not be reached. Try again in a moment.';
  const AWAY = 'Daggoe Van Obby is not in town.';

  Fire.signInfo = async function (slabId) {
    try {
      await F.start();
      const h = R().hours(F.now()), doc = await F.fs().getDoc(F.ref('signWeeks/' + h.week));
      const p = global.MosjesSave.me(), s = (p && F.slabOf(p, slabId)) || null;
      return { open: h.open, left: G().left(doc.exists() ? doc.data().n : 0), free: G().free(p), perWeek: global.MosjesSinks.sign.perWeek,
        price: G().price(), prices: global.MosjesSinks.sign.prices, blocked: G().blocked(p, s) };
    } catch (e) {
      console.warn('[sign] info', e);
      return { error: UNREACHABLE };
    }
  };

  Fire.signSlab = async function (slabId, ink, look) {
    try { await F.start(); } catch (e) { return { error: UNREACHABLE }; }
    const week = R().hours(F.now()).week, ref = () => F.ref('signWeeks/' + week);
    const read = async (tx) => { const d = await tx.get(ref()); return { n: d.exists() ? d.data().n : 0 }; };
    return F.act({ world: false }, read, (c) => {
      const h = R().hours(c.now);
      if (!h.open || h.week !== week) F.stop(AWAY);
      const free = G().free(c.p) > 0;   // from a present: not one of the weekend's five, so signWeeks stays as it is
      if (!free && !G().left(c.n)) F.stop('No signatures left this weekend.');
      const r = G().apply(c.p, slabId, Math.random, c.now, ink, look);
      if (r.error) F.stop(r.error);
      if (free) return Object.assign({ left: G().left(c.n) }, r);
      c.tx.set(ref(), { n: c.n + 1, by: c.uid });
      F.ledger(c, -r.price, 'sink:signature', slabId);
      return Object.assign({ left: G().left(c.n + 1) }, r);
    });
  };

  /* Free: only your own save changes. */
  Fire.unsignSlab = async function (slabId, was) {
    try { await F.start(); } catch (e) { return { error: UNREACHABLE }; }
    return F.act({ world: false }, null, (c) => {
      const r = G().remove(c.p, slabId, was);
      if (r.error) F.stop(r.error);
      return r;
    });
  };
})(window);
