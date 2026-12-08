/* Bench v2 shared Slab Market, part 6: the seller's side, run by the seller's own game (nobody writes another player's save).
   - A friend bought your listing → collect: the slab leaves your vault, the coins come in (one transaction; right away when you
     are online, else the next time you open the game). A small toast tells you.
   - Your listing ran out → it is taken off the board and the slab is unlocked.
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
    if (!l || l.seller !== c.uid) F.stop('That listing is not yours or is gone.');
    if (l.status === 'sold') F.stop('Too late: it just sold!');
    c.tx.delete(F.ref('listings/' + listingId));
    const s = F.slabOf(c.p, l.slab.id);
    if (s && s.listing === listingId) delete s.listing;
    return { cancelled: true, ranOut: !!ranOut };
  });
  /* A friend bought it: collect the coins, the slab leaves your vault. */
  F.collect = (listingId) => F.act({ world: false }, getDoc('listings/' + listingId, 'l'), (c) => {
    const l = c.l;
    if (!l || l.seller !== c.uid || l.status !== 'sold' || l.paid) F.stop('Already collected.');
    c.tx.update(F.ref('listings/' + listingId), { paid: true });
    F.removeSlab(c.p, l.slab.id);
    global.MosjesLedger.change(c.p, l.price, 'friend-sell');
    F.ledger(c, l.price, 'listing-sold', listingId);
    return { coins: l.price, buyerName: l.buyerName, cardId: l.slab.cardId };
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
      const undo = global.MosjesBuyHold.undoMs(), wait = l.status === 'sold' && !l.paid ? (l.soldAt || 0) + undo - now : 0;
      if (wait > 0 && wait <= undo + 60000) { clearTimeout(F.keepTimer); F.keepTimer = setTimeout(F.afterChange, wait + 500); }
      else if (l.status === 'sold' && !l.paid) once(l.id, () => F.collect(l.id).then((r) => {
        if (r.coins) toast((r.buyerName || 'A friend') + ' bought your ' + global.MosjesMarketUI.cardName(r.cardId) + ': +' + r.coins + ' coins');
      }));
      else if (l.status === 'open' && l.ends <= now) once(l.id, () => F.unlist(l.id, true));
    });
    if (!F.healed) {
      F.healed = true;
      const live = new Set(F.myListings.filter((l) => l.status === 'open' || (l.status === 'sold' && !l.paid)).map((l) => l.id));
      const stale = Save.me().slabs.filter((s) => s.listing && !live.has(s.listing) && !F.made.has(s.listing));
      if (stale.length) Save.changeMe((p) => { p.slabs.forEach((s) => { if (s.listing && !live.has(s.listing) && !F.made.has(s.listing)) delete s.listing; }); });
    }
  };
  /* Every change in the live copies: settle what is ours. */
  F.afterChange = () => { if (F.ready) F.ready.then(F.keep, () => {}); };
})(window, window.MosjesSave);
