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
  const wallets = (c) => (c.w.npcs = N().pay(c.w.npcs, T().dayKey(c.now)));
  const heat = (c, cardId, kind, half) => { c.w.heat = H().applySale(c.w.heat, cardId, kind, half); };
  /* Your slab as it goes on the shelf: its seller (a trader, or the Market) and maybe a rival with a clock. */
  const onShelf = (c, s, trader) => N().listed(Object.assign(F.forShelf(s), { id: null, inAt: c.now }), trader, wallets(c),
    F.price(c.w, s.cardId, s.grade, s.finish, c.now, true), Math.random);
  const getDoc = (path, key) => async (tx) => { const s = await tx.get(F.ref(path)); return { [key]: s.exists() ? Object.assign({}, s.data(), { id: s.id }) : null, raw: s.exists() ? s.data() : null }; };
  const ok = (v) => Promise.resolve(v);
  const admin = () => global.MosjesSave.cloud.isAdmin();

  Object.assign(Fire, {
    /* Quick sell: to the trader with the best offer, else to the Market for the cheap fallback (js/market/npcs.js). */
    quickSell(slabId) {
      return F.act({ world: true }, getDoc('marketPlayers/' + F.uid, 'mp'), (c) => {
        const s = F.slabOf(c.p, slabId);
        if (!s) F.stop('That slab is not in your vault.');
        if (s.listing) F.stop('This slab is listed for players. Cancel the listing first.');
        if (global.MosjesCopies.secret(s.finish)) F.stop('This slab can’t be sold on the Market yet.');
        if (F.holdMsg(c, s)) F.stop(F.holdMsg(c, s));
        const day = T().dayKey(c.now), q = c.mp && c.mp.quickSells && c.mp.quickSells.day === day ? c.mp.quickSells : { day, n: 0 };
        if (C().dailyQuickSellLimit && q.n >= C().dailyQuickSellLimit) F.stop('You can sell ' + C().dailyQuickSellLimit + ' slabs to the Market per day.');
        const npcs = wallets(c), offer = N().quote(npcs, F.stock, s.cardId, F.price(c.w, s.cardId, s.grade, s.finish, c.now, true), c.now);   // no supply bonus
        const pay = global.MosjesResale.pay(offer.price, s), trader = offer.trader;   // a bought slab: at most its stamp
        if (trader) npcs.coins[trader.id] -= pay;
        F.removeSlab(c.p, slabId);
        global.MosjesBuyHold.close(c.p);
        c.p.coins += pay;
        const ref = F.fs().doc(F.col('stock'));
        c.tx.set(ref, onShelf(c, s, trader));
        F.sale(c, 'Q' + ref.id, { kind: 'quick', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price: pay, seller: c.uid, sellerName: c.name,
          buyer: trader ? trader.id : 'market', buyerName: trader ? trader.name : null, ref: ref.id });
        F.ledger(c, pay, 'quick-sell', ref.id);
        c.tx.set(F.ref('marketPlayers/' + c.uid), { quickSells: { day, n: q.n + 1 } }, { merge: true });
        heat(c, s.cardId, 'sell');
        return { coins: pay, buyer: trader ? trader.name : null };
      });
    },
    /* Buy a slab the Market holds, at the live price. */
    buy(stockId) {
      return F.act({ world: true }, getDoc('stock/' + stockId, 'x'), (c) => {
        if (!c.x) F.stop('Someone was faster: that slab is gone.');
        if (global.MosjesRivals.gone(c.x, c.now)) F.stop(c.x.rivalName + ' was faster: that slab is gone.');
        const price = N().shopPrice(c.x, F.price(c.w, c.x.cardId, c.x.grade, c.x.finish, c.now));
        if (c.p.coins < price) F.stop('You need ' + price + ' coins.');
        const got = F.held(c, F.bare(c.x)); delete got.id; got.id = stockId; got.at = c.now; got.paid = price;
        c.tx.delete(F.ref('stock/' + stockId));
        if (c.x.owner) { const npcs = wallets(c); npcs.coins[c.x.owner] = (npcs.coins[c.x.owner] || 0) + price; }   // the trader gets your coins
        c.p.coins -= price;
        F.bought(c, got, 'market', stockId, price, c.raw);
        F.buySale(c, 'S' + stockId, { kind: 'market', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price, buyer: c.uid, buyerName: c.name, seller: c.x.owner || 'market', sellerName: c.x.ownerName || null, ref: stockId, shelf: c.raw });
        F.ledger(c, -price, 'market-buy', stockId);
        heat(c, got.cardId, 'buy');
        return { slab: got, price };
      });
    },
    /* Put a slab on the board for friends. It stays in your vault, locked, with a "For sale" tag (Gandalf, 3 Dec). */
    listForPlayers(slabId, price, days) {
      price = Math.floor(+price);
      return F.act({ world: false }, null, (c) => {
        const s = F.slabOf(c.p, slabId);
        if (!s) F.stop('That slab is not in your vault.');
        if (s.listing) F.stop('This slab is already listed.');
        if (global.MosjesCopies.secret(s.finish)) F.stop('This slab can’t be sold on the Market yet.');
        if (F.holdMsg(c, s)) F.stop(F.holdMsg(c, s));
        if (!(price >= C().minListPrice)) F.stop('The lowest price is ' + C().minListPrice + ' coins.');
        const most = global.MosjesResale.maxList(F.price(F.view(), s.cardId, s.grade, s.finish, c.now));
        if (price > most) F.stop('The highest price for this slab is ' + most + ' coins.');
        if (C().listDays.indexOf(+days) < 0) F.stop('Pick 1, 3 or 7 days.');
        const ref = F.fs().doc(F.col('listings'));
        const l = { slab: F.bare(s), seller: c.uid, sellerName: c.name, price, at: c.now, ends: c.now + days * C().DAY, status: 'open' };
        c.tx.set(ref, l);
        global.MosjesBuyHold.close(c.p);
        s.listing = ref.id;
        if (c.p.slabVault && c.p.slabVault.featured === slabId) c.p.slabVault.featured = null;
        F.made.add(ref.id);
        return { listing: Object.assign({ id: ref.id }, l) };
      });
    },
    cancelListing(listingId) { return F.unlist(listingId, false); },
    /* Buy a friend's listing: your coins go down, the listing is marked sold to you; the seller's game collects the coins (fire-keep.js). */
    buyListing(listingId) {
      return F.act({ world: true }, getDoc('listings/' + listingId, 'l'), (c) => {
        const l = c.l;
        if (!l || l.status !== 'open' || l.ends <= c.now) F.stop('Someone was faster: that listing is gone.');
        if (l.seller === c.uid) F.stop('That is your own listing.');
        if (c.p.coins < l.price) F.stop('You need ' + l.price + ' coins.');
        c.tx.update(F.ref('listings/' + listingId), { status: 'sold', buyer: c.uid, buyerName: c.name, soldAt: c.now });
        const got = F.held(c, F.bare(l.slab)); got.at = c.now;
        c.p.coins -= l.price;
        F.bought(c, got, 'listing', listingId, l.price);
        F.buySale(c, 'L' + listingId, { kind: 'listing', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price: l.price, buyer: c.uid, buyerName: c.name, seller: l.seller, sellerName: l.sellerName, ref: listingId });
        F.ledger(c, -l.price, 'listing-buy', listingId);
        heat(c, got.cardId, 'buy', true);
        return { slab: got, price: l.price };
      });
    },
    buyDeal(dealId) {
      return F.act({ world: true }, getDoc('weeklyDeals/' + dealId, 'd'), (c) => {
        const d = c.d;
        if (!d || d.soldTo || d.ends <= c.now) F.stop('Someone was faster: that deal is gone.');
        if (c.p.coins < d.price) F.stop('You need ' + d.price + ' coins.');
        const got = F.held(c, F.newSlab(c, d)); got.paid = d.price;
        c.tx.update(F.ref('weeklyDeals/' + dealId), { soldTo: c.uid, soldName: c.name });
        c.p.coins -= d.price;
        F.bought(c, got, 'deal', dealId, d.price);
        F.buySale(c, 'D' + dealId, { kind: 'deal', cardId: d.cardId, grade: d.grade, finish: d.finish, price: d.price, buyer: c.uid, buyerName: c.name, seller: 'market', ref: dealId });
        F.ledger(c, -d.price, 'deal-buy', dealId);
        heat(c, d.cardId, 'buy');
        return { slab: got, price: d.price };
      });
    },
    acceptTrade(offerId) {
      return F.act({ world: true }, getDoc('marketPlayers/' + F.uid, 'mp'), (c) => {
        const mine = c.mp && c.mp.offers, o = mine && mine.list.find((x) => x.id === offerId && !x.done);
        if (!o) F.stop('That offer is gone.');
        const s = F.slabOf(c.p, o.ask);
        if (!s) F.stop('The slab it asks for is no longer in your vault.');
        if (s.listing) F.stop('That slab is listed for players. Cancel the listing first.');
        const deal = F.settle(c.w, c.now, o, s), got = F.held(c, F.newSlab(c, o.get));
        got.paid = deal.paid;
        F.removeSlab(c.p, o.ask);
        global.MosjesBuyHold.close(c.p);
        F.addSlab(c.p, got);
        c.p.coins += deal.coins;
        const ref = F.fs().doc(F.col('stock'));
        c.tx.set(ref, onShelf(c, s, null));
        F.sale(c, 'Q' + ref.id, { kind: 'trade', cardId: o.askCard, grade: o.askGrade, finish: o.askFinish, price: o.getValue + deal.coins, seller: c.uid, sellerName: c.name, buyer: 'market', got: o.get.cardId, ref: ref.id });
        if (deal.coins) F.ledger(c, deal.coins, 'trade', offerId);
        o.done = 'accepted';
        c.tx.set(F.ref('marketPlayers/' + c.uid), { offers: mine }, { merge: true });
        heat(c, o.askCard, 'sell', true);
        heat(c, o.get.cardId, 'buy', true);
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
    /* A number for a topper slab: toppers/{cardId_finish} { finish, ids }, only ever added to (firestore.rules). */
    claimTopper(slab) {
      const Tp = global.MosjesToppers, of = Tp.max(slab);
      if (!of) return ok({});
      return F.start().then(() => F.fs().runTransaction(F.api().db, async (tx) => {
        const ref = F.ref('toppers/' + Tp.key(slab)), doc = await tx.get(ref);
        const had = (doc.exists() && doc.data().ids) || [], r = Tp.claim(had, slab.id, of);
        if (r.ids.length > had.length) tx.set(ref, { finish: Tp.stored(slab.finish), ids: r.ids });
        return r.no ? { no: r.no, of } : { full: true };
      })).catch((e) => {
        console.warn('[market] topper', e);
        if (e && e.code === 'permission-denied') return {};   // rules not deployed yet: no number, the grade stays
        return { error: 'The grader could not be reached. Try again in a moment.' };
      });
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
