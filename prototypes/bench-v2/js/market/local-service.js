/* Bench v2 Slab Market, Phase A: LocalMarketService. Every market action goes through window.MarketService
   (js/market/service.js); this is the in-browser version, for playtesting alone (Gandalf, 2 Dec: "local first, online next").
   The world (prices, Heat, stock, listings, deals, offers) is js/market/local-world.js, one per device.
   Coins and slabs stay in the player's own save (MosjesSave: on this device, or in the cloud when signed in).
   Other players: other profiles on this device (?local), and optional bots (config.bots / the dev panel).
   Every method returns a Promise, like a real server would; a failed action resolves to { error }. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const T = () => global.MosjesMarketTime;
  const cyc = () => C().cycle || 'week';   // the market's cycle: 'day' or 'week' (js/market/config.js)
  const O = () => global.MosjesMarketOffers;
  const N = () => global.MosjesNpcs;
  const NO_RAW = { isRaw: () => false, cardIdOf: (l) => l.slab.cardId };
  const RL = () => global.MosjesRawListing || NO_RAW;   // a raw card for sale to players (21 Dec): js/market/raw-listing.js
  const lc = (l) => RL().cardIdOf(l);

  const me = () => Save.me();
  const ok = (v) => Promise.resolve(v);
  const fail = (error) => Promise.resolve({ error });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const slabOf = (p, id) => (p.slabs || []).find((s) => s.id === id) || null;
  const bare = (s) => { const c = clone(s); delete c.listing; delete c.isNew; delete c.heldUntil; delete c.undo; delete c.owner; delete c.ownerName; delete c.markup; delete c.rival; delete c.rivalName; delete c.takeAt; delete c.own; delete c.swapped; return c; };
  /* The resale wait and the 2-minute undo of a bought slab: js/market/buy-hold.js. */
  const B = () => global.MosjesBuyHold;
  const held = (s) => B().hold(s, W.now());
  const holdMsg = (s) => B().holdMsg(s, W.now());
  /* Add a bought slab to the buyer, with its undo; heat0 = the Heat before the buy. */
  const bought = (p, got, kind, ref, price, heat0, back) => addSlab(p, B().open(p, got, { kind, ref, price, t: W.now(), sales: W.load().sales,
    fix: B().clamped(heat0, global.MosjesMarketHeat.applySale(heat0, got.cardId, 'buy', kind === 'listing'), got.cardId, kind === 'listing'), back }));
  /* On the shelf a slab carries no price stamp: whoever buys it gets a new one (js/market/resale.js). */
  const forShelf = (s) => { const c = bare(s); delete c.paid; return c; };
  /* A new slab the Market makes; W.mint gives it its cert (and No.). */
  const newSlab = (o) => ({ id: 's' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), cardId: o.cardId, grade: o.grade, at: W.now(),
    scores: o.scores, finish: o.finish, holo: o.finish !== 'normal' });

  /* Change any player: the one playing (changeMe), or (device save only) another profile on this device. */
  function editPlayer(id, fn) {
    const cur = Save.current();
    if (cur && cur.id === id) return Save.changeMe(fn);
    if (Save.mode !== 'local') return null;
    const prof = Save.profiles().find((x) => x.id === id);
    if (!prof) return null;
    const p = Object.assign(Save.defaults(), clone(prof));
    fn(p);
    return Save.update(id, { coins: p.coins, slabs: p.slabs, slabVault: p.slabVault, ledger: p.ledger });
  }
  /* Take a slab out of a player's vault (clears the showcase if it was that one). */
  function removeSlab(p, id) {
    const i = p.slabs.findIndex((s) => s.id === id);
    if (i < 0) return null;
    const s = p.slabs.splice(i, 1)[0];
    if (p.slabVault && p.slabVault.featured === id) p.slabVault.featured = null;
    return s;
  }
  function addSlab(p, s) {
    p.slabs.push(s);
    p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault);
    if (!p.slabVault.featured) p.slabVault.featured = s.id;
  }
  const quote = (s) => W.slabPrice(s);   // this very slab, its No. counted
  /* What the shop pays for a slab like this right now (Gandalf, 7 Dec: one Sell price). */
  const sellOf = (cardId, g, finish) => P().sellFor(W.price(cardId, g, finish || 'normal'), g, finish || 'normal');
  const sellSlab = (s) => P().sellFor(quote(s), s.grade, s.finish || 'normal');
  /* What it really pays today: from 100.000 on it bargains (js/market/bargain.js). */
  const offerSlab = (s) => global.MosjesBargain.offer(sellSlab(s), s.cardId, s.finish, W.now(), W.load().dayOpen[s.cardId]);
  /* A Trade offer as it stands now (off when it would turn your slab into one that sells for more). */
  const offered = (o) => Object.assign({}, o.get, global.MosjesToppers.numbered(o.get) ? { topper: global.MosjesToppers.stamp(W.nextNo(o.get)) } : null);   // the slab you get, with the No. it will have
  const giveNow = (o) => { const s = slabOf(me() || { slabs: [] }, o.ask); return s ? sellSlab(s) : sellOf(o.askCard, o.askGrade, o.askFinish); };
  const settle = (o) => global.MosjesResale.settle(o, giveNow(o), sellSlab(offered(o)));
  /* A Daily Deal's price now: a 10 counts the No. it will get (else buying it and selling it on would earn). */
  const dealLive = (d) => quote(Object.assign({}, d, { topper: { no: W.nextNo(d) } }));
  /* A slab on the shelf, at the one Buy price. */
  const shelf = (x) => Object.assign(clone(x), { kind: 'stock', price: P().buyFor(quote(x)), live: quote(x) });

  /* A card's price line (7 days) for one grade and finish. */
  function line(cardId, g, finish) {
    const base = P().worth(cardId, g, finish);
    return global.MosjesMarketHeat.line(W.load().history[cardId], cardId, base, W.now(), W.price(cardId, g, finish));
  }
  const H = () => global.MosjesMarketHeat;
  const change = (cardId) => {
    const o = W.load().dayOpen[cardId], now = W.now();
    return o ? W.factor(cardId) * H().swing(cardId, now) / (o * H().swing(cardId, T().dayStart(now))) - 1 : 0;
  };

  /* A slab marked as listed whose listing the world no longer has (the market was reset): unlock it. */
  function heal() {
    const p = me(), ids = W.load().listings.map((l) => l.id);
    if (p && p.slabs.some((x) => x.listing && ids.indexOf(x.listing) < 0)) Save.changeMe((x) => { x.slabs.forEach((y) => { if (y.listing && ids.indexOf(y.listing) < 0) delete y.listing; }); });
  }

  /* Before the dev reset drops every listing: each raw card listed goes back to its seller. */
  function giveCardsBack() {
    W.load().listings.filter((l) => RL().isRaw(l)).forEach((l) => {
      const cur = Save.current();
      if (cur && cur.id === l.seller) return Save.changeMe((x) => global.MosjesSwap.addCards(x, [l.card]));
      const prof = Save.mode === 'local' && Save.profiles().find((x) => x.id === l.seller);
      if (!prof) return;
      const p = Object.assign(Save.defaults(), clone(prof));
      global.MosjesSwap.addCards(p, [l.card]);
      Save.update(l.seller, { copies: p.copies, collection: p.collection });
    });
  }

  const Local = {
    kind: 'local',
    now: () => W.now(),

    /* The Market board. f = { grade, finish } (the price each tile shows); filters and sort are done by the screen. */
    getBoard(f) {
      const s = W.tick();
      heal();
      const g = (f && f.grade) || 9, fin = (f && f.finish) || 'normal', p = me();
      const Cp = global.MosjesCopies, stock = s.stock, open = s.listings;
      const cards = P().cards().map((c) => ({
        cardId: c.id, name: c.name, epithet: c.epithet || '', kind: c.kind, type: c.type || null, friend: P().friendOf(c.id), level: P().levelOf(c.id),
        price: W.price(c.id, g, fin), sell: offerSlab({ cardId: c.id, grade: g, finish: fin }), mark: H().mark(line(c.id, g, fin)), change: change(c.id), heat: W.factor(c.id), trending: W.trendingNow(c.id), line: line(c.id, g, fin),
        stock: stock.filter((x) => x.cardId === c.id).length, listings: open.filter((x) => lc(x) === c.id).length,
        match: stock.filter((x) => x.cardId === c.id && Cp.like(x, f || {})).length + open.filter((x) => x.slab && x.slab.cardId === c.id && Cp.like(x.slab, f || {})).length }));
      return ok({ now: W.now(), grade: g, finish: fin, cards, trending: s.trending, deals: Local._deals(), mine: p ? s.listings.filter((l) => l.seller === p.id).map(clone) : [],
        players: s.listings.filter((l) => !p || l.seller !== p.id).map(clone).sort((a, b) => b.at - a.at) });
    },
    /* One card: what the Market holds, player listings, the price line per band. */
    getCard(cardId) {
      const s = W.tick();
      return ok({ cardId, stock: s.stock.filter((x) => x.cardId === cardId).map(shelf).sort((a, b) => b.grade - a.grade),
        listings: s.listings.filter((l) => lc(l) === cardId).map((l) => Object.assign(clone(l), l.slab ? { live: quote(l.slab) } : {})), change: change(cardId), trending: W.trendingNow(cardId),
        bands: C().bands.map(([g, label]) => ({ label, grade: g, line: line(cardId, g === 1 ? 6 : g, 'normal'), price: W.price(cardId, g === 1 ? 6 : g, 'normal'), sell: sellOf(cardId, g === 1 ? 6 : g, 'normal') })) });
    },
    /* Every slab the Market holds, newest first, each at its Buy price (same as the online getStock). */
    getStock() {
      const s = W.tick();
      return ok({ stock: s.stock.map((x, i) => [x, i]).sort((a, b) => (b[0].inAt || b[0].at || 0) - (a[0].inAt || a[0].at || 0) || b[1] - a[1])
        .map((p) => shelf(p[0])) });
    },
    /* For the Sell sheet: what you get, the 7-day line and whether that is high or low right now. */
    /* What the shop pays for this slab right now, at once (no Promise): the number "Sell for" shows. */
    sellNow(s) { return s && !s.ruil ? offerSlab(s) : 0; },
    /* The Market's price for a slab like this right now, at once: the number its tile shows. */
    priceNow(s) { return s ? quote(s) : null; },
    quote(slabId) {
      W.tick(); heal();
      const s = slabOf(me(), slabId);
      if (!s) return fail('That slab is not in your vault.');
      if (s.ruil) return fail('A Traded Slab is not for sale.');
      const lim = C().dailySellLimit, qs = W.load().quickSells[me().id], used = qs && qs.day === T().dayKey(W.now()) ? qs.n : 0;
      const l = line(s.cardId, s.grade, s.finish || 'normal');
      return ok({ live: quote(s), sell: offerSlab(s), full: sellSlab(s), maxList: global.MosjesResale.maxList(quote(s)), change: change(s.cardId), mark: H().mark(l),
        line: l.map(([t, v]) => [t, P().sellFor(global.MosjesLowNo.price(v, s), s.grade, s.finish || 'normal')]), trending: W.trendingNow(s.cardId),
        quickLeft: lim ? Math.max(0, lim - used) : null });   // sells left today (null = no limit)
    },
    /* Grade check before "Send to grading": what a slab in the guessed range sells for on average (half grades weighted by pull odds). */
    gradeCheck(cardId, lo, hi, finish) {
      W.tick();
      const odds = {};
      C().gradeOdds.forEach(([g, w]) => { odds[g] = w; });
      let sum = 0, wt = 0;
      for (let g = lo; g <= hi + 1e-9; g += 0.5) { const w = odds[g] || 1; sum += sellOf(cardId, g, finish) * w; wt += w; }
      return ok({ average: Math.round(sum / wt), fee: P().gradingFee(cardId, finish || 'normal'), lo, hi, finish: finish || 'normal' });
    },

    quickSell(slabId, seen) {
      W.tick();
      const st = W.load(), p = me(), s = p && slabOf(p, slabId);
      if (!s) return fail('That slab is not in your vault.');
      if (s.ruil) return fail('A Traded Slab is not for sale.');
      if (s.listing) return fail('This slab is listed for players. Cancel the listing first.');
      if (holdMsg(s)) return fail(holdMsg(s));
      const day = T().dayKey(W.now()), q = st.quickSells[p.id] = st.quickSells[p.id] && st.quickSells[p.id].day === day ? st.quickSells[p.id] : { day, n: 0 };
      if (C().dailySellLimit && q.n >= C().dailySellLimit) return fail('You can sell ' + C().dailySellLimit + ' slabs to the Market per day.');
      const pay = offerSlab(s);
      if (seen && pay >= C().bargain.from && pay < seen * 0.98) return fail('The shop just changed its offer to ' + pay + ' coins. Look again before you sell.');   // midnight passed: a new day, a new offer
      let moved = null;
      Save.changeMe((x) => {
        moved = removeSlab(x, slabId);
        if (!moved) return;
        global.MosjesLedger.change(x, pay, 'sell');
        B().close(x);
        global.MosjesLedger.event(x, 'sell-slab', { price: pay, own: !!moved.own, held: W.now() - (moved.at || 0) });
      });
      if (!moved) return fail('That slab is not in your vault.');
      q.n += 1;
      st.stock.push(W.listed(Object.assign(forShelf(moved), { inAt: W.now() }), N().pick(W.rng)));
      W.sale({ kind: 'quick', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price: pay, seller: p.id, sellerName: p.name, buyer: 'market', ref: moved.id });
      W.heatSale(s.cardId, 'sell');
      W.save();
      return ok({ coins: pay });
    },
    /* Buy a slab the Market holds, at the Buy price. */
    buy(stockId) {
      const was = W.load().stock.find((x) => x.id === stockId), late = was && global.MosjesRivals.gone(was, W.now()) ? was.rivalName : null;
      W.tick();
      const st = W.load(), p = me(), i = st.stock.findIndex((x) => x.id === stockId);
      if (i < 0) return fail((late || 'Someone') + ' was faster: that slab is gone.');
      const s = st.stock[i], price = P().buyFor(quote(s));
      if (!p || p.coins < price) return fail('You need ' + price + ' coins.');
      st.stock.splice(i, 1);
      const asShelved = clone(s);   // an undo puts exactly this back
      const got = held(bare(s)); delete got.inAt; got.at = W.now(); got.paid = price;
      Save.changeMe((x) => { global.MosjesLedger.change(x, -price, 'buy'); bought(x, got, 'market', stockId, price, st.heat, asShelved); });
      W.sale({ kind: 'market', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price, buyer: p.id, buyerName: p.name, seller: s.owner || 'market', sellerName: s.ownerName || null });
      W.heatSale(s.cardId, 'buy');
      W.save();
      return ok({ slab: got, price });
    },
    listForPlayers(slabId, price) {
      W.tick();
      const st = W.load(), p = me(), s = p && slabOf(p, slabId);
      price = Math.floor(+price);
      if (!s) return fail('That slab is not in your vault.');
      if (s.ruil) return fail('A Traded Slab is not for sale.');
      if (s.listing) return fail('This slab is already listed.');
      if (holdMsg(s)) return fail(holdMsg(s));
      if (!(price >= C().minListPrice)) return fail('The lowest price is ' + C().minListPrice + (C().minListPrice === 1 ? ' coin.' : ' coins.'));
      if (price > global.MosjesResale.maxList(quote(s))) return fail('The highest price for this slab is ' + global.MosjesResale.maxList(quote(s)) + ' coins.');
      const l = { id: 'l' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), slab: bare(s), seller: p.id, sellerName: p.name, price, at: W.now() };
      Save.changeMe((x) => { const y = slabOf(x, slabId); B().close(x); y.listing = l.id; if (x.slabVault && x.slabVault.featured === slabId) x.slabVault.featured = null; });
      st.listings.push(l);
      W.save();
      return ok({ listing: clone(l) });
    },
    /* A raw copy for sale to players at your own price (21 Dec): it leaves your collection until it sells or you cancel. */
    listCard(cardId, uid, price) {
      W.tick();
      const st = W.load(), p = me();
      price = Math.floor(+price);
      if (!p) return fail('Sign in first.');
      const r = RL().pick(p, cardId, uid);
      if (r.error) return fail(r.error);
      if (!(price >= C().minListPrice)) return fail('The lowest price is ' + C().minListPrice + (C().minListPrice === 1 ? ' coin.' : ' coins.'));
      if (price > global.MosjesResale.CEILING) return fail('The highest price is ' + global.MosjesResale.CEILING + ' coins.');
      const l = { id: 'l' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), card: r.card, seller: p.id, sellerName: p.name, price, at: W.now() };
      Save.changeMe((x) => { global.MosjesSwap.takeCards(x, [r.card]); });
      st.listings.push(l);
      W.save();
      return ok({ listing: clone(l) });
    },
    cancelListing(listingId) {
      W.tick();
      const st = W.load(), p = me(), l = st.listings.find((x) => x.id === listingId);
      if (!p || (l && l.seller !== p.id)) return fail('That listing is not yours.');
      st.listings = st.listings.filter((x) => x !== l);   // already gone: only unlock the slab, so it is never stuck
      Save.changeMe((x) => { x.slabs.forEach((y) => { if (y.listing === listingId) delete y.listing; }); if (RL().isRaw(l)) global.MosjesSwap.addCards(x, [l.card]); });
      W.save();
      return ok({ cancelled: true });
    },
    buyListing(listingId) {
      W.tick();
      const st = W.load(), p = me(), l = st.listings.find((x) => x.id === listingId);
      if (!l) return fail('Someone was faster: that listing is gone.');
      if (!p) return fail('Sign in first.');
      if (l.seller === p.id) return fail('That is your own listing.');
      if (p.coins < l.price) return fail('You need ' + l.price + ' coins.');
      return Local._settleListing(l, p.id, p.name, (fn) => Save.changeMe(fn));
    },
    _settleListing(l, buyerId, buyerName, editBuyer) { return Promise.resolve(Local._move(l, buyerId, buyerName, editBuyer)); },
    _move(l, buyerId, buyerName, editBuyer) {
      const st = W.load();
      if (RL().isRaw(l)) return Local._moveCard(l, buyerId, buyerName, editBuyer);
      let moved = null;
      if (String(l.seller).indexOf('bot:') === 0) moved = clone(l.slab);
      else editPlayer(l.seller, (x) => { moved = removeSlab(x, l.slab.id); if (moved) global.MosjesLedger.change(x, l.price, 'friend-sell'); });
      if (!moved) { st.listings = st.listings.filter((x) => x !== l); W.save(); return { error: 'That slab is gone.' }; }
      st.listings = st.listings.filter((x) => x !== l);
      const got = held(bare(moved)); got.at = W.now();
      if (String(l.seller).indexOf('bot:') === 0) got.paid = l.price;
      if (editBuyer) editBuyer((x) => { global.MosjesLedger.change(x, -l.price, 'friend-buy'); bought(x, got, 'listing', l.id, l.price, st.heat, l); });
      W.sale({ kind: 'listing', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price: l.price, buyer: buyerId, buyerName, seller: l.seller, sellerName: l.sellerName });
      W.save();
      return { slab: got, price: l.price };
    },

    /* A raw card listing sold: the seller gets the coins (the copy left their save when listed), the buyer gets the copy. No undo. */
    _moveCard(l, buyerId, buyerName, editBuyer) {
      const st = W.load();
      st.listings = st.listings.filter((x) => x !== l);
      editPlayer(l.seller, (x) => { global.MosjesLedger.change(x, l.price, 'friend-sell'); });
      if (editBuyer) editBuyer((x) => { global.MosjesLedger.change(x, -l.price, 'friend-buy'); global.MosjesSwap.addCards(x, [l.card]); });
      W.sale(Object.assign(RL().saleRow(l), { price: l.price, buyer: buyerId, buyerName, seller: l.seller, sellerName: l.sellerName }));
      W.save();
      return { card: clone(l.card), price: l.price };
    },

    _deals() {
      const st = W.load();
      return st.deals.map((d) => {
        const live = dealLive(d);
        return Object.assign(clone(d), { live, price: d.soldTo ? d.price : P().dealFor(d, live), topper: !d.soldTo && W.nextNo(d) ? global.MosjesToppers.stamp(W.nextNo(d)) : undefined, isNew: !(st.seen[(me() || {}).id] || {})[d.id] });
      });
    },
    getWeeklyDeals() { W.tick(); return ok({ deals: Local._deals(), ends: T().nextCycle(W.now(), cyc()) }); },
    buyDeal(dealId) {
      W.tick();
      const st = W.load(), p = me(), d = st.deals.find((x) => x.id === dealId);
      if (!d || d.soldTo || d.ends <= W.now()) return fail('Someone was faster: that deal is gone.');
      const price = P().dealFor(d, dealLive(d));
      if (!p || p.coins < price) return fail('You need ' + price + ' coins.');
      d.soldTo = p.id; d.soldName = p.name;
      const got = held(W.mint(newSlab(d), d.id)); got.paid = price;   // the deal holds the No.: undone and bought again, it keeps it
      Save.changeMe((x) => { global.MosjesLedger.change(x, -price, 'deal'); bought(x, got, 'deal', d.id, price, st.heat); global.MosjesLedger.event(x, 'take-deal', { ref: d.id }); });
      W.sale({ kind: 'deal', cardId: d.cardId, grade: d.grade, finish: d.finish, price, buyer: p.id, buyerName: p.name, seller: 'market' });
      W.heatSale(d.cardId, 'buy');
      W.save();
      return ok({ slab: got, price });
    },

    /* This week's Trade offers for the player (made the first time they look this week, from their unlocked slabs). */
    getTradeOffers() {
      W.tick();
      const st = W.load(), p = me();
      if (!p) return ok({ offers: [] });
      const week = T().cycleKey(W.now(), cyc()), mine = st.offers[p.id];
      const free = p.slabs.filter((s) => !s.listing && !s.ruil);
      if (!mine || mine.week !== week || (!mine.list.length && !mine.made && free.length)) {
        const [lo, hi] = (C().trades.perCycle || C().trades.perWeek), n = Math.min(free.length, lo + Math.floor(W.rng() * (hi - lo + 1))), pool = free.slice(), list = [];
        for (let i = 0; i < n; i++) {
          const s = pool.splice(Math.floor(W.rng() * pool.length), 1)[0], o = O().makeTrade(s, W.rng, sellOf, W.now(), W.nextNo);
          if (o) { o.ends = T().nextCycle(W.now(), cyc()); list.push(o); }
        }
        st.offers[p.id] = { week, list, made: list.length > 0 };
        W.save();
      }
      const seen = st.seen[p.id] || {};
      return ok({ offers: st.offers[p.id].list.filter((o) => !o.done && settle(o).ok).map((o) => Object.assign(clone(o), { isNew: !seen[o.id], coins: settle(o).coins,
        askNow: giveNow(o), get: clone(offered(o)), getNow: sellSlab(offered(o)), locked: !!(slabOf(p, o.ask) || {}).listing, gone: !slabOf(p, o.ask) })) });
    },
    acceptTrade(offerId) {
      W.tick();
      const st = W.load(), p = me(), mine = p && st.offers[p.id], o = mine && mine.list.find((x) => x.id === offerId && !x.done);
      if (!o) return fail('That offer is gone.');
      const s = slabOf(p, o.ask);
      if (!s) return fail('The slab it asks for is no longer in your vault.');
      if (s.ruil) return fail('A Traded Slab is not for sale.');
      if (s.listing) return fail('That slab is listed for players. Cancel the listing first.');
      const deal = settle(o);
      if (!deal.ok) return fail('Prices moved: this offer is off.');
      const got = held(W.mint(newSlab(o.get)));
      got.paid = sellSlab(got);
      let moved = null;
      Save.changeMe((x) => { moved = removeSlab(x, o.ask); if (moved) { B().close(x); addSlab(x, got); global.MosjesLedger.change(x, deal.coins, 'trade'); global.MosjesLedger.event(x, 'take-trade', { ref: o.id }); } });
      o.done = 'accepted';
      st.stock.push(W.listed ? W.listed(Object.assign(forShelf(moved), { inAt: W.now() }), null) : Object.assign(forShelf(moved), { inAt: W.now() }));
      W.sale({ kind: 'trade', cardId: o.askCard, grade: o.askGrade, finish: o.askFinish, price: o.getValue + deal.coins, seller: p.id, sellerName: p.name, buyer: 'market', got: o.get.cardId });
      W.save();
      return ok({ slab: got, coins: deal.coins });
    },
    declineTrade(offerId) {
      const st = W.load(), p = me(), mine = p && st.offers[p.id], o = mine && mine.list.find((x) => x.id === offerId && !x.done);
      if (!o) return fail('That offer is gone.');
      o.done = 'declined';
      W.save();
      return ok({ declined: true });
    },

    /* The cert for a card you send to grading: { cert }. */
    claimCert() { const cert = W.cert(); W.save(); return ok({ cert }); },
    /* The population report (js/market/pop.js): your own slab on the tally when you reveal it; pop() → { cards }. */
    countPop(slab) { W.popAdd(slab); W.save(); return ok({}); },
    pop() { return ok({ cards: clone((W.load().pop || {}).cards || {}) }); },
    /* A card back from the grader, ungraded: js/app/grade-cancel.js. { cardId } or { error }. */
    cancelGrading(id) {
      let out = fail('No player.');
      Save.changeMe((p) => { out = ok(global.MosjesGradeCancel.take(p, id)); });
      return out;
    },
    /* The No. this slab would get next, nothing claimed (the Trader's "You get" preview): { no } or {}. */
    nextNo(slab) {
      const Tp = global.MosjesToppers;
      return ok(Tp && Tp.numbered(slab) ? { no: ((W.load().toppers || {})[Tp.key(slab)] || []).length + 1 } : {});
    },
    /* The No. for a 10 (js/market/toppers.js): { no }. */
    claimTopper(slab) {
      const no = W.number(Object.assign({}, slab), slab.id);
      W.save();
      return ok(no ? { no } : {});
    },

    /* Admin (godmode) and the dev panel. friend: a friend's name, or nothing for a random one. */
    startTrending(friend) { W.tick(); const t = W.startTrending(friend); W.save(); return ok({ trending: t }); },
    getHistory(cardId) { W.tick(); return ok({ sales: W.load().sales.filter((x) => !cardId || x.cardId === cardId).map(clone) }); },
    /* The lobby: Trending now, how many new deals and offers. */
    getNews(since) {
      const s = W.tick(), p = me(), seen = (p && s.seen[p.id]) || {}, now = W.now();
      const t = s.trending && now >= s.trending.starts && now < s.trending.ends ? clone(s.trending) : null;
      const open = s.deals.filter((d) => !d.soldTo && d.ends > now);
      const offers = p && s.offers[p.id] && s.offers[p.id].week === T().cycleKey(now, cyc()) ? s.offers[p.id].list.filter((o) => !o.done && !seen[o.id] && settle(o).ok).length : 0;
      return ok(Object.assign({ now, trending: t, newDeals: open.filter((d) => !seen[d.id]).length, newOffers: offers },
        global.MosjesRivals.news({ shelf: s.stock.map(shelf), sales: s.sales, since: since || 0, now })));
    },
    /* Mark deals and offers as seen (the dashed "new" outline goes away). */
    markSeen(ids) { const st = W.load(), p = me(); if (!p) return ok({}); const s = st.seen[p.id] || (st.seen[p.id] = {}); ids.forEach((id) => { s[id] = 1; }); W.save(); return ok({}); },
    /* After a won battle: each card in the winning deck gets the meta bonus. */
    battleWon(cardIds) { W.tick(); const st = W.load(); st.heat = global.MosjesMarketHeat.meta(st.heat, cardIds); W.save(); return ok({}); },
    /* Dev panel. */
    dev: {
      jump: (ms) => { W.jump(ms); return ok({ now: W.now() }); },
      nextMonday: () => { W.toNextMonday(); return ok({ now: W.now() }); },
      bots: (on) => { W.load().bots = !!on; W.save(); return ok({ bots: !!on }); },
      reset: () => { const { toppers, broken, cert, pop } = W.load(); giveCardsBack(); W.reset(); Object.assign(W.load(), { toppers, broken, cert, pop }); W.save(); heal(); return ok({}); },   // numbers stay
      state: () => W.load()
    }
  };

  global.LocalMarketService = Local;
})(window, window.MosjesSave);
