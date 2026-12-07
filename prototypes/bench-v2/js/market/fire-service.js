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
  const N = () => global.MosjesNpcs;
  /* The traders' wallets as of now (a copy: only money moves and the catch-up write them). */
  const wallets = () => N().pay(JSON.parse(JSON.stringify((F.world || {}).npcs || null)), T().dayKey(F.now()));
  const ok = (v) => Promise.resolve(v);
  const me = () => Save.me();

  const price = (cardId, g, finish) => F.price(F.view(), cardId, g, finish, F.now());
  /* What the Market pays (7 Dec): never the "few of them" supply bonus. */
  const payValue = (cardId, g, finish) => F.price(F.view(), cardId, g, finish, F.now(), true);
  const factor = (cardId) => J().factor(F.view(), cardId, F.now());
  const trendingNow = (cardId) => J().trendingAt(F.view(), cardId, F.now());
  const change = (cardId) => { const o = ((F.world || {}).dayOpen || {})[cardId]; return o ? factor(cardId) / o - 1 : 0; };
  function line(cardId, g, finish) {
    const b = P().gradePrice(cardId, g) * P().finishFactor(finish, g) * P().supplyFactor(cardId, finish);
    return (F.history[cardId] || []).map(([t, f]) => [t, Math.round(b * f)]);
  }
  /* A slab on the shelf, at its trader's (or the Market's) price. */
  const shelf = (x) => { const live = price(x.cardId, x.grade, x.finish); return Object.assign(F.clone(x), { kind: 'stock', price: N().shopPrice(x, live), live }); };
  const R = () => global.MosjesRivals;
  const secret = (finish) => global.MosjesCopies.secret(finish);   // never shown in the shared Market (7 Dec)
  const openListings = () => F.open.filter((l) => l.ends > F.now() && !secret(l.slab.finish));
  /* What is for sale: no secret version, and not the slabs whose rival's time is up (written down a moment later). */
  const onShelf = () => F.stock.filter((x) => !secret(x.finish) && !R().gone(x, F.now()));
  const seen = () => F.me.seen || {};
  const weekDeals = () => { const ids = (F.world || {}).dealIds || []; return F.deals.filter((d) => ids.indexOf(d.id) >= 0); };
  const deals = () => weekDeals().map((d) => Object.assign(F.clone(d), { live: price(d.cardId, d.grade, d.finish), isNew: !seen()[d.id] }));

  /* Before every read: the live copies are in, the jobs are caught up, the seller's side is settled. */
  async function prep() {
    await F.start();
    try { await F.ensureTicked(); } catch (e) { console.warn('[market] catch-up', e); }
    if (F.keep) F.keep();
    if (F.takeDue) F.takeDue();
  }
  /* A read that cannot reach the Market resolves to an empty answer with { error }, like a failed action. */
  const read = (fn, empty) => prep().then(fn, (e) => { console.error('[market]', e); return Object.assign({ error: 'The Market is not reachable right now.' }, empty); });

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
          price: price(c.id, g, fin), change: change(c.id), heat: factor(c.id), trending: trendingNow(c.id), line: line(c.id, g, fin),
          stock: stock.filter((x) => x.cardId === c.id).length, listings: open.filter((x) => x.slab.cardId === c.id).length,
          match: stock.filter((x) => x.cardId === c.id && like(x, f || {})).length + open.filter((x) => x.slab.cardId === c.id && like(x.slab, f || {})).length }));
        return { now: F.now(), grade: g, finish: fin, cards, trending: (F.world || {}).trending || null, deals: deals(), mine: F.open.filter((l) => l.ends > F.now() && l.seller === uid).map(F.clone) };
      }, { now: F.now(), grade: g, finish: fin, cards: [], trending: null, deals: [], mine: [] });
    },
    getCard(cardId) {
      return read(() => {
        const stock = onShelf().filter((x) => x.cardId === cardId).map(shelf).sort((a, b) => b.grade - a.grade);
        const listings = openListings().filter((l) => l.slab.cardId === cardId).map((l) => Object.assign(F.clone(l), { live: price(l.slab.cardId, l.slab.grade, l.slab.finish) }));
        return { cardId, stock, listings, change: change(cardId), trending: trendingNow(cardId),
          bands: C().bands.map(([g, label]) => ({ label, grade: g, line: line(cardId, g === 1 ? 6 : g, 'normal'), price: price(cardId, g === 1 ? 6 : g, 'normal') })) };
      }, { cardId, stock: [], listings: [], change: 0, trending: false, bands: [] });
    },
    /* Every slab the Market holds (sold to it by friends or by a trade), newest first, each at its live price. The daily refresh never touches these. */
    getStock() {
      return read(() => ({ stock: onShelf().map(shelf).sort((a, b) => (b.inAt || b.at || 0) - (a.inAt || a.at || 0)) }), { stock: [] });
    },
    quote(slabId) {
      return read(() => {
        const s = F.slabOf(me(), slabId);
        if (!s) return { error: 'That slab is not in your vault.' };
        const live = price(s.cardId, s.grade, s.finish);
        const lim = C().dailyQuickSellLimit, qs = F.me && F.me.quickSells, used = qs && qs.day === T().dayKey(F.now()) ? qs.n : 0;   // F.me: marketPlayers/{uid}, live
        const offer = N().quote(wallets(), F.stock, s.cardId, payValue(s.cardId, s.grade, s.finish), F.now()), quick = global.MosjesResale.pay(offer.price, s);
        return { live, quick, buyer: offer.trader ? offer.trader.name : null, capped: quick < offer.price, maxList: global.MosjesResale.maxList(live), change: change(s.cardId), line: line(s.cardId, s.grade, s.finish || 'normal'), trending: trendingNow(s.cardId),
          quickLeft: lim ? Math.max(0, lim - used) : null };   // quick sells left today (null = no limit)
      }, {});
    },
    gradeCheck(cardId, lo, hi, finish) {
      return read(() => {
        const odds = {};
        C().gradeOdds.forEach(([g, w]) => { odds[g] = w; });
        let sum = 0, wt = 0;
        for (let g = lo; g <= hi + 1e-9; g += 0.5) { const w = odds[g] || 1; sum += price(cardId, g, finish) * w; wt += w; }
        return { average: Math.round(sum / wt), fee: P().gradingFee(cardId, finish || 'normal'), lo, hi, finish: finish || 'normal' };
      }, {});
    },
    getWeeklyDeals() { return read(() => ({ deals: deals(), ends: T().nextCycle(F.now(), cyc()) }), { deals: [], ends: F.now() }); },

    /* This week's Trade offers (made the first time you look this week, from your unlocked slabs; kept in marketPlayers/{uid}). */
    getTradeOffers() {
      return read(() => {
        const p = me();
        if (!p) return { offers: [] };
        const now = F.now(), week = T().cycleKey(now, cyc()), free = p.slabs.filter((s) => !s.listing && !secret(s.finish));
        let mine = F.me.offers;
        if (!mine || mine.week !== week || (!mine.list.length && !mine.made && free.length)) {
          const [lo, hi] = (C().trades.perCycle || C().trades.perWeek), n = Math.min(free.length, lo + Math.floor(Math.random() * (hi - lo + 1))), pool = free.slice(), list = [];
          for (let i = 0; i < n; i++) {
            const s = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], o = O().makeTrade(s, Math.random, price, now, (id, g, f) => F.tradeValue(F.view(), id, g, f));
            if (o) { o.ends = T().nextCycle(now, cyc()); delete o.isNew; list.push(o); }
          }
          mine = { week, list, made: list.length > 0 };
          F.me = Object.assign({}, F.me, { offers: mine });
          F.fs().setDoc(F.ref('marketPlayers/' + F.uid), { offers: mine }, { merge: true }).catch((e) => console.error('[market] offers', e));
        }
        return { offers: mine.list.filter((o) => !o.done && !secret(o.askFinish)).map((o) => Object.assign(F.clone(o), { isNew: !seen()[o.id], coins: F.settle(F.view(), now, o, F.slabOf(p, o.ask)).coins,
          askNow: price(o.askCard, o.askGrade, o.askFinish), getNow: price(o.get.cardId, o.get.grade, o.get.finish),
          locked: !!(F.slabOf(p, o.ask) || {}).listing, gone: !F.slabOf(p, o.ask) })) };
      }, { offers: [] });
    },
    getHistory(cardId) { return read(() => ({ sales: F.sales.filter((x) => (!cardId || x.cardId === cardId) && !secret(x.finish)).map(F.clone) }), { sales: [] }); },
    /* The lobby: Trending now, a Confetti 10 deal, how many new deals and offers. */
    getNews(since) {
      return read(() => {
        const now = F.now(), t = (F.world || {}).trending, s = seen();
        const open = weekDeals().filter((d) => !d.soldTo && d.ends > now), mine = F.me.offers;
        return Object.assign({ now, trending: t && now >= t.starts && now < t.ends ? F.clone(t) : null, grail: F.clone(open.find((d) => d.finish === 'confetti' && d.grade >= 10) || null),
          newDeals: open.filter((d) => !s[d.id]).length, newOffers: mine && mine.week === T().cycleKey(now, cyc()) ? mine.list.filter((o) => !o.done && !s[o.id]).length : 0 },
        R().news({ shelf: F.stock.map(shelf), sales: F.sales, since: since || 0, now }));
      }, { now: F.now(), trending: null, grail: null, newDeals: 0, newOffers: 0, since: 0, hot: [], away: [], fresh: 0 });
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
