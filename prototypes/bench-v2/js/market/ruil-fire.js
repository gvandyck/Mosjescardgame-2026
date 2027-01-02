/* Bench v2: the Weekend Trader online. Same methods as js/market/ruil-local.js; rules: js/app/ruil.js.
   - ruilVisits/{week} { week, requests }: what he asks this weekend, written once by the first game that looks, so every
     player gets the same (also while one tab still runs older numbers).
   - ruilTrades/{uid}_{week}_{slot} { uid, week, slot, give, got, at }: one per player per request. firestore.rules check
     that the slabs given were in your save, leave it in the same write, and match what he asked.
   - weekendHold/{the trade's id} { from, slabs }: what he took. From `from` any player's game moves them to stock/
     (ids w-{trade}-{n}) and deletes this, in one write, so they come back exactly once.
   The trade is ONE transaction with your save (js/market/fire-act.js). */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const R = () => global.MosjesRuil;
  const UNREACHABLE = 'Daggoe Van Obby could not be reached. Try again in a moment.';

  /* This weekend's requests: read them, or put them up. */
  async function requests(week) {
    const ref = F.ref('ruilVisits/' + week);
    const had = await F.fs().getDoc(ref);
    if (had.exists()) return had.data().requests;
    try {
      return await F.fs().runTransaction(F.api().db, async (tx) => {
        const d = await tx.get(ref);
        if (d.exists()) return d.data().requests;
        const v = R().visit(week);
        tx.set(ref, v);
        return v.requests;
      });
    } catch (e) {
      const again = await F.fs().getDoc(ref);   // a friend was a moment faster
      if (again.exists()) return again.data().requests;
      throw e;
    }
  }

  Fire.ruilVisit = async function () {
    try {
      await F.start();
      const h = R().hours(F.now()), me = global.MosjesSave.me();
      /* The stored list is checked here, the one way into the screens and the trade. Broken: no request this visit. */
      const asked = h.open ? R().clean(await requests(h.week)) : [];
      return Object.assign(h, { requests: asked || [], broken: !asked, done: R().done(me, h.week) });
    } catch (e) {
      console.warn('[ruil] visit', e);
      return { error: UNREACHABLE };
    }
  };

  Fire.ruilTrade = async function (slot, slabIds) {
    const v = await Fire.ruilVisit();
    if (v.error) return v;
    if (!v.open) return { error: 'Daggoe Van Obby is not in town.' };
    const doc = () => F.ref('ruilTrades/' + F.uid + '_' + v.week + '_' + slot);
    const read = async (tx) => {
      const me = await tx.get(F.ref('players/' + F.uid)), did = await tx.get(doc());
      const stored = (me.exists() && me.data().slabs) || [];
      /* F.mint (js/market/fire-grade.js): the cert, and the "No." of a 10 (the Traded Slab is a 10, on the card's Wavey list).
         Its reads belong here, before any write; the slab is the prize of this request, as R().trade makes it. */
      const prize = (v.requests[slot] || {}).prize;
      return { raw: stored.filter((s) => (slabIds || []).indexOf(s.id) >= 0), did: did.exists(),
        mint: F.mint ? await F.mint(tx, { cardId: prize, grade: 10, finish: 'wavey', ruil: true }) : null };
    };
    return F.act({ world: true }, read, (c) => {
      const h = R().hours(c.now);
      if (!h.open || h.week !== v.week) F.stop('Daggoe Van Obby just left.');
      if (c.did) F.stop('You already did this one.');
      const make = (spec) => {
        const got = Object.assign(F.newSlab(c, spec), { holo: true, ruil: spec.ruil, signedBy: spec.signedBy, sign: spec.sign });
        return c.mint ? c.mint(got) : got;
      };
      const r = R().trade(c.p, { visit: { week: v.week, requests: v.requests }, slot, ids: slabIds, now: c.now, make,
        sellOf: (s) => F.sellSlab(c.w, s, c.now) });   // this very slab, its No. counted: what the screen adds up
      if (r.error) F.stop(r.error);
      c.tx.set(doc(), { uid: c.uid, week: v.week, slot, give: c.raw, got: r.slab, at: c.now });
      c.tx.set(F.ref('weekendHold/' + c.uid + '_' + v.week + '_' + slot),
        { from: c.now + global.MosjesSinks.ruil.holdDays * global.MosjesMarketTime.DAY, slabs: c.raw });
      return r;
    });
  };

  const release = (id) => F.fs().runTransaction(F.api().db, async (tx) => {
    const ref = F.ref('weekendHold/' + id), d = await tx.get(ref);
    if (!d.exists()) return;
    const now = F.now();
    d.data().slabs.forEach((s, i) => tx.set(F.ref('stock/w-' + id + '-' + i), Object.assign(R().shelved(s), { inAt: now })));
    tx.delete(ref);
  }).catch((e) => console.warn('[ruil] release', e));

  let releasing = null;
  F.releaseHeld = function () {
    if (!releasing) {
      const due = (F.holds || []).filter((h) => h.from <= F.now());
      releasing = (async () => { for (const h of due) await release(h.id); })().finally(() => { releasing = null; });
    }
    return releasing;
  };
  /* Goes along with the Market's other chores (js/market/npcs-fire.js takeDue). */
  const take = F.takeDue;
  F.takeDue = function () { F.releaseHeld(); return take ? take() : Promise.resolve(); };
})(window);
