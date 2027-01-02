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

  function blank(now) {
    return Object.assign(global.MosjesMarketJobs.blank(now), { v: 1, offset: 0, stock: [], loose: {}, listings: [], offers: {},
      sales: [], quickSells: {}, bots: !!C().bots.on, cert: 0, seen: {}, toppers: {}, broken: {} });
  }
  const W = { KEY, rng: Math.random, realNow: () => Date.now(), st: null };

  W.load = function () {
    if (W.st) return W.st;
    let s = null;
    try { s = JSON.parse(global.localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    W.st = s && s.v === 1 ? Object.assign(blank(W.realNow()), s) : blank(W.realNow());
    if (global.MosjesFinishNames && global.MosjesFinishNames.upgrade(W.st)) W.save();   // a foil that got a new name
    if (global.MosjesRecall && global.MosjesRecall.world(W.st)) W.save();                // a card taken out of the game
    return W.st;
  };
  W.save = function () { try { global.localStorage.setItem(KEY, JSON.stringify(W.st)); } catch (e) { /* private mode */ } };
  /* Tests and the dev panel: forget the whole market on this device. */
  W.reset = function () { W.st = null; try { global.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
  W.now = () => W.realNow() + W.load().offset;

  /* This card's price factor right now: Heat × Trending. */
  W.trendingNow = (cardId) => { const t = W.load().trending, n = W.now(); return !!(t && n >= t.starts && n < t.ends && P().friendOf(cardId) === t.friend); };
  W.factor = (cardId) => H().get(W.load().heat, cardId) * (W.trendingNow(cardId) ? C().trendingBonus : 1);
  W.price = (cardId, g, finish) => P().live(cardId, g, finish || 'normal', H().get(W.load().heat, cardId) * H().swing(cardId, W.now()), W.trendingNow(cardId));

  /* This very slab: also its place among the low numbers (js/market/low-no.js). */
  W.slabPrice = (s) => Math.round(W.price(s.cardId, +s.grade, s.finish) * global.MosjesLowNo.factor(s));

  const J = () => global.MosjesMarketJobs;
  W.friends = () => J().friends();
  W.startTrending = function (friend, t) { return J().startTrending(W.load(), friend, t == null ? W.now() : t, W.rng); };
  /* Catch the world up to now (js/market/catch-up.js, the same jobs as the shared online world). Returns the state. */
  W.tick = function () {
    const s = W.load();
    J().catchUp(s, W.now(), { rng: W.rng, bot: s.bots && W.bot ? W.bot : null, npc: W.npc || null });
    if (W.takes) W.takes(W.now());
    W.save();
    return s;
  };
  /* Dev panel: move the market clock forward. */
  W.jump = function (ms) { W.tick(); W.load().offset += ms; return W.tick(); };
  W.toNextMonday = function () { W.jump(T().nextCycle(W.now(), C().cycle || 'week') - W.now() + 1000); };   // the next cycle (a day or a Monday)

  /* The two numbers of a slab (online: js/market/fire-grade.js): the next cert of this device, and for a 10 its No.
     holder = what stands in the card's list (default: the slab's id). */
  W.cert = () => { const s = W.load(); s.cert += 1; return s.cert; };
  W.number = function (slab, holder) {
    const Tp = global.MosjesToppers;
    if (!Tp || !Tp.numbered(slab)) return null;
    const s = W.load(), key = Tp.key(slab), old = s.toppers[Tp.oldKey(key)];
    for (let l = Tp.fill(s.toppers[key], old); l; l = Tp.fill(l, old)) s.toppers[key] = l;   // the Traded Slabs' old numbers are taken
    const r = Tp.claim(s.toppers[key], holder || slab.id);
    s.toppers[key] = r.ids;
    slab.topper = Tp.stamp(r.no);
    return r.no;
  };
  W.mint = function (slab, holder) { slab.cert = W.cert(); W.number(slab, holder); W.popAdd(slab); return slab; };
  /* The population tally of this device (online: js/market/fire-pop.js): { cards }. */
  W.popAdd = function (slab) {
    const P = global.MosjesPop, s = W.load(), doc = s.pop || (s.pop = { cards: {} });
    if (!P || !P.counts(doc, slab)) return;
    doc.cards = Object.assign({}, doc.cards, { [slab.cardId]: P.added((doc.cards || {})[slab.cardId], slab) });
  };

  W.sale = function (rec) {
    const s = W.load();
    s.sales.unshift(Object.assign({ t: W.now() }, rec));
    s.sales.length = Math.min(s.sales.length, C().salesKept);
  };
  W.heatSale = function (cardId, kind, half) { const s = W.load(); s.heat = H().applySale(s.heat, cardId, kind, half); };

  global.MosjesMarketWorld = W;
})(window);
