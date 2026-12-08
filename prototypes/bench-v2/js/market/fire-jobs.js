/* Bench v2 shared Slab Market, part 2: the jobs without a server ("catch up on read", SERVER.md §4).
   The first friend who opens the market after a full hour (or a new day, a Monday, a 6-hour price point, a Trending
   start/end) runs ONE transaction on market/world: js/market/catch-up.js plays the missed hours out. The transaction is the
   lock: world.lastTick is the timestamp, and a second friend at the same moment retries, sees the fresh lastTick and does nothing.
   Between catch-ups nobody writes: the screens show the Heat recovered up to now (MosjesMarketJobs.heatNow). */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const J = () => global.MosjesMarketJobs;
  const C = () => global.MosjesMarketConfig;
  const H = () => global.MosjesMarketHeat;
  const P = () => global.MosjesMarketPrices;
  /* What market/world holds (the rest is its own doc: history; or own collections: deals, stock, listings…). */
  const KEYS = ['v', 'offset', 'lastTick', 'heat', 'dayKey', 'dayOpen', 'lastSample', 'dealsWeek', 'dealIds', 'trending', 'trendPlan', 'bots', 'cert', 'npcs'];
  F.worldDoc = (s) => { const d = {}; KEYS.forEach((k) => { if (s[k] !== undefined) d[k] = s[k]; }); return JSON.parse(JSON.stringify(d)); };
  F.blankWorld = (now) => Object.assign(J().blank(now), { v: 1, offset: 0, bots: false, cert: 90000, dealIds: [] });
  /* Firestore has no arrays inside arrays: the price line [[t, f], …] is stored flat [t, f, t, f, …]. */
  F.packHistory = (h) => { const o = {}; Object.keys(h || {}).forEach((k) => { o[k] = [].concat.apply([], h[k]); }); return o; };
  F.unpackHistory = (h) => { const o = {}; Object.keys(h || {}).forEach((k) => { const a = h[k] || [], l = []; for (let i = 0; i + 1 < a.length; i += 2) l.push([a[i], a[i + 1]]); o[k] = l; }); return o; };
  /* The world as it is right now (Heat recovered since the last catch-up). */
  F.view = () => { const w = F.world || F.blankWorld(F.now()); return Object.assign({}, w, { heat: J().heatNow(w, F.now()) }); };

  const NAMES = ['Bot Bas', 'Bot Fleur', 'Bot Sem', 'Bot Noor'];
  /* Bots (admin switch, off by default): sell a fresh slab to the Market, or buy one slab it holds (cand, read in the transaction). */
  function bots(tx, cand) {
    const sold = F.botSold = [];   // the slabs they sell are written after the catch-up (one cert per write)
    return (s, t, hours) => {
      const B = C().bots, rnd = Math.random;
      if (rnd() >= B.actionsPerDay / 24 * hours) return;
      const who = NAMES[Math.floor(rnd() * NAMES.length)];
      if (rnd() < B.sellShare || !cand) {
        const cards = P().cards().filter((x) => !x.foilOnly), c = cards[Math.floor(rnd() * cards.length)];
        const r = rnd(), finish = r < 0.02 ? 'confetti' : r < 0.2 ? 'holo' : 'normal';
        let g = global.MosjesCopies.rollGrade(rnd, finish);
        if (g >= 10 && (C().toppers || {})[finish]) g = 9.5;   // the test bots make no top-version 10s
        const id = 'b' + t.toString(36) + Math.floor(rnd() * 1e6).toString(36);
        sold.push({ id, slab: { cardId: c.id, grade: g, finish, holo: finish !== 'normal', scores: global.MosjesCopies.scoresFor(g, rnd), at: t, inAt: t },
          sale: { t, kind: 'quick', cardId: c.id, grade: g, finish, price: P().sellFor(J().price(s, c.id, g, finish, t), g, finish),
            seller: 'bot:' + who, sellerName: who, buyer: 'market', ref: id } });
        s.heat = H().applySale(s.heat, c.id, 'sell');
        return;
      }
      const x = cand; cand = null;
      tx.delete(F.ref('stock/' + x.id));
      tx.set(F.ref('sales/S' + x.id), { t, kind: 'market', cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal', price: P().buyFor(J().price(s, x.cardId, x.grade, x.finish, t)),
        buyer: 'bot:' + who, buyerName: who, seller: 'market', ref: x.id });
      s.heat = H().applySale(s.heat, x.cardId, 'buy');
    };
  }

  /* ONE catch-up transaction. Resolves true when it wrote, false when someone else was first. */
  F.tick = function () {
    const fs = F.fs(), pick = F.stock.length ? F.stock[Math.floor(Math.random() * F.stock.length)].id : null;
    return fs.runTransaction(F.api().db, async (tx) => {
      const ws = await tx.get(F.ref('market/world')), hs = await tx.get(F.ref('market/history'));
      const cs = pick && ws.exists() && ws.data().bots ? await tx.get(F.ref('stock/' + pick)) : null;
      const s = ws.exists() ? Object.assign(F.blankWorld(0), ws.data()) : F.blankWorld(Date.now());
      const now = Date.now() + (s.offset || 0);
      if (ws.exists() && !J().due(s, now)) return false;
      /* Today's deals are the same on every catch-up (catch-up.js rollDay): read the ones that already exist (all reads come
         before the writes), so a re-roll never writes over them and a sold deal stays sold (Gandalf, 6 Dec). */
      const have = {};
      for (const id of J().dealIds(now)) { if ((await tx.get(F.ref('weeklyDeals/' + id))).exists()) have[id] = true; }
      s.history = F.unpackHistory(hs.exists() && hs.data().history);
      const out = J().catchUp(s, now, { rng: Math.random, npc: F.npcStep ? F.npcStep() : null, bot: s.bots ? bots(tx, cs && cs.exists() ? Object.assign({}, cs.data(), { id: cs.id }) : null) : null });
      if (out.deals) {
        s.dealIds = out.deals.map((d) => d.id);
        out.deals.forEach((d) => { if (have[d.id]) return; const x = Object.assign({}, d); delete x.isNew; delete x.id; tx.set(F.ref('weeklyDeals/' + d.id), x); });
      }
      tx.set(F.ref('market/world'), F.worldDoc(s));
      if (out.sampled || !hs.exists()) tx.set(F.ref('market/history'), { history: F.packHistory(s.history) });
      return true;
    });
  };
  /* What the test bots sold in the last catch-up, one transaction each. */
  F.botPuts = async function () {
    for (const x of (F.botSold || []).splice(0)) {
      await F.grading(async (tx) => {
        const mint = await F.mint(tx, x.slab);
        tx.set(F.ref('stock/' + x.id), mint(Object.assign({}, x.slab), x.id));
        tx.set(F.ref('sales/Q' + x.id), x.sale);
      });
    }
  };

  let ticking = null;
  /* Catch up only when a job is due; one at a time per browser. */
  F.ensureTicked = function () {
    if (F.world && !J().due(F.world, F.now())) return Promise.resolve(false);
    if (!ticking) ticking = F.tick().then(async (wrote) => { if (wrote && F.npcPulls) await F.npcPulls(); if (wrote) await F.botPuts(); return wrote; })
      .finally(() => { ticking = null; });
    return ticking;
  };
})(window);
