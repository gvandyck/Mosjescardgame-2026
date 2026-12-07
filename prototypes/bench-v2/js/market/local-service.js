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

  const me = () => Save.me();
  const ok = (v) => Promise.resolve(v);
  const fail = (error) => Promise.resolve({ error });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const slabOf = (p, id) => (p.slabs || []).find((s) => s.id === id) || null;
  const bare = (s) => { const c = clone(s); delete c.listing; delete c.isNew; delete c.heldUntil; delete c.undo; delete c.owner; delete c.ownerName; delete c.markup; delete c.rival; delete c.rivalName; delete c.takeAt; return c; };
  /* The resale wait and the 2-minute undo of a bought slab: js/market/buy-hold.js. */
  const B = () => global.MosjesBuyHold;
  const held = (s) => B().hold(s, W.now());
  const holdMsg = (s) => B().holdMsg(s, W.now());
  /* Add a bought slab to the buyer, with its undo; heat0 = the Heat before the buy. */
  const bought = (p, got, kind, ref, price, heat0, back) => addSlab(p, B().open(p, got, { kind, ref, price, t: W.now(), sales: W.load().sales,
    fix: B().clamped(heat0, global.MosjesMarketHeat.applySale(heat0, got.cardId, 'buy', kind === 'listing'), got.cardId, kind === 'listing'), back }));
  /* On the shelf a slab carries no price stamp: whoever buys it gets a new one (js/market/resale.js). */
  const forShelf = (s) => { const c = bare(s); delete c.paid; return c; };
  const certNext = () => { const s = W.load(); s.cert += 1; return s.cert; };
  const newSlab = (o) => ({ id: 's' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), cardId: o.cardId, grade: o.grade, at: W.now(),
    scores: o.scores, cert: certNext(), finish: o.finish, holo: o.finish !== 'normal' });

  /* Change any player: the one playing (changeMe), or (device save only) another profile on this device. */
  function editPlayer(id, fn) {
    const cur = Save.current();
    if (cur && cur.id === id) return Save.changeMe(fn);
    if (Save.mode !== 'local') return null;
    const prof = Save.profiles().find((x) => x.id === id);
    if (!prof) return null;
    const p = Object.assign(Save.defaults(), clone(prof));
    fn(p);
    return Save.update(id, { coins: p.coins, slabs: p.slabs, slabVault: p.slabVault });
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
    p.slabVault = Object.assign({ featured: null, open: null, cert: 0 }, p.slabVault);
    if (!p.slabVault.featured) p.slabVault.featured = s.id;
  }
  const quote = (s) => W.price(s.cardId, s.grade, s.finish || 'normal');
  const NOT_FOR_SALE = 'This slab can’t be sold on the Market yet.';
  /* What the Market pays (7 Dec): never the "few of them" supply bonus, only players pay each other that. */
  const payValue = (cardId, g, finish) => W.price(cardId, g, finish, true);
  /* A Trade offer counts your slab without Trending either: the coins that come with it are fixed for the whole day. */
  const tradeValue = (cardId, g, finish) => P().live(cardId, g, finish, global.MosjesMarketHeat.get(W.load().heat, cardId), false, true);
  /* Quick sell: the best trader's offer, or the Market's cheap fallback (js/market/npcs.js); a slab you bought from the
     computer never gets more than its stamp allows. { price, trader, capped } */
  function offerFor(s) {
    const o = N().quote(W.wallets(), W.load().stock, s.cardId, payValue(s.cardId, s.grade, s.finish || 'normal'), W.now());
    const price = global.MosjesResale.pay(o.price, s);
    return { price, trader: o.trader, capped: price < o.price };
  }
  /* A Trade offer as it stands now (fewer coins when your slab's value dropped). */
  const settle = (o, s) => global.MosjesResale.settle(o, global.MosjesResale.counted(s || {}, tradeValue(o.askCard, o.askGrade, o.askFinish)));
  /* A slab on the shelf, at its trader's (or the Market's) price. */
  const shelf = (x) => Object.assign(clone(x), { kind: 'stock', price: N().shopPrice(x, quote(x)), live: quote(x) });
  W.onListingEnd = (l) => { editPlayer(l.seller, (p) => { const s = slabOf(p, l.slab.id); if (s) delete s.listing; }); };

  /* A card's price line (7 days) for one grade and finish. */
  function line(cardId, g, finish) {
    const base = P().gradePrice(cardId, g) * P().finishFactor(finish, g) * P().supplyFactor(cardId, finish);
    return (W.load().history[cardId] || []).map(([t, f]) => [t, Math.round(base * f)]);
  }
  const change = (cardId) => { const o = W.load().dayOpen[cardId]; return o ? W.factor(cardId) / o - 1 : 0; };

  /* A slab marked as listed whose listing the world no longer has (the market was reset): unlock it. */
  function heal() {
    const p = me(), ids = W.load().listings.map((l) => l.id);
    if (p && p.slabs.some((x) => x.listing && ids.indexOf(x.listing) < 0)) Save.changeMe((x) => { x.slabs.forEach((y) => { if (y.listing && ids.indexOf(y.listing) < 0) delete y.listing; }); });
  }

  const Local = {
    kind: 'local',
    now: () => W.now(),

    /* The Market board. f = { grade, finish } (the price each tile shows); filters and sort are done by the screen. */
    getBoard(f) {
      const s = W.tick();
      heal();
      const g = (f && f.grade) || 9, fin = (f && f.finish) || 'normal', p = me();
      const Cp = global.MosjesCopies, stock = s.stock.filter((x) => !Cp.secret(x.finish)), open = s.listings.filter((l) => !Cp.secret(l.slab.finish));
      const cards = P().cards().map((c) => ({
        cardId: c.id, name: c.name, epithet: c.epithet || '', kind: c.kind, type: c.type || null, friend: P().friendOf(c.id), level: P().levelOf(c.id),
        price: W.price(c.id, g, fin), change: change(c.id), heat: W.factor(c.id), trending: W.trendingNow(c.id), line: line(c.id, g, fin),
        stock: stock.filter((x) => x.cardId === c.id).length, listings: open.filter((x) => x.slab.cardId === c.id).length,
        match: stock.filter((x) => x.cardId === c.id && Cp.like(x, f || {})).length + open.filter((x) => x.slab.cardId === c.id && Cp.like(x.slab, f || {})).length }));
      return ok({ now: W.now(), grade: g, finish: fin, cards, trending: s.trending, deals: Local._deals(), mine: p ? s.listings.filter((l) => l.seller === p.id).map(clone) : [] });
    },
    /* One card: what the Market holds, player listings, the price line per band. */
    getCard(cardId) {
      const s = W.tick();
      return ok({ cardId, stock: s.stock.filter((x) => x.cardId === cardId && !global.MosjesCopies.secret(x.finish)).map(shelf).sort((a, b) => b.grade - a.grade),
        listings: s.listings.filter((l) => l.slab.cardId === cardId && !global.MosjesCopies.secret(l.slab.finish)).map((l) => Object.assign(clone(l), { live: W.price(l.slab.cardId, l.slab.grade, l.slab.finish || 'normal') })), change: change(cardId), trending: W.trendingNow(cardId),
        bands: C().bands.map(([g, label]) => ({ label, grade: g, line: line(cardId, g === 1 ? 6 : g, 'normal'), price: W.price(cardId, g === 1 ? 6 : g, 'normal') })) });
    },
    /* Every slab the Market holds, newest first, each at its live price (same as the online getStock). */
    getStock() {
      const s = W.tick();
      return ok({ stock: s.stock.filter((x) => !global.MosjesCopies.secret(x.finish)).map((x, i) => [x, i]).sort((a, b) => (b[0].inAt || b[0].at || 0) - (a[0].inAt || a[0].at || 0) || b[1] - a[1])
        .map((p) => shelf(p[0])) });
    },
    /* For the Sell sheet: live price, today's change, the line, what the Market pays. */
    quote(slabId) {
      W.tick(); heal();
      const s = slabOf(me(), slabId);
      if (!s) return fail('That slab is not in your vault.');
      const lim = C().dailyQuickSellLimit, qs = W.load().quickSells[me().id], used = qs && qs.day === T().dayKey(W.now()) ? qs.n : 0;
      const offer = offerFor(s);
      return ok({ live: quote(s), quick: offer.price, buyer: offer.trader ? offer.trader.name : null, capped: offer.capped, maxList: global.MosjesResale.maxList(quote(s)), change: change(s.cardId), line: line(s.cardId, s.grade, s.finish || 'normal'), trending: W.trendingNow(s.cardId),
        quickLeft: lim ? Math.max(0, lim - used) : null });   // quick sells left today (null = no limit)
    },
    /* Grade check before "Send to grading": the average live price over the guessed range (half grades weighted by pull odds). */
    gradeCheck(cardId, lo, hi, finish) {
      W.tick();
      const odds = {};
      C().gradeOdds.forEach(([g, w]) => { odds[g] = w; });
      let sum = 0, wt = 0;
      for (let g = lo; g <= hi + 1e-9; g += 0.5) { const w = odds[g] || 1; sum += W.price(cardId, g, finish || 'normal') * w; wt += w; }
      return ok({ average: Math.round(sum / wt), fee: P().gradingFee(cardId, finish || 'normal'), lo, hi, finish: finish || 'normal' });
    },

    quickSell(slabId) {
      W.tick();
      const st = W.load(), p = me(), s = p && slabOf(p, slabId);
      if (!s) return fail('That slab is not in your vault.');
      if (s.listing) return fail('This slab is listed for players. Cancel the listing first.');
      if (global.MosjesCopies.secret(s.finish)) return fail(NOT_FOR_SALE);
      if (holdMsg(s)) return fail(holdMsg(s));
      const day = T().dayKey(W.now()), q = st.quickSells[p.id] = st.quickSells[p.id] && st.quickSells[p.id].day === day ? st.quickSells[p.id] : { day, n: 0 };
      if (C().dailyQuickSellLimit && q.n >= C().dailyQuickSellLimit) return fail('You can sell ' + C().dailyQuickSellLimit + ' slabs to the Market per day.');
      const offer = offerFor(s), pay = offer.price, trader = offer.trader;
      let moved = null;
      Save.changeMe((x) => { moved = removeSlab(x, slabId); if (moved) { x.coins += pay; B().close(x); } });
      if (!moved) return fail('That slab is not in your vault.');
      q.n += 1;
      if (trader) st.npcs.coins[trader.id] -= pay;
      st.stock.push(W.listed(Object.assign(forShelf(moved), { inAt: W.now() }), trader));
      W.sale({ kind: 'quick', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price: pay, seller: p.id, sellerName: p.name,
        buyer: trader ? trader.id : 'market', buyerName: trader ? trader.name : null });
      W.heatSale(s.cardId, 'sell');
      W.save();
      return ok({ coins: pay, buyer: trader ? trader.name : null });
    },
    /* Buy a slab the Market holds, at the live price. */
    buy(stockId) {
      const was = W.load().stock.find((x) => x.id === stockId), late = was && global.MosjesRivals.gone(was, W.now()) ? was.rivalName : null;
      W.tick();
      const st = W.load(), p = me(), i = st.stock.findIndex((x) => x.id === stockId);
      if (i < 0) return fail((late || 'Someone') + ' was faster: that slab is gone.');
      const s = st.stock[i], price = N().shopPrice(s, quote(s));
      if (!p || p.coins < price) return fail('You need ' + price + ' coins.');
      st.stock.splice(i, 1);
      const asShelved = clone(s);   // an undo puts exactly this back
      if (s.owner) W.wallets().coins[s.owner] = (W.wallets().coins[s.owner] || 0) + price;   // the trader gets your coins
      const got = held(bare(s)); delete got.inAt; got.at = W.now(); got.paid = price;
      Save.changeMe((x) => { x.coins -= price; bought(x, got, 'market', stockId, price, st.heat, asShelved); });
      W.sale({ kind: 'market', cardId: s.cardId, grade: s.grade, finish: s.finish || 'normal', price, buyer: p.id, buyerName: p.name, seller: s.owner || 'market', sellerName: s.ownerName || null });
      W.heatSale(s.cardId, 'buy');
      W.save();
      return ok({ slab: got, price });
    },
    listForPlayers(slabId, price, days) {
      W.tick();
      const st = W.load(), p = me(), s = p && slabOf(p, slabId);
      price = Math.floor(+price);
      if (!s) return fail('That slab is not in your vault.');
      if (s.listing) return fail('This slab is already listed.');
      if (global.MosjesCopies.secret(s.finish)) return fail(NOT_FOR_SALE);
      if (holdMsg(s)) return fail(holdMsg(s));
      if (!(price >= C().minListPrice)) return fail('The lowest price is ' + C().minListPrice + ' coins.');
      if (price > global.MosjesResale.maxList(quote(s))) return fail('The highest price for this slab is ' + global.MosjesResale.maxList(quote(s)) + ' coins.');
      if (C().listDays.indexOf(+days) < 0) return fail('Pick 1, 3 or 7 days.');
      const l = { id: 'l' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), slab: bare(s), seller: p.id, sellerName: p.name, price, at: W.now(), ends: W.now() + days * C().DAY };
      Save.changeMe((x) => { const y = slabOf(x, slabId); B().close(x); y.listing = l.id; if (x.slabVault && x.slabVault.featured === slabId) x.slabVault.featured = null; });
      st.listings.push(l);
      W.save();
      return ok({ listing: clone(l) });
    },
    cancelListing(listingId) {
      W.tick();
      const st = W.load(), p = me(), l = st.listings.find((x) => x.id === listingId);
      if (!l || !p || l.seller !== p.id) return fail('That listing is not yours or is gone.');
      st.listings = st.listings.filter((x) => x !== l);
      Save.changeMe((x) => { const y = slabOf(x, l.slab.id); if (y) delete y.listing; });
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
      let moved = null;
      if (String(l.seller).indexOf('bot:') === 0) moved = clone(l.slab);
      else editPlayer(l.seller, (x) => { moved = removeSlab(x, l.slab.id); if (moved) x.coins += l.price; });
      if (!moved) { st.listings = st.listings.filter((x) => x !== l); W.save(); return { error: 'That slab is gone.' }; }
      st.listings = st.listings.filter((x) => x !== l);
      const got = held(bare(moved)); got.at = W.now();
      if (String(l.seller).indexOf('bot:') === 0) got.paid = l.price;   // a test bot's slab is the computer's
      if (editBuyer) editBuyer((x) => { x.coins -= l.price; bought(x, got, 'listing', l.id, l.price, st.heat, l); });
      W.sale({ kind: 'listing', cardId: got.cardId, grade: got.grade, finish: got.finish || 'normal', price: l.price, buyer: buyerId, buyerName, seller: l.seller, sellerName: l.sellerName });
      W.heatSale(got.cardId, 'buy', true);
      W.save();
      return { slab: got, price: l.price };
    },

    _deals() {
      const st = W.load();
      return st.deals.map((d) => Object.assign(clone(d), { live: W.price(d.cardId, d.grade, d.finish), isNew: !(st.seen[(me() || {}).id] || {})[d.id] }));
    },
    getWeeklyDeals() { W.tick(); return ok({ deals: Local._deals(), ends: T().nextCycle(W.now(), cyc()) }); },
    buyDeal(dealId) {
      W.tick();
      const st = W.load(), p = me(), d = st.deals.find((x) => x.id === dealId);
      if (!d || d.soldTo || d.ends <= W.now()) return fail('Someone was faster: that deal is gone.');
      if (!p || p.coins < d.price) return fail('You need ' + d.price + ' coins.');
      d.soldTo = p.id; d.soldName = p.name;
      const got = held(newSlab(d)); got.paid = d.price;
      Save.changeMe((x) => { x.coins -= d.price; bought(x, got, 'deal', d.id, d.price, st.heat); });
      W.sale({ kind: 'deal', cardId: d.cardId, grade: d.grade, finish: d.finish, price: d.price, buyer: p.id, buyerName: p.name, seller: 'market' });
      W.heatSale(d.cardId, 'buy');
      W.save();
      return ok({ slab: got, price: d.price });
    },

    /* This week's Trade offers for the player (made the first time they look this week, from their unlocked slabs). */
    getTradeOffers() {
      W.tick();
      const st = W.load(), p = me();
      if (!p) return ok({ offers: [] });
      const week = T().cycleKey(W.now(), cyc()), mine = st.offers[p.id];
      const free = p.slabs.filter((s) => !s.listing && !global.MosjesCopies.secret(s.finish));
      if (!mine || mine.week !== week || (!mine.list.length && !mine.made && free.length)) {
        const [lo, hi] = (C().trades.perCycle || C().trades.perWeek), n = Math.min(free.length, lo + Math.floor(W.rng() * (hi - lo + 1))), pool = free.slice(), list = [];
        for (let i = 0; i < n; i++) {
          const s = pool.splice(Math.floor(W.rng() * pool.length), 1)[0], o = O().makeTrade(s, W.rng, W.price, W.now(), tradeValue);
          if (o) { o.ends = T().nextCycle(W.now(), cyc()); list.push(o); }
        }
        st.offers[p.id] = { week, list, made: list.length > 0 };
        W.save();
      }
      const seen = st.seen[p.id] || {};
      return ok({ offers: st.offers[p.id].list.filter((o) => !o.done && !global.MosjesCopies.secret(o.askFinish)).map((o) => Object.assign(clone(o), { isNew: !seen[o.id], coins: settle(o, slabOf(p, o.ask)).coins,
        askNow: W.price(o.askCard, o.askGrade, o.askFinish), getNow: W.price(o.get.cardId, o.get.grade, o.get.finish), locked: !!(slabOf(p, o.ask) || {}).listing, gone: !slabOf(p, o.ask) })) });
    },
    acceptTrade(offerId) {
      W.tick();
      const st = W.load(), p = me(), mine = p && st.offers[p.id], o = mine && mine.list.find((x) => x.id === offerId && !x.done);
      if (!o) return fail('That offer is gone.');
      const s = slabOf(p, o.ask);
      if (!s) return fail('The slab it asks for is no longer in your vault.');
      if (s.listing) return fail('That slab is listed for players. Cancel the listing first.');
      const deal = settle(o, s), got = held(newSlab(o.get));
      got.paid = deal.paid;
      let moved = null;
      Save.changeMe((x) => { moved = removeSlab(x, o.ask); if (moved) { B().close(x); addSlab(x, got); x.coins += deal.coins; } });
      o.done = 'accepted';
      st.stock.push(W.listed ? W.listed(Object.assign(forShelf(moved), { inAt: W.now() }), null) : Object.assign(forShelf(moved), { inAt: W.now() }));
      W.sale({ kind: 'trade', cardId: o.askCard, grade: o.askGrade, finish: o.askFinish, price: o.getValue + deal.coins, seller: p.id, sellerName: p.name, buyer: 'market', got: o.get.cardId });
      W.heatSale(o.askCard, 'sell', true);
      W.heatSale(o.get.cardId, 'buy', true);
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

    /* A number for a topper slab (js/market/toppers.js). { no, of }, or { full: true } when every number is taken. */
    claimTopper(slab) {
      const Tp = global.MosjesToppers, of = Tp.max(slab);
      if (!of) return ok({});
      const st = W.load(), key = Tp.key(slab), r = Tp.claim(st.toppers[key], slab.id, of);
      st.toppers[key] = r.ids;
      W.save();
      return ok(r.no ? { no: r.no, of } : { full: true });
    },

    /* Admin (godmode) and the dev panel. friend: a friend's name, or nothing for a random one. */
    startTrending(friend) { W.tick(); const t = W.startTrending(friend); W.save(); return ok({ trending: t }); },
    getHistory(cardId) { W.tick(); return ok({ sales: W.load().sales.filter((x) => (!cardId || x.cardId === cardId) && !global.MosjesCopies.secret(x.finish)).map(clone) }); },
    /* The lobby: Trending now, a Confetti 10 deal, how many new deals and offers. */
    getNews(since) {
      const s = W.tick(), p = me(), seen = (p && s.seen[p.id]) || {}, now = W.now();
      const t = s.trending && now >= s.trending.starts && now < s.trending.ends ? clone(s.trending) : null;
      const open = s.deals.filter((d) => !d.soldTo && d.ends > now);
      const offers = p && s.offers[p.id] && s.offers[p.id].week === T().cycleKey(now, cyc()) ? s.offers[p.id].list.filter((o) => !o.done && !seen[o.id]).length : 0;
      return ok(Object.assign({ now, trending: t, grail: clone(open.find((d) => d.finish === 'confetti' && d.grade >= 10) || null), newDeals: open.filter((d) => !seen[d.id]).length, newOffers: offers },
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
      reset: () => { const numbered = W.load().toppers; W.reset(); W.load().toppers = numbered; W.save(); heal(); return ok({}); },   // numbers stay
      state: () => W.load()
    }
  };

  global.LocalMarketService = Local;
})(window, window.MosjesSave);
