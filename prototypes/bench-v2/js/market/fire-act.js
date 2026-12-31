/* Bench v2 shared Slab Market, part 3: every money move is ONE Firestore transaction (SERVER.md §3).
   F.act(opts, reads, apply): reads market/world (opts.world), your player document and what reads(tx) asks for;
   apply(c) changes c.w (the world) and c.p (your player) and adds its own writes on c.tx; then the world and the player are
   written back in the same transaction. All of it happens or none of it does. F.stop('why') inside apply = nothing happens,
   the screen gets { error: 'why' } (for example "Someone was faster" when two friends buy the same slab).
   Your coins and slabs stay in your own player document (players/{uid}); nobody else ever writes it. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  const J = () => global.MosjesMarketJobs;

  F.stop = function (why) { const e = new Error(why); e.marketStop = true; throw e; };
  F.clone = (o) => JSON.parse(JSON.stringify(o));
  F.slabOf = (p, id) => (p.slabs || []).find((s) => s.id === id) || null;
  F.bare = (s) => { const c = F.clone(s); delete c.listing; delete c.isNew; delete c.inAt; delete c.heldUntil; delete c.undo; delete c.kind; delete c.price; delete c.owner; delete c.ownerName; delete c.markup; delete c.rival; delete c.rivalName; delete c.takeAt; delete c.pday; delete c.own; delete c.swapped; return c; };
  /* On the shelf a slab carries no price stamp: whoever buys it gets a new one (js/market/resale.js). */
  F.forShelf = (s) => { const c = F.bare(s); delete c.paid; return c; };
  /* Take a slab out of a vault (clears the showcase if it was that one). */
  F.removeSlab = function (p, id) {
    const i = (p.slabs || []).findIndex((s) => s.id === id);
    if (i < 0) return null;
    const s = p.slabs.splice(i, 1)[0];
    if (p.slabVault && p.slabVault.featured === id) p.slabVault.featured = null;
    return s;
  };
  F.addSlab = function (p, s) {
    p.slabs.push(s);
    p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault);
    if (!p.slabVault.featured) p.slabVault.featured = s.id;
  };
  /* A new slab the Market makes (Daily Deal, Trade offer); F.mint (js/market/fire-grade.js) gives it its cert and No. */
  F.newSlab = (c, o) => ({ id: 's' + c.now.toString(36) + Math.random().toString(36).slice(2, 6), cardId: o.cardId, grade: o.grade, at: c.now,
    scores: o.scores, finish: o.finish, holo: o.finish !== 'normal' });
  /* The resale wait and the 2-minute undo of a bought slab: js/market/buy-hold.js. */
  F.held = (c, s) => global.MosjesBuyHold.hold(s, c.now);
  F.holdMsg = (c, s) => global.MosjesBuyHold.holdMsg(s, c.now);
  /* Add a bought slab to the buyer, with its undo (call before the Heat of this buy is applied to c.w). */
  F.bought = function (c, got, kind, ref, price, back) {
    const B = global.MosjesBuyHold, half = kind === 'listing';
    F.addSlab(c.p, B.open(c.p, got, { kind, ref, price, t: c.now, sales: F.sales, back,
      fix: B.clamped(c.w.heat, global.MosjesMarketHeat.applySale(c.w.heat, got.cardId, 'buy', half), got.cardId, half) }));
  };
  F.sale = (c, id, rec) => c.tx.set(F.ref('sales/' + id), Object.assign({ t: c.now }, rec));
  /* A buy: the sale row also gets the server's time, which firestore.rules use for the 2-minute undo. */
  F.buySale = (c, id, rec) => F.sale(c, id, Object.assign({ undoFrom: F.fs().serverTimestamp() }, rec));
  F.ledger = (c, delta, reason, refId) => c.tx.set(F.fs().doc(F.col('coinLedger')), { playerId: c.uid, delta, reason, refId: refId || null, t: c.now });
  F.price = (w, cardId, g, finish, now) => J().price(w, cardId, g, finish || 'normal', now);   // the price on screen
  /* This very slab: also its place among the low numbers (js/market/low-no.js). */
  F.slabPrice = (w, s, now) => global.MosjesLowNo.price(F.price(w, s.cardId, +s.grade, s.finish, now), s);
  F.sellSlab = (w, s, now) => global.MosjesMarketPrices.sellFor(F.slabPrice(w, s, now), +s.grade, s.finish || 'normal');
  /* What the shop really pays today: from 100.000 on it bargains (js/market/bargain.js). */
  F.offerSlab = (w, s, now) => global.MosjesBargain.offer(F.sellSlab(w, s, now), s.cardId, s.finish, now, (w.dayOpen || {})[s.cardId]);
  /* What the shop pays for a slab like this now, and a Trade offer as it stands now. */
  F.sellOf = (w, cardId, g, finish, now) => global.MosjesMarketPrices.sellFor(F.price(w, cardId, g, finish, now), g, finish || 'normal');
  F.offered = (o) => Object.assign({}, o.get, global.MosjesToppers.numbered(o.get) ? { topper: global.MosjesToppers.stamp(F.dealNo(o.get)) } : null);   // the slab you get, with the No. it will have
  F.settle = (w, now, o, mine) => global.MosjesResale.settle(o, mine ? F.sellSlab(w, mine, now) : F.sellOf(w, o.askCard, o.askGrade, o.askFinish, now), F.sellSlab(w, F.offered(o), now));   // mine: your slab it asks for

  const offline = () => !global.navigator.onLine;
  F.FULL = 'The game’s server is too busy right now (its daily limit is used up). Nothing happened: your cards and coins are safe. Try again later.';
  const REST = 2 * 60 * 1000;   // after a "too busy": no new tries for this long, so a full server is not asked again and again
  /* Two friends at the same moment: the slower commit can be refused by the rules (its sale row already exists) before
     Firestore's own retry kicks in. Then try once more with fresh reads: it ends in "Someone was faster" or a clean retry. */
  F.act = async function (opts, reads, apply) {
    if (Date.now() < (F.restUntil || 0)) return { full: true, error: F.FULL };
    F.acting = (F.acting || 0) + 1;   // a hidden tab does not pause meanwhile (js/app/cloud/tab-pause.js)
    try {
      let r = await once(opts, reads, apply);
      if (r && r.full) F.restUntil = Date.now() + REST;
      if (r && r.denied) r = await once(opts, reads, apply);
      if (r && r.denied) delete r.denied;
      return r;
    } finally { F.acting--; }
  };
  async function once(opts, reads, apply) {
    try { await F.fresh(); } catch (e) { return { error: offline() ? 'You are offline. Buying and selling need a connection.' : 'The Market is not reachable right now.' }; }
    if (opts.player !== false) await Save.cloud.flush();
    try { await F.ensureTicked(); } catch (e) { console.warn('[market] catch-up', e); }
    const fs = F.fs(), uid = F.uid;
    try {
      const res = await fs.runTransaction(F.api().db, async (tx) => {
        const ws = opts.world ? await tx.get(F.ref('market/world')) : null;
        const ps = opts.player !== false ? await tx.get(F.ref('players/' + uid)) : null;
        const extra = reads ? await reads(tx) : {};
        if (ps && !ps.exists()) F.stop('Sign in first.');
        if (opts.world && !ws.exists()) F.stop('The Market is still starting. Try again in a moment.');
        const w = ws ? Object.assign(F.blankWorld(0), global.MosjesClean.world(ws.data())) : null;
        const now = Date.now() + ((w || F.world || {}).offset || 0);
        if (w) { w.heat = J().heatNow(w, now); w.lastTick = Math.max(w.lastTick, now); }
        const p = ps ? Object.assign(Save.defaults(), ps.data()) : null;
        if (p) { global.MosjesFinishNames.upgrade(p); global.MosjesRecall.mark(p); }
        const c = Object.assign({ tx, w, p, now, uid, name: p ? p.name : '' }, extra);
        const r = apply(c);
        if (w) tx.set(F.ref('market/world'), F.worldDoc(w));
        const doc = p ? Save.cloud.toDoc(p) : null;
        if (doc) tx.set(F.ref('players/' + uid), doc);
        return { r, doc };
      });
      if (res.doc) Save.cloud.adopt(res.doc);
      return res.r || {};
    } catch (e) {
      if (e && e.marketStop) return { error: e.message };
      if (e && e.code === 'permission-denied') return { denied: true, error: 'That did not work (no permission). Try again.' };
      /* The database's daily limit is used up (19 Dec 2026: "Quota exceeded", a bulk sale stood still at 0). Trying again
         does not help until the limit resets, so say so at once. Nothing of this move happened. */
      if (e && e.code === 'resource-exhausted') return { full: true, error: F.FULL };
      console.error('[market]', e);
      return { error: offline() ? 'You are offline. Buying and selling need a connection.' : 'That did not work (' + (e.code || e.message) + '). Try again.' };
    }
  }
})(window, window.MosjesSave);
