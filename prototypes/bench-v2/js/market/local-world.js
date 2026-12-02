/* Bench v2 Slab Market, Phase A: the market "world" that a real server would keep (docs/slab-market/SERVER.md).
   Here it runs in the browser: one localStorage key per device, with its own clock (real time + a playtest offset,
   so the dev panel can jump +6 h, +1 day, next Monday). tick() catches the world up hour by hour:
   Heat recovery, the daily wobble, Monday's Weekly Deals and Trending plan, Trending start/end, listings that run out,
   the 6-hourly price line, and (config flag) bot sellers and buyers.
   Players' coins and slabs are NOT here: they stay in each player's own save (MosjesSave); see js/market/local-service.js. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.market.v1';
  const C = () => global.MosjesMarketConfig;
  const H = () => global.MosjesMarketHeat;
  const P = () => global.MosjesMarketPrices;
  const T = () => global.MosjesMarketTime;
  const O = () => global.MosjesMarketOffers;
  const HOUR = 3600 * 1000;

  function blank(now) {
    return { v: 1, offset: 0, lastTick: now, heat: {}, dayKey: null, dayOpen: {}, history: {}, lastSample: 0,
      stock: [], listings: [], deals: [], dealsWeek: null, offers: {}, trending: null, trendPlan: null,
      sales: [], quickSells: {}, bots: !!C().bots.on, cert: 90000, seen: {} };
  }
  const W = { KEY, rng: Math.random, realNow: () => Date.now(), st: null };

  W.load = function () {
    if (W.st) return W.st;
    let s = null;
    try { s = JSON.parse(global.localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    W.st = s && s.v === 1 ? Object.assign(blank(W.realNow()), s) : blank(W.realNow());
    return W.st;
  };
  W.save = function () { try { global.localStorage.setItem(KEY, JSON.stringify(W.st)); } catch (e) { /* private mode */ } };
  /* Tests and the dev panel: forget the whole market on this device. */
  W.reset = function () { W.st = null; try { global.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
  W.now = () => W.realNow() + W.load().offset;

  /* This card's price factor right now: Heat × Trending. */
  W.trendingNow = (cardId) => { const t = W.load().trending, n = W.now(); return !!(t && n >= t.starts && n < t.ends && P().friendOf(cardId) === t.friend); };
  W.factor = (cardId) => H().get(W.load().heat, cardId) * (W.trendingNow(cardId) ? C().trendingBonus : 1);
  W.price = (cardId, g, finish) => P().live(cardId, g, finish || 'normal', H().get(W.load().heat, cardId), W.trendingNow(cardId));

  const friends = () => Array.from(new Set(P().cards().map((c) => P().friendOf(c.id)).filter(Boolean))).sort();
  W.friends = friends;

  function sample(s, t) {
    const keep = C().historyDays * 24 * HOUR;
    P().cards().forEach((c) => {
      const l = s.history[c.id] || (s.history[c.id] = []);
      l.push([t, +W.factor(c.id).toFixed(4)]);
      while (l.length && l[0][0] < t - keep) l.shift();
    });
    s.lastSample = t;
  }
  function newWeek(s, t) {
    const T0 = T().weekStart(t), ends = T().nextMonday(t);
    s.dealsWeek = T().weekKey(t);
    s.deals = [];
    for (let i = 0; i < C().deals.count; i++) { const d = O().rollDeal(W.rng, W.price, t); d.ends = ends; s.deals.push(d); }
    const [lo, hi] = C().trending.perWeek, n = lo + Math.floor(W.rng() * (hi - lo + 1)), times = [];
    for (let i = 0; i < n; i++) times.push(T0 + Math.floor(W.rng() * 7 * 24) * HOUR);
    s.trendPlan = { week: s.dealsWeek, times: times.filter((x) => x >= t - HOUR).sort((a, b) => a - b) };
  }
  W.startTrending = function (friend, t) {
    const s = W.load(); t = t == null ? W.now() : t;
    const list = friends();
    s.trending = { friend: friend && list.includes(friend) ? friend : list[Math.floor(W.rng() * list.length)], starts: t, ends: t + C().trending.hours * HOUR };
    return s.trending;
  };
  /* Catch the world up to now. Returns the state. Each step = one hour (or less, at the end). */
  W.tick = function () {
    const s = W.load(), now = W.now();
    if (!s.dayKey) { s.dayKey = T().dayKey(now); P().cards().forEach((c) => { s.dayOpen[c.id] = W.factor(c.id); }); }
    if (s.dealsWeek !== T().weekKey(now)) newWeek(s, Math.max(s.lastTick, T().weekStart(now)));
    let t = s.lastTick;
    const MAX = 60 * 24 * HOUR;   // a device that was away for months: only the last 60 days are played out
    if (now - t > MAX) { s.heat = H().recover(s.heat, (now - t - MAX) / HOUR); t = now - MAX; }
    while (t < now) {
      const step = Math.min(HOUR, now - t);
      t += step;
      s.heat = H().recover(s.heat, step / HOUR);
      if (T().dayKey(t) !== s.dayKey) {
        s.dayKey = T().dayKey(t);
        s.heat = H().wobble(s.heat, W.rng);
        if (s.trending && t >= s.trending.ends) s.trending = null;
        P().cards().forEach((c) => { s.dayOpen[c.id] = W.factor(c.id); });
      }
      if (s.dealsWeek !== T().weekKey(t)) newWeek(s, t);
      if (s.trending && t >= s.trending.ends) s.trending = null;
      const plan = s.trendPlan;
      while (plan && plan.times.length && plan.times[0] <= t) { const at = plan.times.shift(); if (!s.trending) W.startTrending(null, at); }
      if (t - s.lastSample >= C().historyEveryHours * HOUR) sample(s, t);
      s.listings.filter((l) => l.ends <= t).forEach((l) => W.onListingEnd && W.onListingEnd(l));
      s.listings = s.listings.filter((l) => l.ends > t);
      if (s.bots && W.bot) W.bot(s, t, step / HOUR);
    }
    s.lastTick = now;
    if (!s.lastSample) sample(s, now);
    W.save();
    return s;
  };
  /* Dev panel: move the market clock forward. */
  W.jump = function (ms) { W.tick(); W.load().offset += ms; return W.tick(); };
  W.toNextMonday = function () { W.jump(T().nextMonday(W.now()) - W.now() + 1000); };

  W.sale = function (rec) {
    const s = W.load();
    s.sales.unshift(Object.assign({ t: W.now() }, rec));
    s.sales.length = Math.min(s.sales.length, C().salesKept);
  };
  W.heatSale = function (cardId, kind, half) { const s = W.load(); s.heat = H().applySale(s.heat, cardId, kind, half); };

  global.MosjesMarketWorld = W;
})(window);
