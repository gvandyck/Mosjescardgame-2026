/* Bench v2 shared Slab Market, part 4: FirestoreMarketService, the online MarketService (same Promise methods as
   js/market/local-service.js, so no screen changes). This file: everything that only reads (from the live mirror,
   js/market/fire-mirror.js). The money moves are in js/market/fire-moves.js; the seller's side of a sale in fire-keep.js. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const T = () => global.MosjesMarketTime;
  const cyc = () => C().cycle || 'week';   // the market's cycle: 'day' or 'week' (js/market/config.js)
  const J = () => global.MosjesMarketJobs;
  const O = () => global.MosjesMarketOffers;
  const H = () => global.MosjesMarketHeat;
  const ok = (v) => Promise.resolve(v);
  const me = () => Save.me();

  const price = (cardId, g, finish) => F.price(F.view(), cardId, g, finish, F.now());
  /* What the shop pays for a slab like this (the one Sell price). */
  const sellOf = (cardId, g, finish) => F.sellOf(F.view(), cardId, g, finish, F.now());
  const slabPrice = (s) => F.slabPrice(F.view(), s, F.now());   // this very slab, its No. counted
  const sellSlab = (s) => F.sellSlab(F.view(), s, F.now());
  const offerSlab = (s) => F.offerSlab(F.view(), s, F.now());
  const trendingNow = (cardId) => J().trendingAt(F.view(), cardId, F.now());
  const change = (cardId) => {
    const o = ((F.world || {}).dayOpen || {})[cardId], now = F.now();
    return o ? J().factor(F.view(), cardId, now) * H().swing(cardId, now) / (o * H().swing(cardId, T().dayStart(now))) - 1 : 0;
  };
  const factor = (cardId) => J().factor(F.view(), cardId, F.now());
  function line(cardId, g, finish) {
    const b = P().worth(cardId, g, finish);
    return H().line(F.history[cardId], cardId, b, F.now(), price(cardId, g, finish));
  }
  /* A slab on the shelf, at the one Buy price. */
  const shelf = (x) => { const live = slabPrice(x); return Object.assign(F.clone(x), { kind: 'stock', price: P().buyFor(live), live }); };
  const R = () => global.MosjesRivals;
  const openListings = () => F.open;
  const lc = (l) => global.MosjesRawListing.cardIdOf(l);   // slab or raw card (21 Dec)   // a listing never runs out; an old `ends` is ignored (18 Dec)
  /* What is for sale: not the slabs whose rival's time is up (written down a moment later). */
  const onShelf = () => F.stock.filter((x) => !R().gone(x, F.now()));
  const seen = () => F.me.seen || {};
  const weekDeals = () => { const ids = (F.world || {}).dealIds || []; return F.deals.filter((d) => ids.indexOf(d.id) >= 0); };
  const deals = () => weekDeals().map((d) => {
    const live = slabPrice(Object.assign({}, d, { topper: { no: F.dealNo(d) } }));   // a 10 counts the No. it will get
    return Object.assign(F.clone(d), { live, price: d.soldTo ? d.price : P().dealFor(d, live), topper: !d.soldTo && F.knownNo(d) ? global.MosjesToppers.stamp(F.knownNo(d)) : undefined, isNew: !seen()[d.id] });
  });

  /* Before every read: the live copies are in, the jobs are caught up, the seller's side is settled. */
  async function prep(fresh) {
    await (fresh ? F.fresh() : F.start());   // fresh: a screen that lists what the Market holds (js/market/fire-live.js)
    try { await F.ensureTicked(); } catch (e) { console.warn('[market] catch-up', e); }
    if (F.sendBroken) F.sendBroken();
    await F.readDealNos(weekDeals().concat(((F.me.offers || {}).list || []).filter((o) => !o.done).map((o) => o.get)));
    if (F.keep) F.keep();
    if (F.takeDue) F.takeDue();
  }
  /* A read that cannot reach the Market resolves to an empty answer with { error }, like a failed action. */
  const read = (fn, empty, fresh) => prep(fresh).then(fn, (e) => { console.error('[market]', e); return Object.assign({ error: 'The Market is not reachable right now.' }, empty); });

  let making = null;   // Trade offers being made
  const Fire = {
    kind: 'firestore',
    now: () => F.now(),
    /* Screens call fn() whenever something in the shared market changed (debounced). Returns an "unwatch". */
    watch: (fn) => F.onChange(fn),

    getBoard(f) {
      const g = (f && f.grade) || 9, fin = (f && f.finish) || 'normal';
      return read(() => {
        const open = openListings(), stock = onShelf(), uid = F.uid, like = global.MosjesCopies.like;
        const cards = P().cards().map((c) => ({
          cardId: c.id, name: c.name, epithet: c.epithet || '', kind: c.kind, type: c.type || null, friend: P().friendOf(c.id), level: P().levelOf(c.id),
          price: price(c.id, g, fin), sell: offerSlab({ cardId: c.id, grade: g, finish: fin }), mark: H().mark(line(c.id, g, fin)), change: change(c.id), heat: factor(c.id), trending: trendingNow(c.id), line: line(c.id, g, fin),
          stock: stock.filter((x) => x.cardId === c.id).length, listings: open.filter((x) => lc(x) === c.id).length,
          match: stock.filter((x) => x.cardId === c.id && like(x, f || {})).length + open.filter((x) => x.slab && x.slab.cardId === c.id && like(x.slab, f || {})).length }));
        return { now: F.now(), grade: g, finish: fin, cards, trending: (F.world || {}).trending || null, deals: deals(), mine: F.open.filter((l) => l.seller === uid).map(F.clone),
          players: openListings().filter((l) => l.seller !== uid).map(F.clone).sort((a, b) => (b.at || 0) - (a.at || 0)) };
      }, { now: F.now(), grade: g, finish: fin, cards: [], trending: null, deals: [], mine: [], players: [] }, true);
    },
    getCard(cardId) {
      return read(() => {
        const stock = onShelf().filter((x) => x.cardId === cardId).map(shelf).sort((a, b) => b.grade - a.grade);
        const listings = openListings().filter((l) => lc(l) === cardId).map((l) => Object.assign(F.clone(l), l.slab ? { live: slabPrice(l.slab) } : {}));
        return { cardId, stock, listings, change: change(cardId), trending: trendingNow(cardId),
          bands: C().bands.map(([g, label]) => ({ label, grade: g, line: line(cardId, g === 1 ? 6 : g, 'normal'), price: price(cardId, g === 1 ? 6 : g, 'normal'), sell: sellOf(cardId, g === 1 ? 6 : g, 'normal') })) };
      }, { cardId, stock: [], listings: [], change: 0, trending: false, bands: [] }, true);
    },
    /* Every slab the Market holds (sold to it by friends or by a trade), newest first, each at its Buy price. The daily refresh never touches these. */
    getStock() {
      return read(() => ({ stock: onShelf().map(shelf).sort((a, b) => (b.inAt || b.at || 0) - (a.inAt || a.at || 0)) }), { stock: [] }, true);
    },
    /* What the shop pays for this slab right now, at once (no Promise, no read): the number "Sell for" shows. null until the
       Market's world (today's Heat) is in; it comes with the light listeners every screen already has. */
    sellNow(s) { if (!s || s.ruil) return 0; return F.world ? offerSlab(s) : null; },
    /* The Market's price for a slab like this right now, at once: the number its tile shows. null until the world is in. */
    priceNow(s) { return s && F.world ? slabPrice(s) : null; },
    quote(slabId) {
      return read(() => {
        const s = F.slabOf(me(), slabId);
        if (!s) return { error: 'That slab is not in your vault.' };
        if (s.ruil) return { error: 'The Market does not buy Daggoe’s slabs. Players do.' };
        const live = slabPrice(s);
        const lim = C().dailySellLimit, qs = F.me && F.me.quickSells, used = qs && qs.day === T().dayKey(F.now()) ? qs.n : 0;   // F.me: marketPlayers/{uid}, live
        const l = line(s.cardId, s.grade, s.finish || 'normal');
        return { live, sell: offerSlab(s), full: sellSlab(s), maxList: global.MosjesResale.maxList(live), change: change(s.cardId), mark: H().mark(l),
          line: l.map(([t, v]) => [t, P().sellFor(global.MosjesLowNo.price(v, s), s.grade, s.finish || 'normal')]), trending: trendingNow(s.cardId),
          quickLeft: lim ? Math.max(0, lim - used) : null };   // sells left today (null = no limit)
      }, {});
    },
    gradeCheck(cardId, lo, hi, finish) {
      return read(() => {
        const odds = {};
        C().gradeOdds.forEach(([g, w]) => { odds[g] = w; });
        let sum = 0, wt = 0;
        for (let g = lo; g <= hi + 1e-9; g += 0.5) { const w = odds[g] || 1; sum += sellOf(cardId, g, finish) * w; wt += w; }
        return { average: Math.round(sum / wt), fee: P().gradingFee(cardId, finish || 'normal'), lo, hi, finish: finish || 'normal' };
      }, {});
    },
    getWeeklyDeals() { return read(() => ({ deals: deals(), ends: T().nextCycle(F.now(), cyc()) }), { deals: [], ends: F.now() }); },

    /* This week's Trade offers (made the first time you look this week, from your unlocked slabs; kept in marketPlayers/{uid}). */
    getTradeOffers() {
      return read(async () => {
        while (making) await making;   // two screens asking at once: one set of offers
        const p = me();
        if (!p) return { offers: [] };
        const now = F.now(), week = T().cycleKey(now, cyc()), free = p.slabs.filter((s) => !s.listing && !s.ruil);
        const uid = F.uid;
        let mine = F.me.offers;
        if (!mine || mine.week !== week || (!mine.list.length && !mine.made && free.length)) {
          const [lo, hi] = (C().trades.perCycle || C().trades.perWeek), n = Math.min(free.length, lo + Math.floor(Math.random() * (hi - lo + 1))), pool = free.slice(), list = [];
          let made;
          making = new Promise((res) => { made = res; });
          try {
            for (let i = 0; i < n; i++) {
              const s = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], o = await F.makeTrade(s, sellOf, now);
              if (o) { o.ends = T().nextCycle(now, cyc()); delete o.isNew; list.push(o); }
            }
            mine = { week, list, made: list.length > 0 };
            if (F.uid !== uid) return { offers: [] };   // another account meanwhile
            F.me = Object.assign({}, F.me, { offers: mine });
          } finally { making = null; made(); }
          F.fs().setDoc(F.ref('marketPlayers/' + F.uid), { offers: mine }, { merge: true }).catch((e) => console.error('[market] offers', e));
        }
        const its = (o) => F.slabOf(p, o.ask), stands = (o) => F.settle(F.view(), now, o, its(o));
        return { offers: mine.list.filter((o) => !o.done && stands(o).ok).map((o) => Object.assign(F.clone(o), { isNew: !seen()[o.id], coins: stands(o).coins,
          askNow: its(o) ? sellSlab(its(o)) : sellOf(o.askCard, o.askGrade, o.askFinish), get: F.clone(F.offered(o)), getNow: sellSlab(F.offered(o)),
          locked: !!(F.slabOf(p, o.ask) || {}).listing, gone: !F.slabOf(p, o.ask) })) };
      }, { offers: [] });
    },
    getHistory(cardId) { return read(() => ({ sales: F.sales.filter((x) => !cardId || x.cardId === cardId).map(F.clone) }), { sales: [] }); },
    /* The lobby: Trending now, how many new deals and offers. */
    getNews(since) {
      return read(() => {
        const now = F.now(), t = (F.world || {}).trending, s = seen();
        const open = weekDeals().filter((d) => !d.soldTo && d.ends > now), mine = F.me.offers;
        return Object.assign({ now, trending: t && now >= t.starts && now < t.ends ? F.clone(t) : null, newDeals: open.filter((d) => !s[d.id]).length, newOffers: mine && mine.week === T().cycleKey(now, cyc()) ? mine.list.filter((o) => !o.done && !s[o.id] && F.settle(F.view(), now, o, F.slabOf(me() || {}, o.ask)).ok).length : 0 },
        R().news({ shelf: F.stock.map(shelf), sales: F.sales, since: since || 0, now }));
      }, { now: F.now(), trending: null, newDeals: 0, newOffers: 0, since: 0, hot: [], away: [], fresh: 0 });
    },
    /* Deals and offers you have seen (the dashed "new" outline goes away): marketPlayers/{uid}.seen. */
    markSeen(ids) {
      if (!F.uid || !ids.length) return ok({});
      const add = {}; ids.forEach((id) => { add[id] = 1; });
      F.me = Object.assign({}, F.me, { seen: Object.assign({}, seen(), add) });
      F.fs().setDoc(F.ref('marketPlayers/' + F.uid), { seen: add }, { merge: true }).catch((e) => console.error('[market] seen', e));
      return ok({});
    }
  };

  global.FirestoreMarketService = Fire;
})(window, window.MosjesSave);
