/* Bench v2 player level (coin sinks phase 1, 8 Dec 2026): your XP, listening to the ledger. Screens: level-ui.js, level-up.js.
   Save: p.xp = { total, road: { duelist, trader, collector }, rewarded, seen, firsts: { 'cardId|finish': 1 },
   day, streak, deals, ruil, given }. rewarded = the highest level reached when rewards were last paid; seen = the highest level
   the game showed you. Level-ups pay the reward track (js/app/level-reward.js): a free booster at every level, and the coins,
   Duure packs and playmats of levels 5 to 50 (coins use the ledger reason 'level'). All calls that change p belong in a changeMe. */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.level;
  const R = () => G.MosjesLevelRules;
  const L = G.MosjesLedger;
  const marketNow = () => (G.MarketService && G.MarketService.now ? G.MarketService.now() : L.now());
  /* A Traded Slab (phase 4, s.ruil) is its own version of a card, like a finish. */
  const keyOf = (id, x) => id + '|' + (x.ruil ? 'ruil' : x.finish || (x.holo ? 'holo' : 'normal'));

  /* Every card+finish you have now. A bought slab that can still be undone does not count yet, and a slab you got in a
     swap never does (js/market/swap.js: trading gives no XP). */
  function owned(p) {
    const now = marketNow(), keys = new Set();
    Object.keys(p.copies || {}).forEach((id) => (p.copies[id] || []).forEach((c) => keys.add(keyOf(id, c))));
    (p.slabs || []).forEach((s) => { if (!s.swapped && !(s.undo && s.undo.until > now)) keys.add(keyOf(s.cardId, s)); });
    return Array.from(keys);
  }
  const fresh = (p) => owned(p).filter((k) => !p.xp.firsts[k]);

  let seen = null;   // what collect() is gathering for the game-over screen
  function gain(p, road, n, why) {
    if (!n) return;
    if (seen) seen.push({ xp: n, why: why || '' });
    p.xp.total = Math.max(0, p.xp.total + n);
    if (road) p.xp.road[road] = Math.max(0, p.xp.road[road] + n);
  }
  /* Pays every reward of the track you have reached, once (js/app/level-reward.js). */
  const reward = (p) => G.MosjesLevelReward.pay(p);
  /* First copies: XP once per card and finish. silent: just remember them (starter deck, what you had before). */
  function firsts(p, silent) {
    fresh(p).forEach((k) => { p.xp.firsts[k] = 1; if (!silent) gain(p, 'collector', C().xp.firstCopy); });
  }

  /* The first time: XP for what the save already knows you did, at half value (PLAN.md §5.6). */
  function start(p) {
    if (p.xp) return false;
    const X = C().before, st = p.stats || {}, a = st.auto || {}, n = (v) => v || 0;
    const draws = Math.max(0, n(st.games) - n(st.wins) - n(st.losses));
    const duelist = n(st.wins) * X.botWin + n(st.losses) * X.botLoss + draws * X.botDraw +
      n(a.wins) * X.autoWin + n(a.losses) * X.autoLoss + n(a.draws) * X.autoDraw;
    const graded = (p.slabs || []).filter((s) => !s.paid && !s.ruil && !s.swapped);   // bought or swapped = not graded by you
    const packs = G.MosjesPacksOpened ? G.MosjesPacksOpened.of(p) : n(st.packsOpened);
    const collector = packs * X.booster + graded.length * X.grade + graded.filter((s) => s.grade >= 10).length * X.gradeTen;
    const road = { duelist: Math.floor(duelist * C().oldPlayers), trader: 0, collector: Math.floor(collector * C().oldPlayers) };
    p.xp = { total: road.duelist + road.collector, road, rewarded: 1, seen: 1, firsts: {} };
    firsts(p, true);
    reward(p);
    return true;
  }

  L.on((p, ev) => {
    if (ev.kind === 'starter') { start(p); firsts(p, true); return; }
    if (!G.MosjesLevelXp.handles(ev.kind)) return;   // e.g. a friend’s sale: no XP, and no XP written
    start(p);
    G.MosjesLevelXp.of(p.xp, ev).forEach(([road, n, why]) => gain(p, road, n, why));
    firsts(p);
    reward(p);
  });

  /* Your level, a number (1 with no XP yet). */
  const of = (p) => R().progress((p.xp || {}).total).level;
  /* The title you chose in Looks (Gandalf, 26 Dec: any title whose level you reached), or null = it follows your level.
     In p.stats.title, a free map in the database rules, like the banner. */
  const chosen = (p) => R().reached((p.stats || {}).title, of(p));
  function chooseTitle(p, name) {
    if (name && !R().reached(name, of(p))) return false;
    p.stats = Object.assign({}, p.stats);
    if (name) p.stats.title = name; else delete p.stats.title;
    return true;
  }
  /* The split friends get. The database rules allow no new field, and trader has been 0 since 18 Dec: it carries the number
     of your chosen title. Duelist and collector still add up to 100 (or 0), which no profile from before that day does. */
  const shared = (p) => { const t = chosen(p); return Object.assign(R().split((p.xp || {}).road), { trader: t ? t.no : 0 }); };
  /* Everything the screens show: { level, into, need, total, split, title, badge }. */
  const info = (p) => {
    const x = p.xp || { total: 0, road: {} }, at = R().progress(x.total);
    return Object.assign(at, { total: x.total, split: R().split(x.road), title: (chosen(p) || {}).name || R().title(x.road, at.level), badge: R().badge(at.level),
      next: G.MosjesLevelReward.next(p) });
  };

  G.MosjesLevel = {
    of,
    /* Runs fn and returns the XP it gave: [{ xp, why }]. */
    collect(fn) { seen = []; try { fn(); return seen; } finally { seen = null; } },
    info, chosen, chooseTitle, shared,
    unlocked: (p, what) => of(p) >= (C().unlocks[what] || 1),
    /* Is there something to write down for this player? (router.js) */
    pending: (p) => !p.xp || fresh(p).length > 0 || G.MosjesLevelReward.due(p).mats.some((m) => m.ready),
    settle(p) { if (!start(p)) firsts(p); reward(p); },
    /* A level-up the player has not been shown yet: { from, to, packs, title }, or null (js/app/level-up.js).
       title = the new title of your level, or null when it stayed the same. */
    news(p) {
      const to = of(p), from = p.xp ? p.xp.seen : to, E = C().packEvery;
      if (to <= from) return null;
      const title = R().title(p.xp.road, to);
      return { from, to, packs: Math.floor(to / E) - Math.floor(from / E), title: title === R().title(p.xp.road, from) ? null : title };
    },
    markSeen(p) { if (p.xp) p.xp.seen = of(p); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
