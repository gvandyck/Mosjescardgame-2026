/* Bench v2: the traders (Gandalf, 7 Dec 2026: "simulate like 10 npc buyers that have a finite amount of money etc, acting
   like real players"; "Keep a cheap fallback"). Each has a wallet with a daily allowance and a taste: they buy slabs you
   quick sell and listings that are cheap enough, open a booster now and then, and sell what they hold on the shelf.
   When none of them wants a slab, the Market still buys it, cheaply (config.npcs.fallbackShare). All numbers: config.npcs.
   Pure: wallets { day, coins: { traderId: n }, packed: { traderId: day } } and the shelf go in, decisions come out. The
   services do the moving (js/market/npcs-local.js, npcs-fire.js). A trader's slab on the shelf carries
   { owner: 'bot:npc-…', ownerName, markup }; value = the live price without the supply bonus (the computer never pays it). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const cfg = () => C().npcs || {};
  const on = () => !!cfg().on;
  const DAY = 86400000;
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

  const list = () => (cfg().traders || []).map(([id, name, type, allowance, friend]) =>
    Object.assign({ id, name, type, allowance, friend: friend || null }, cfg().types[type]));

  /* Wallets as of `day`: a new trader starts with a few days of allowance, every day passed adds one, up to walletDays
     (money earned by selling is never taken away). */
  function pay(state, day) {
    const s = state && state.coins ? state : { day, coins: {}, packed: {} };
    s.packed = s.packed || {};
    const passed = Math.max(0, daysBetween(s.day || day, day));
    list().forEach((t) => {
      const have = s.coins[t.id];
      if (have == null) s.coins[t.id] = t.allowance * (t.startDays || cfg().startDays);
      else if (passed) s.coins[t.id] = Math.min(Math.max(have, t.allowance * cfg().walletDays), have + passed * t.allowance);
    });
    if (passed || !s.day) s.day = day;
    return s;
  }

  const secret = (x) => !!global.MosjesCopies && global.MosjesCopies.secret(x.finish);
  const wants = (t, cardId, value) => (t.type === 'collector' ? P().friendOf(cardId) === t.friend : t.type === 'rich' ? value >= cfg().topValue : true);
  /* Slabs a trader got recently; older ones stay for sale but don't stop it buying. */
  const busy = (stock, id, now) => (stock || []).filter((x) => x.owner === id && (x.inAt || 0) > now - cfg().keepDays * DAY).length >= cfg().holds;

  /* What you get for a quick sell: the best trader's offer, or the Market's cheap fallback (trader: null). */
  function quote(state, stock, cardId, value, now) {
    if (!on()) return { price: Math.floor(value * C().quickSellShare), trader: null };
    const fallback = Math.floor(value * cfg().fallbackShare);
    const best = list().filter((t) => wants(t, cardId, value) && !busy(stock, t.id, now))
      .map((t) => ({ trader: t, price: Math.floor(value * t.buy), coins: state.coins[t.id] || 0 }))
      .filter((o) => o.price > fallback && o.coins >= o.price)
      .sort((a, b) => b.price - a.price || b.coins - a.coins)[0];
    return best ? { price: best.price, trader: best.trader } : { price: fallback, trader: null };
  }
  /* What a slab on the shelf costs: its trader's markup, or the Market's own. live = the live price. */
  const shopPrice = (x, live) => (on() ? Math.round(live * (x.owner ? x.markup : cfg().shopMarkup)) : live);
  const mark = (slab, t) => (t ? Object.assign(slab, { owner: t.id, ownerName: t.name, markup: t.ask }) : slab);
  /* A slab going on the shelf: marked with its seller, and maybe a rival with a clock (js/market/rivals.js). */
  function listed(slab, t, state, value, rng) {
    const x = mark(slab, t), R = global.MosjesRivals;
    return R ? Object.assign(x, R.eye(x, { wallets: state, value, price: shopPrice(x, value), from: x.inAt || x.at || 0, rng })) : x;
  }
  /* The rival strikes: its money goes to the trader who listed the slab (the Market's own: gone). Returns what it paid. */
  function take(state, x, price) {
    const paid = Math.max(0, Math.min(price, (state.coins || {})[x.rival] || 0));
    state.coins[x.rival] = (state.coins[x.rival] || 0) - paid;
    if (x.owner) state.coins[x.owner] = (state.coins[x.owner] || 0) + paid;
    return paid;
  }

  /* Which listings traders buy in these hours: [{ listing, trader }]. Each trader takes the one that is cheapest
     compared with its value, if it likes it, can pay it and the price is within its limit. */
  function shop(state, stock, listings, valueOf, rng, hours, now) {
    const taken = {}, out = [];
    if (!cfg().buyListings) return out;
    list().forEach((t) => {
      if (rng() >= cfg().looksPerDay / 24 * hours || busy(stock, t.id, now)) return;
      const best = (listings || []).filter((l) => !taken[l.id] && l.ends > now && l.price <= (state.coins[t.id] || 0) && !secret(l.slab))
        .map((l) => ({ l, v: valueOf(l.slab.cardId, l.slab.grade, l.slab.finish || 'normal') }))
        .filter((o) => wants(t, o.l.slab.cardId, o.v) && o.l.price <= o.v * t.buy && o.l.price <= global.MosjesResale.cap(o.l.slab))
        .sort((a, b) => a.l.price / a.v - b.l.price / b.v)[0];
      if (best) { taken[best.l.id] = true; out.push({ listing: best.l, trader: t }); }
    });
    return out;
  }

  /* Boosters: each trader opens one every boosterEveryDays, at its own hour of the day, pays it from its wallet and puts
     the best card on the shelf as a slab. So new things keep showing up, at the same odds as yours. Takes the money. */
  function pulls(state, stock, valueOf, rng, now) {
    const Store = global.MosjesStore, Copies = global.MosjesCopies, out = [];
    const day = global.MosjesMarketTime ? global.MosjesMarketTime.dayKey(now) : state.day;
    if (!on() || !Store || !Copies) return out;
    const pack = Store.data.packs.find((p) => !p.free), every = cfg().boosterEveryDays;
    list().forEach((t, i) => {
      const turn = (Math.round(Date.parse(day) / DAY) + i) % every === 0;
      const hour = (now - Date.parse(day)) / 3600000 + 1;   // about the hour in Amsterdam
      if (!turn || hour < (i * 5 + 7) % 24 || state.packed[t.id] === day || (state.coins[t.id] || 0) < pack.price || busy(stock, t.id, now)) return;
      state.packed[t.id] = day;
      state.coins[t.id] -= pack.price;
      /* A secret version (Vissa) stays out of the Market: a trader never keeps, shows or sells one. */
      const best = Store.roll(pack.id).filter((c) => !Copies.secret(c.finish)).map((c) => ({ cardId: c.id, finish: c.finish, v: valueOf(c.id, 8, c.finish) })).sort((a, b) => b.v - a.v)[0];
      if (!best) return;
      let g = Copies.rollGrade(rng, best.finish);
      if (g >= 10 && (C().toppers || {})[best.finish]) g = 9.5;   // numbered toppers only come from players' cards
      const inAt = Math.round(now - rng() * 2700000);   // some time in the last 45 minutes
      out.push({ trader: t, slab: { cardId: best.cardId, finish: best.finish, grade: g, holo: best.finish !== 'normal', scores: Copies.scoresFor(g, rng), at: inAt, inAt } });
    });
    return out;
  }

  global.MosjesNpcs = { on, list, pay, wants, busy, quote, shopPrice, mark, listed, take, shop, pulls };
})(typeof window !== 'undefined' ? window : globalThis);
