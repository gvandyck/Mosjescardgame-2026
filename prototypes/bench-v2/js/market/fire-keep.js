/* Bench v2 shared Slab Market, part 6: the seller's side, run by the seller's own game (nobody writes another player's save).
   - A friend bought your listing → collect: the slab leaves your vault, the coins come in (one transaction; right away when you
     are online, else the next time you open the game). A small toast tells you.
   - A listing never runs out (Gandalf, 18 Dec): it stays until you cancel it or a friend buys it; an old `ends` is ignored.
   - Cancel → the same, by hand (F.unlist).
   - Once per sign-in (the move from the old one-device market, Gandalf 3 Dec: "start fresh"): a slab marked "For sale" whose
     listing is not on the shared board is unlocked. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  const busy = new Set();
  const getDoc = (path, key) => async (tx) => { const s = await tx.get(F.ref(path)); return { [key]: s.exists() ? Object.assign({}, s.data(), { id: s.id }) : null }; };
  function toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 5000);
  }

  /* Take a listing off the board (cancel, or it ran out): delete it and unlock the slab. */
  F.unlist = (listingId, ranOut) => F.act({ world: false }, getDoc('listings/' + listingId, 'l'), (c) => {
    const l = c.l;
    if (l && l.seller !== c.uid) F.stop('That listing is not yours.');
    if (l && l.status === 'sold') F.stop('Too late: it just sold!');
    if (l) c.tx.delete(F.ref('listings/' + listingId));   // already gone: only unlock the slab below, so it is never stuck
    if (l && global.MosjesRawListing.isRaw(l)) global.MosjesSwap.addCards(c.p, [l.card]);   // a raw card comes back (21 Dec)
    (c.p.slabs || []).forEach((s) => { if (s.listing === listingId) delete s.listing; });
    return { cancelled: true, ranOut: !!ranOut };
  });
  /* A friend bought it: collect the coins, the slab leaves your vault. */
  F.collect = (listingId) => F.act({ world: false }, getDoc('listings/' + listingId, 'l'), (c) => {
    const l = c.l;
    if (!l || l.seller !== c.uid || l.status !== 'sold' || l.paid) F.stop('Already collected.');
    c.tx.update(F.ref('listings/' + listingId), { paid: true });
    if (l.slab) F.removeSlab(c.p, l.slab.id);   // a raw card already left the save when it was listed
    global.MosjesLedger.change(c.p, l.price, 'friend-sell');
    F.ledger(c, l.price, 'listing-sold', listingId);
    return { coins: l.price, buyerName: l.buyerName, raw: !l.slab, cardId: global.MosjesRawListing.cardIdOf(l) };
  });

  function once(id, run) {
    if (busy.has(id)) return;
    busy.add(id);
    run().finally(() => busy.delete(id));
  }
  F.keep = function () {
    if (!F.uid || !Save.cloud || Save.cloud.uid() !== F.uid || !Save.me()) return;
    const now = F.now();
    F.myListings.forEach((l) => {
      /* A buyer has 2 minutes to undo (js/market/buy-hold.js): collect after that. */
      const undo = global.MosjesBuyHold.undoMs(), wait = l.status === 'sold' && !l.paid && l.slab ? (l.soldAt || 0) + undo - now : 0;
      if (wait > 0 && wait <= undo + 60000) { clearTimeout(F.keepTimer); F.keepTimer = setTimeout(F.afterChange, wait + 500); }
      else if (l.status === 'sold' && !l.paid) once(l.id, () => F.collect(l.id).then((r) => {
        if (r.coins) toast((r.buyerName || 'A friend') + ' bought your ' + global.MosjesMarketUI.cardName(r.cardId) + ': +' + r.coins + ' coins');
      }));
    });
    if (!F.healed) {
      F.healed = true;
      const live = new Set(F.myListings.filter((l) => l.status === 'open' || (l.status === 'sold' && !l.paid)).map((l) => l.id));
      const ids = [...new Set(Save.me().slabs.filter((s) => s.listing && !live.has(s.listing) && !F.made.has(s.listing)).map((s) => s.listing))];
      /* Ask the server about each one first: the live copy can lag behind a listing made a moment ago (or on another
         device), and unlocking a slab that is still listed is how a slab got "For sale" twice (18 Dec 2026). */
      if (ids.length) Promise.all(ids.map((id) => (F.fs().getDocFromServer || F.fs().getDoc)(F.ref('listings/' + id)).then((d) => {
        const l = d.exists() ? d.data() : null;
        return l && l.seller === F.uid && (l.status === 'open' || (l.status === 'sold' && !l.paid)) ? null : id;
      }, () => null))).then((out) => {
        const gone = new Set(out.filter(Boolean));
        if (gone.size) Save.changeMe((p) => { p.slabs.forEach((s) => { if (s.listing && gone.has(s.listing)) delete s.listing; }); });
      });
    }
  };
  /* Every change in the live copies: settle what is ours. */
  F.afterChange = () => { if (F.ready) F.ready.then(F.keep, () => {}); };
})(window, window.MosjesSave);
