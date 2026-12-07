/* Bench v2 Slab Market: undoBuy for the local market (rules: js/market/buy-hold.js). Money back, the Heat back, the thing
   back where it came from (shelf, Daily Deal or the friend's listing), the sale out of the history. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const Local = global.LocalMarketService;
  const B = () => global.MosjesBuyHold;
  const fail = (error) => Promise.resolve({ error });
  const plain = (s) => { const c = JSON.parse(JSON.stringify(s)); delete c.undo; delete c.heldUntil; delete c.listing; delete c.isNew; return c; };

  /* The seller gives the coins back and gets the slab back, still listed. false = they can't. */
  function sellerBack(l) {
    if (String(l.seller).indexOf('bot:') === 0) return true;
    const cur = Save.current(), prof = Save.profiles().find((x) => x.id === l.seller);
    if (!prof || (cur && cur.id === l.seller) || (prof.coins || 0) < l.price) return false;
    const slabs = (prof.slabs || []).concat([Object.assign(plain(l.slab), { listing: l.id })]);
    return !!Save.update(l.seller, { coins: prof.coins - l.price, slabs });
  }

  Local.undoBuy = function (slabId) {
    W.tick();
    const st = W.load(), p = Save.me(), s = p && p.slabs.find((x) => x.id === slabId);
    if (!s) return fail('That slab is not in your vault.');
    const why = B().blocked(s, p.id, st.sales, W.now());
    if (why) return fail(why);
    const u = s.undo;
    const i = st.sales.findIndex((x) => Math.abs(x.t - u.t) < 5000 && x.buyer === p.id && x.cardId === s.cardId && x.price === u.price);
    if (u.kind === 'listing') {
      if (!u.back || !sellerBack(u.back)) return fail('Too late: the seller already spent your coins.');
      st.listings.push(u.back);
    } else if (u.kind === 'market') {
      const owner = u.back.owner;   // the trader who sold it gives your coins back, if they still have them
      if (owner) {
        const wallets = W.wallets();
        if ((wallets.coins[owner] || 0) < u.price) return fail('Too late: the trader already spent your coins.');
        wallets.coins[owner] -= u.price;
      }
      st.stock.push(u.back);   // exactly as it was: seller, markup, rival and clock
    } else {
      const d = st.deals.find((x) => x.id === u.ref);
      if (d) { d.soldTo = null; delete d.soldName; }
    }
    Save.changeMe((x) => {
      x.slabs = x.slabs.filter((y) => y.id !== slabId);
      if (x.slabVault && x.slabVault.featured === slabId) x.slabVault.featured = null;
      x.coins += u.price;
    });
    if (i >= 0) st.sales.splice(i, 1);
    st.heat = B().heatBack(st.heat, s.cardId, u);
    W.save();
    return Promise.resolve({ coins: u.price });
  };
})(window, window.MosjesSave);
