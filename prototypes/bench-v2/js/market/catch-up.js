/* Bench v2 Slab Market: the jobs (docs/slab-market/SERVER.md §4) as ONE pure "catch up" step, shared by the local world
   (js/market/local-world.js, one per device) and the shared online world (js/market/fire-*.js, a Firestore transaction).
   There is no server timer: whoever opens the market first plays the missed hours out, hour by hour:
   Heat recovery, the daily wobble (00:00 Europe/Amsterdam), Monday's Weekly Deals and Trending plan, Trending start/end,
   the 6-hourly price line, listings that run out (local only), and (a flag) bot sellers and buyers.
   catchUp(s, now, { rng, bot, npc }) changes the world s in place and returns what is new: { deals, sampled }. */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const H = () => global.MosjesMarketHeat;
  const P = () => global.MosjesMarketPrices;
  const T = () => global.MosjesMarketTime;
  const O = () => global.MosjesMarketOffers;
  const HOUR = 3600 * 1000;
  const MAX = 60 * 24 * HOUR;   // a world nobody opened for months: only the last 60 days are played out

  /* The world fields every version has. */
  const blank = (now) => ({ lastTick: now, heat: {}, dayKey: null, dayOpen: {}, history: {}, lastSample: 0,
    deals: [], dealsWeek: null, trending: null, trendPlan: null });

  const trendingAt = (s, cardId, t) => { const x = s.trending; return !!(x && t >= x.starts && t < x.ends && P().friendOf(cardId) === x.friend); };
  const factor = (s, cardId, t) => H().get(s.heat, cardId) * (trendingAt(s, cardId, t) ? C().trendingBonus : 1);
  /* The price on screen: Heat × the swing of that moment (the stored price line keeps Heat × Trending only). */
  const price = (s, cardId, g, finish, t) => P().live(cardId, g, finish || 'normal', H().get(s.heat, cardId) * H().swing(cardId, t), trendingAt(s, cardId, t));
  const friends = () => Array.from(new Set(P().cards().map((c) => P().friendOf(c.id)).filter(Boolean))).sort();

  function sample(s, t) {
    const keep = C().historyDays * 24 * HOUR;
    P().cards().forEach((c) => {
      const l = s.history[c.id] || (s.history[c.id] = []);
      l.push([t, +factor(s, c.id, t).toFixed(4)]);
      while (l.length && l[0][0] < t - keep) l.shift();
    });
    s.lastSample = t;
  }
  function startTrending(s, friend, t, rng) {
    const list = friends();
    s.trending = { friend: friend && list.includes(friend) ? friend : list[Math.floor(rng() * list.length)], starts: t, ends: t + C().trending.hours * HOUR };
    return s.trending;
  }
  /* The deals' key: the cycle (a day, or a Monday week: config.cycle) plus the deal mix, so a new cycle or a new mix rerolls them.
     It lives in world.trendPlan.week (a field the Firestore rules allow). world.dealsWeek keeps the Monday week key, so a
     friend's tab still on the old weekly code sees nothing to do and doesn't reroll the shared deals back. */
  const cyc = () => C().cycle || 'week';
  const dealKey = (t) => T().cycleKey(t, cyc()) + '#' + (C().deals.mix || 0);
  const keyOf = (s) => (s.trendPlan && s.trendPlan.week) || null;
  /* A day's deals come from a seed made of their key (Gandalf, 6 Dec: "when someone buys a Daily Deal it gets replaced right
     away"): a tab still on an older version of this file uses another key and rolled the shared deals again and again. Now
     every catch-up that (re)makes a day's deals makes the SAME deals with the same ids, and a deal that already exists is
     kept as it is, sold or not (here for the local world, fire-jobs.js for the shared one). An old tab can still roll other
     deals for a moment; the next catch-up on this code brings today's three back, the sold ones still sold. */
  function seeded(key) {
    let h = 1779033703 ^ key.length;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  function rollDay(key, priceOf, t) {
    const r = seeded('deals:' + key), out = [];
    for (let i = 0; i < C().deals.count; i++) {
      const last = i === C().deals.count - 1 && C().deals.confetti;   // the day's one Confetti deal
      out.push(O().rollDeal(r, priceOf, t, last || undefined));
    }
    const top = C().deals.topTen, dice = top && seeded('top10:' + key);   // the rare top 10 (21 Dec) has its own dice
    if (dice && dice() < top.chance) out[out.length - 1] = O().rollDeal(dice, priceOf, t, top.table, true);
    return out;
  }
  /* The ids of the deals for the cycle of time t (fire-jobs.js reads those first). */
  const dealIds = (t) => rollDay(dealKey(t), () => 1, t).map((d) => d.id);
  function newWeek(s, t, rng) {
    const T0 = T().cycleStart(t, cyc()), ends = T().nextCycle(t, cyc()), hours = Math.round((ends - T0) / HOUR);
    const key = dealKey(t), had = {};
    (s.deals || []).forEach((d) => { had[d.id] = d; });
    s.dealsWeek = T().weekKey(t);
    s.deals = rollDay(key, (id, g, f) => price(s, id, g, f, t), t).map((d) => {
      d.ends = ends; d.week = key;
      return had[d.id] || d;   // already made (same day, same id): keep it as it was, a sold one stays sold
    });
    const [lo, hi] = C().trending.perCycle || C().trending.perWeek, n = lo + Math.floor(rng() * (hi - lo + 1)), times = [];
    for (let i = 0; i < n; i++) times.push(T0 + Math.floor(rng() * hours) * HOUR);
    s.trendPlan = { week: key, times: times.filter((x) => x >= t - HOUR).sort((a, b) => a - b) };
  }

  /* Catch the world up to now. Each step = one hour (or less, at the end). */
  function catchUp(s, now, opts) {
    const rng = (opts && opts.rng) || Math.random, out = { deals: null, sampled: false };
    if (!s.dayKey) { s.dayKey = T().dayKey(now); P().cards().forEach((c) => { s.dayOpen[c.id] = factor(s, c.id, now); }); }
    if (keyOf(s) !== dealKey(now)) { newWeek(s, Math.max(s.lastTick, T().cycleStart(now, cyc())), rng); out.deals = s.deals; }
    let t = s.lastTick;
    if (now - t > MAX) { s.heat = H().recover(s.heat, (now - t - MAX) / HOUR); t = now - MAX; }
    while (t < now) {
      const step = Math.min(HOUR, now - t);
      t += step;
      s.heat = H().recover(s.heat, step / HOUR);
      if (T().dayKey(t) !== s.dayKey) {
        s.dayKey = T().dayKey(t);
        s.heat = H().wobble(s.heat, rng);
        if (s.trending && t >= s.trending.ends) s.trending = null;
        P().cards().forEach((c) => { s.dayOpen[c.id] = factor(s, c.id, t); });
      }
      if (keyOf(s) !== dealKey(t)) { newWeek(s, t, rng); out.deals = s.deals; }
      if (s.trending && t >= s.trending.ends) s.trending = null;
      const plan = s.trendPlan;
      while (plan && plan.times.length && plan.times[0] <= t) { const at = plan.times.shift(); if (!s.trending) startTrending(s, null, at, rng); }
      if (t - s.lastSample >= C().historyEveryHours * HOUR) { sample(s, t); out.sampled = true; }
      if (opts && opts.bot) opts.bot(s, t, step / HOUR);
      if (opts && opts.npc) opts.npc(s, t, step / HOUR, t >= now);   // the traders (js/market/npcs.js)
    }
    s.lastTick = Math.max(s.lastTick, now);
    if (!s.lastSample) { sample(s, now); out.sampled = true; }
    return out;
  }
  /* Is a catch-up due? (Online: only then is the shared world written; reads in between only show the recovered Heat.) */
  function due(s, now) {
    if (!s || !s.dayKey) return true;
    const plan = s.trendPlan;
    return now - s.lastTick >= HOUR || T().dayKey(now) !== s.dayKey || dealKey(now) !== keyOf(s) ||
      now - s.lastSample >= C().historyEveryHours * HOUR || !!(s.trending && now >= s.trending.ends) || !!(plan && plan.times.length && plan.times[0] <= now);
  }
  /* Heat as it is right now, between two catch-ups (recovery for the part of an hour since lastTick). */
  const heatNow = (s, now) => H().recover(s.heat || {}, Math.max(0, now - s.lastTick) / HOUR);

  global.MosjesMarketJobs = { HOUR, blank, trendingAt, factor, price, friends, sample, startTrending, newWeek, dealIds, catchUp, due, heatNow };
})(window);
