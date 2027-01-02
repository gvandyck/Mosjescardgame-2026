/* Bench v2 shared Slab Market, part 5: the money moves of FirestoreMarketService, each ONE transaction (js/market/fire-act.js).
   Sale ids are fixed per thing sold ('Q'/'S' + stock id, 'L' + listing id, 'D' + deal id), so firestore.rules can check that a
   slab, listing or deal only changes hands together with its sale row, and that the buyer paid exactly the price. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const C = () => global.MosjesMarketConfig;
  const H = () => global.MosjesMarketHeat;
  const T = () => global.MosjesMarketTime;
  const J = () => global.MosjesMarketJobs;
  const N = () => global.MosjesNpcs;
  const P = () => global.MosjesMarketPrices;
  const heat = (c, cardId, kind, half) => { c.w.heat = H().applySale(c.w.heat, cardId, kind, half); };
  /* Your slab as it goes on the shelf: its seller (a trader, or the Market) and maybe a rival with a clock. */
  const onShelf = (c, s, trader) => N().listed(Object.assign(F.forShelf(s), { id: null, inAt: c.now }), trader,
    F.slabPrice(c.w, s, c.now), Math.random);
  const getDoc = (path, key) => async (tx) => { const s = await tx.get(F.ref(path)); return { [key]: s.exists() ? Object.assign({}, s.data(), { id: s.id }) : null, raw: s.exists() ? s.data() : null }; };
  const ok = (v) => Promise.resolve(v);
  const admin = () => global.MosjesSave.cloud.isAdmin();
  const RAW = 'raw card listing';

  Object.assign(Fire, {
    /* Sell a slab to the shop for the one Sell price (js/market/prices.js sellFor). */
    quickSell(slabId, seen) {
      return F.act({ world: true }, getDoc('marketPlayers/' + F.uid, 'mp'), (c) => {
        const s = F.slabOf(c.p, slabId);
        if (!s) F.stop('That slab is not in your vault.');
        if (s.ruil) F.stop('The Market does not buy Daggoe’s slabs. Players do.');
        if (s.listing) F.stop('This slab is listed for players. Cancel the listing first.');
        if (F.holdMsg(c, s)) F.stop(F.holdMsg(c, s));
        const day = T().dayKey(c.now), q = c.mp && c.mp.quickSells && c.mp.quickSells.day === day ? c.mp.quickSells : { day, n: 0 };
        if (C().dailySellLimit && q.n >= C().dailySellLimit) F.stop('You can sell ' + C().dailySellLimit + ' slabs to the Market per day.');
        const pay = F.offerSlab(c.w, s, c.now);
        if (seen && pay >= C().bargain.from && pay < seen * 0.98) F.stop('The shop just changed its offer to ' + pay + ' coins. Look again before you sell.');   // midnight passed: a new day, a new offer
        F.removeSlab(c.p, slabId);
        global.MosjesBuyHold.close(c.p);
        global.MosjesLedger.change(c.p, pay, 'sell');
        global.MosjesLedger.event(c.p, 'sell-slab', { price: pay, own: !!s.own, held: c.now - (s.at || 0) });
        const ref = F.fs().doc(F.col('stock'));
        c.tx.set(ref, onShelf(c, s, N().pick(Math.random)));
        F.sale(c, 'Q' + ref.id, { kind: 'quick', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price: pay, seller: c.uid, sellerName: c.name,
          buyer: 'market', ref: ref.id });
        F.ledger(c, pay, 'quick-sell', ref.id);
        c.tx.set(F.ref('marketPlayers/' + c.uid), { quickSells: { day, n: q.n + 1 } }, { merge: true });
        heat(c, s.cardId, 'sell');
        return { coins: pay };
      });
    },
    /* Buy a slab the Market holds, at the one Buy price. */
    buy(stockId) {
      return F.act({ world: true }, getDoc('stock/' + stockId, 'x'), (c) => {
        if (!c.x) F.stop('Someone was faster: that slab is gone.');
        if (global.MosjesRivals.gone(c.x, c.now)) F.stop(c.x.rivalName + ' was faster: that slab is gone.');
        const price = P().buyFor(F.slabPrice(c.w, c.x, c.now));
        if (c.p.coins < price) F.stop('You need ' + price + ' coins.');
        const got = F.held(c, F.bare(c.x)); delete got.id; got.id = stockId; got.at = c.now; got.paid = price;
        c.tx.delete(F.ref('stock/' + stockId));
        global.MosjesLedger.change(c.p, -price, 'buy');
        F.bought(c, got, 'market', stockId, price, c.raw);
        F.buySale(c, 'S' + stockId, { kind: 'market', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price, buyer: c.uid, buyerName: c.name, seller: c.x.owner || 'market', sellerName: c.x.ownerName || null, ref: stockId, shelf: c.raw });
        F.ledger(c, -price, 'market-buy', stockId);
        heat(c, got.cardId, 'buy');
        return { slab: got, price };
      });
    },
    /* Put a slab on the board for friends. It stays in your vault, locked, with a "For sale" tag (Gandalf, 3 Dec). A Traded
       Slab too (Gandalf, 1 Jan 2027: "the market doesnt want it so its players-focussed"). */
    listForPlayers(slabId, price) {
      price = Math.floor(+price);
      return F.act({ world: false }, null, (c) => {
        const s = F.slabOf(c.p, slabId);
        if (!s) F.stop('That slab is not in your vault.');
        if (s.listing) F.stop('This slab is already listed.');
        if (F.holdMsg(c, s)) F.stop(F.holdMsg(c, s));
        if (!(price >= C().minListPrice)) F.stop('The lowest price is ' + C().minListPrice + (C().minListPrice === 1 ? ' coin.' : ' coins.'));
        const most = global.MosjesResale.maxList(F.slabPrice(F.view(), s, c.now));
        if (price > most) F.stop('The highest price for this slab is ' + most + ' coins.');
        const ref = F.fs().doc(F.col('listings'));
        const l = { slab: F.bare(s), seller: c.uid, sellerName: c.name, price, at: c.now, status: 'open' };   // no end: up until cancelled or bought (18 Dec)
        c.tx.set(ref, l);
        global.MosjesBuyHold.close(c.p);
        s.listing = ref.id;
        if (c.p.slabVault && c.p.slabVault.featured === slabId) c.p.slabVault.featured = null;
        F.made.add(ref.id);
        return { listing: Object.assign({ id: ref.id }, l) };
      });
    },
    /* A raw copy for sale to players at your own price (21 Dec, js/market/raw-listing.js): it leaves your save in this same
       write and is held by the listing until it sells or you cancel. */
    listCard(cardId, uid, price) {
      price = Math.floor(+price);
      return F.act({ world: false }, null, (c) => {
        const r = global.MosjesRawListing.pick(c.p, cardId, uid);
        if (r.error) F.stop(r.error);
        if (!(price >= C().minListPrice)) F.stop('The lowest price is ' + C().minListPrice + (C().minListPrice === 1 ? ' coin.' : ' coins.'));
        if (price > global.MosjesResale.CEILING) F.stop('The highest price is ' + global.MosjesResale.CEILING + ' coins.');
        const ref = F.fs().doc(F.col('listings'));
        const l = { card: r.card, seller: c.uid, sellerName: c.name, price, at: c.now, status: 'open' };
        global.MosjesSwap.takeCards(c.p, [r.card]);
        c.tx.set(ref, l);
        F.made.add(ref.id);
        return { listing: Object.assign({ id: ref.id }, l) };
      });
    },
    cancelListing(listingId) { return F.unlist(listingId, false); },
    /* Buy a friend's listing: your coins go down, the listing is marked sold to you; the seller's game collects the coins (fire-keep.js). */
    buyListing(listingId) {
      const known = F.open.find((x) => x.id === listingId);
      if (known && global.MosjesRawListing.isRaw(known)) return Fire.buyCardListing(listingId);
      return F.act({ world: true }, getDoc('listings/' + listingId, 'l'), (c) => {
        const l = c.l;
        if (!l || l.status !== 'open') F.stop('Someone was faster: that listing is gone.');
        if (l.seller === c.uid) F.stop('That is your own listing.');
        if (c.p.coins < l.price) F.stop('You need ' + l.price + ' coins.');
        if (!l.slab) F.stop(RAW);   // a raw card listing the live copy did not have yet: bought below
        c.tx.update(F.ref('listings/' + listingId), { status: 'sold', buyer: c.uid, buyerName: c.name, soldAt: c.now });
        const got = F.held(c, F.bare(l.slab)); got.at = c.now;
        global.MosjesLedger.change(c.p, -l.price, 'friend-buy');
        F.bought(c, got, 'listing', listingId, l.price);
        F.buySale(c, 'L' + listingId, { kind: 'listing', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price: l.price, buyer: c.uid, buyerName: c.name, seller: l.seller, sellerName: l.sellerName, ref: listingId });
        F.ledger(c, -l.price, 'listing-buy', listingId);
        return { slab: got, price: l.price };
      }).then((r) => (r && r.error === RAW ? Fire.buyCardListing(listingId) : r));
    },
    /* A raw card listing: the copy comes into your collection exactly as listed, your coins go down by the price. No undo,
       no Heat (a raw card is not a slab). */
    buyCardListing(listingId) {
      return F.act({ world: false }, getDoc('listings/' + listingId, 'l'), (c) => {
        const l = c.l;
        if (!l || l.status !== 'open') F.stop('Someone was faster: that listing is gone.');
        if (l.seller === c.uid) F.stop('That is your own listing.');
        if (!global.MosjesRawListing.isRaw(l)) F.stop('That listing changed. Try again.');
        if (c.p.coins < l.price) F.stop('You need ' + l.price + ' coins.');
        c.tx.update(F.ref('listings/' + listingId), { status: 'sold', buyer: c.uid, buyerName: c.name, soldAt: c.now });
        global.MosjesLedger.change(c.p, -l.price, 'friend-buy');
        global.MosjesSwap.addCards(c.p, [l.card]);
        F.sale(c, 'L' + listingId, Object.assign(global.MosjesRawListing.saleRow(l), { price: l.price, buyer: c.uid, buyerName: c.name, seller: l.seller, sellerName: l.sellerName, ref: listingId }));
        F.ledger(c, -l.price, 'listing-buy', listingId);
        return { card: F.clone(l.card), price: l.price };
      });
    },
    buyDeal(dealId) {
      const reads = async (tx) => { const r = await getDoc('weeklyDeals/' + dealId, 'd')(tx); if (r.d) r.mint = await F.mint(tx, r.d); return r; };
      return F.act({ world: true }, reads, (c) => {
        const d = c.d;
        if (!d || d.soldTo || d.ends <= c.now) F.stop('Someone was faster: that deal is gone.');
        const got = F.held(c, c.mint(F.newSlab(c, d), dealId));
        const price = P().dealFor(d, F.slabPrice(c.w, got, c.now));   // a 10 costs what its No. is worth (js/market/low-no.js)
        if (c.p.coins < price) F.stop('You need ' + price + ' coins.');
        got.paid = price;   // the deal holds the No.: undone and bought again, it keeps it
        c.tx.update(F.ref('weeklyDeals/' + dealId), { soldTo: c.uid, soldName: c.name });
        global.MosjesLedger.change(c.p, -price, 'deal');
        F.bought(c, got, 'deal', dealId, price);
        global.MosjesLedger.event(c.p, 'take-deal', { ref: dealId });
        F.buySale(c, 'D' + dealId, { kind: 'deal', cardId: d.cardId, grade: d.grade, finish: d.finish, price, buyer: c.uid, buyerName: c.name, seller: 'market', ref: dealId });
        F.ledger(c, -price, 'deal-buy', dealId);
        heat(c, d.cardId, 'buy');
        return { slab: got, price };
      });
    },
    acceptTrade(offerId) {
      const open = (mp) => mp && mp.offers && mp.offers.list.find((x) => x.id === offerId && !x.done);
      const reads = async (tx) => { const r = await getDoc('marketPlayers/' + F.uid, 'mp')(tx); if (open(r.mp)) r.mint = await F.mint(tx, open(r.mp).get); return r; };
      return F.act({ world: true }, reads, (c) => {
        const mine = c.mp && c.mp.offers, o = open(c.mp);
        if (!o) F.stop('That offer is gone.');
        const s = F.slabOf(c.p, o.ask);
        if (!s) F.stop('The slab it asks for is no longer in your vault.');
        if (s.ruil) F.stop('The Market does not buy Daggoe’s slabs. Players do.');
        if (s.listing) F.stop('That slab is listed for players. Cancel the listing first.');
        const deal = F.settle(c.w, c.now, o, s);
        if (!deal.ok) F.stop('Prices moved: this offer is off.');
        const got = F.held(c, c.mint(F.newSlab(c, o.get)));
        if (got.topper && got.topper.no !== F.dealNo(o.get)) { F.forgetNo(o.get); F.stop('Someone just got that No. Look at the offer again.'); }
        got.paid = F.sellSlab(c.w, got, c.now);
        F.removeSlab(c.p, o.ask);
        global.MosjesBuyHold.close(c.p);
        F.addSlab(c.p, got);
        global.MosjesLedger.change(c.p, deal.coins, 'trade');
        global.MosjesLedger.event(c.p, 'take-trade', { ref: offerId });
        const ref = F.fs().doc(F.col('stock'));
        c.tx.set(ref, onShelf(c, s, null));
        F.sale(c, 'Q' + ref.id, { kind: 'trade', cardId: o.askCard, grade: o.askGrade, finish: o.askFinish, price: o.getValue + deal.coins, seller: c.uid, sellerName: c.name, buyer: 'market', got: o.get.cardId, ref: ref.id });
        if (deal.coins) F.ledger(c, deal.coins, 'trade', offerId);
        o.done = 'accepted';
        c.tx.set(F.ref('marketPlayers/' + c.uid), { offers: mine }, { merge: true });
        return { slab: got, coins: deal.coins };
      });
    },
    declineTrade(offerId) {
      const mine = F.me.offers, o = mine && mine.list.find((x) => x.id === offerId && !x.done);
      if (!o) return ok({ error: 'That offer is gone.' });
      o.done = 'declined';
      return F.fs().setDoc(F.ref('marketPlayers/' + F.uid), { offers: mine }, { merge: true }).then(() => ({ declined: true }), () => ({ error: 'That did not work. Try again.' }));
    },
    /* After a won battle: each card in the winning deck gets the meta bonus (shared Heat). */
    battleWon(cardIds) {
      return F.act({ world: true, player: false }, null, (c) => { c.w.heat = H().meta(c.w.heat, cardIds); return {}; });
    },
    /* Admin (Gandalf): start Trending for everyone. friend: a friend's name, or nothing for a random one. */
    startTrending(friend) {
      if (!admin()) return ok({ error: 'Only the admin can start Trending.' });
      return F.act({ world: true, player: false }, null, (c) => ({ trending: J().startTrending(c.w, friend, c.now, Math.random) }));
    },
    /* The dev panel online: admin only, and it moves the SHARED market for every friend (Gandalf, 3 Dec: "admin jumps for everyone"). */
    dev: {
      jump: (ms) => (admin() ? F.act({ world: true, player: false }, null, (c) => { c.w.offset = (c.w.offset || 0) + ms; return {}; }).then(() => F.ensureTicked()).then(() => ({ now: F.now() })) : ok({ error: 'Admin only.' })),
      nextMonday: () => Fire.dev.jump(T().nextCycle(F.now(), global.MosjesMarketConfig.cycle || 'week') - F.now() + 1000),   // the next cycle (a day or a Monday)
      bots: (on) => (admin() ? F.act({ world: true, player: false }, null, (c) => { c.w.bots = !!on; return { bots: !!on }; }) : ok({ error: 'Admin only.' })),
      /* Prices, Heat, the clock and this week's deals start over for everyone. Slabs, coins, listings and the Market's slabs stay. */
      reset: () => (admin() ? F.act({ world: true, player: false }, null, (c) => {
        const cert = c.w.cert, b = F.blankWorld(Date.now());
        Object.keys(c.w).forEach((k) => { delete c.w[k]; });
        Object.assign(c.w, b, { cert });
        c.tx.set(F.ref('market/history'), { history: {} });
        c.tx.delete(F.ref('market/npcPacks'));   // the clock went back: the traders open again
        return {};
      }).then(() => F.ensureTicked()).then(() => ({})) : ok({ error: 'Admin only.' })),
      state: () => ({ offset: (F.world && F.world.offset) || 0, bots: !!(F.world && F.world.bots), trending: (F.world && F.world.trending) || null })
    }
  });
})(window);
