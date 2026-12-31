/* Bench v2: the traders (Gandalf, 7 Dec 2026: "simulate like 10 npc buyers … acting like real players"). Later that day:
   all traders pay the same (the one Sell price) and never run out of coins; they keep the shelf alive: they open a booster
   now and then, put things up for sale and eye slabs (js/market/rivals.js). All numbers: config.npcs.
   Pure: the state { packed: { traderId: day } } and the shelf go in, decisions come out. The services do the moving
   (js/market/npcs-local.js, npcs-fire.js). A trader's slab on the shelf carries { owner: 'bot:npc-…', ownerName, markup }. */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const cfg = () => C().npcs || {};
  const on = () => !!cfg().on;
  const DAY = 86400000;

  const list = () => (cfg().traders || []).map(([id, name, type, friend]) => ({ id, name, type, friend: friend || null }));
  /* What the world keeps about them (old fields, like wallets, are left alone). */
  const state = (s) => { const out = s || {}; out.packed = out.packed || {}; return out; };

  const wants = (t, cardId, value) => (t.type === 'collector' ? P().friendOf(cardId) === t.friend : t.type === 'rich' ? value >= cfg().topValue : true);
  /* Slabs a trader got recently; older ones stay for sale but don't count. */
  const busy = (stock, id, now) => (stock || []).filter((x) => x.owner === id && (x.inAt || 0) > now - cfg().keepDays * DAY).length >= cfg().holds;
  /* Who puts the slab you sold on the shelf (null: the Market). */
  const pick = (rng) => { const all = on() ? list() : []; return all.length ? all[Math.floor(rng() * all.length)] : null; };

  const mark = (slab, t) => (t ? Object.assign(slab, { owner: t.id, ownerName: t.name, markup: C().shopMarkup }) : slab);
  /* A slab going on the shelf: marked with its seller, and maybe a rival with a clock. value = its price on screen. */
  function listed(slab, t, value, rng) {
    const x = mark(slab, t), R = global.MosjesRivals;
    return R ? Object.assign(x, R.eye(x, { value, price: P().buyFor(value), from: x.inAt || x.at || 0, rng })) : x;
  }

  /* Boosters: each trader opens one every boosterEveryDays, at its own hour of the day, and puts the best card on the
     shelf as a slab. So new things keep showing up, at the same odds as yours (but never a Dubbel zien: only a player's pack
     gives one, Gandalf 7 Dec). Marks the day in state.packed. */
  function pulls(st, stock, valueOf, rng, now) {
    const Store = global.MosjesStore, Copies = global.MosjesCopies, out = [];
    const day = global.MosjesMarketTime.dayKey(now);
    if (!on() || !Store || !Copies) return out;
    const pack = Store.data.packs.find((p) => !p.free), every = cfg().boosterEveryDays;
    list().forEach((t, i) => {
      const turn = (Math.round(Date.parse(day) / DAY) + i) % every === 0;
      const hour = (now - Date.parse(day)) / 3600000 + 1;   // about the hour in Amsterdam
      if (!turn || hour < (i * 5 + 7) % 24 || st.packed[t.id] === day || busy(stock, t.id, now)) return;
      st.packed[t.id] = day;
      /* Never The Protector or 1337: those come only from your own boosters and boxes (Gandalf, 31 Dec 2026). */
      const best = Store.roll(pack.id, { noDubbel: true }).filter((c) => !(global.MosjesMarketPrices.card(c.id) || {}).foilOnly).map((c) => ({ cardId: c.id, finish: c.finish, v: valueOf(c.id, 8, c.finish) })).sort((a, b) => b.v - a.v)[0];
      if (!best) return;
      /* A 10 about tenChance of the time (20 Dec: players hardly ever saw one): a roll that missed gets just enough of a second
         chance, as a shiny Mosje from a Duure does (js/app/copies.js); foil minimum grades still hold. */
      const scores = Copies.rollScores(rng, best.finish, 1, (cfg().tenChance || 0) * 100), g = Copies.gradeOf(scores);
      const inAt = Math.round(now - rng() * 2700000);   // some time in the last 45 minutes
      out.push({ trader: t, slab: { cardId: best.cardId, finish: best.finish, grade: g, holo: best.finish !== 'normal', scores, at: inAt, inAt } });
    });
    return out;
  }

  global.MosjesNpcs = { on, list, state, wants, busy, pick, mark, listed, pulls };
})(typeof window !== 'undefined' ? window : globalThis);
