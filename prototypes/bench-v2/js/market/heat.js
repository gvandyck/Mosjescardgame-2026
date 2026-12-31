/* Bench v2 Slab Market: Heat (prompt section 3). Pure: a heat map { cardId: number } in, a new one out.
   - A sale moves this card, other cards of the same friend, the same type and the counter type, by config.heat factors.
     Each card gets one effect only, the closest relation: this card > same friend > same type > counter type.
   - A rival trader's buy: half the effect. Sales between friends and Trade offers don't move prices (7 Dec).
   - swing(cardId, time): a slow wave on top of Heat, from the time alone, so everyone sees the same and nothing is stored.
   - Recovery: every hour Heat += (1 − Heat) × 0.01. Daily wobble: × random(0.96–1.04). Always clamped to 0.4–3.0. */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig.heat;
  const P = () => global.MosjesMarketPrices;
  const clamp = (h) => Math.max(C().min, Math.min(C().max, h));
  const get = (heat, id) => (heat[id] == null ? C().start : heat[id]);

  /* 0 this card, 1 same friend, 2 same type, 3 counter type, -1 none. */
  function relation(soldId, otherId) {
    if (soldId === otherId) return 0;
    const f = P().friendOf(soldId);
    if (f && f === P().friendOf(otherId)) return 1;
    const t = P().typeOf(soldId), o = P().typeOf(otherId);
    if (t && o === t) return 2;
    if (t && o && o === P().counterOf(t)) return 3;
    return -1;
  }
  /* kind: 'sell' (sold to the Market) | 'buy' (bought from the Market or a Weekly Deal).
     half: a player-to-player sale or Trade offer. Returns a new heat map. */
  function applySale(heat, cardId, kind, half) {
    const f = kind === 'sell' ? C().soldToMarket : C().boughtFromMarket, out = Object.assign({}, heat);
    P().cards().forEach((c) => {
      const r = relation(cardId, c.id);
      if (r < 0) return;
      let m = f[r];
      if (half) m = 1 + (m - 1) * global.MosjesMarketConfig.heat.playerSaleFactor;
      out[c.id] = clamp(get(heat, c.id) * m);
    });
    return out;
  }
  /* Hours of recovery at once (the same as hour by hour). */
  function recover(heat, hours) {
    const keep = Math.pow(1 - C().recoveryPerHour, hours), out = {};
    Object.keys(heat).forEach((id) => { out[id] = clamp(1 + (heat[id] - 1) * keep); });
    return out;
  }
  function wobble(heat, rng) {
    const [lo, hi] = C().wobble, out = {};
    P().cards().forEach((c) => { out[c.id] = clamp(get(heat, c.id) * (lo + rng() * (hi - lo))); });
    return out;
  }
  /* Each card in the winning deck of a battle: × 1.01 (once per card id), never past metaMax. */
  function meta(heat, cardIds) {
    const out = Object.assign({}, heat);
    Array.from(new Set(cardIds)).forEach((id) => { const h = get(heat, id); out[id] = clamp(Math.max(h, Math.min(h * C().metaBonus, C().metaMax))); });
    return out;
  }
  const all = () => global.MosjesMarketConfig;
  /* A fixed "random" number from -1 to 1 for a card and a step. */
  function noise(cardId, k) {
    const s = cardId + ':' + k;
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967295 * 2 - 1;
  }
  /* The card's mood at time t: smooth, between e^-amount and e^+amount. Each card turns at its own moment. */
  function swing(cardId, t) {
    const S = all().swing;
    if (!S || !S.amount) return 1;
    const x = t / (S.knotHours * 3600000) + (noise(cardId, 'turn') + 1) / 2;
    const k = Math.floor(x), f = (1 - Math.cos((x - k) * Math.PI)) / 2;
    return Math.exp(S.amount * (noise(cardId, k) * (1 - f) + noise(cardId, k + 1) * f));
  }
  /* The 7-day line, a point every few hours up to now. samples = the stored [[t, Heat × Trending]], base = the price at
     factor 1, price = the price right now. */
  function line(samples, cardId, base, now, price) {
    const step = all().historyEveryHours * 3600000, list = samples || [], out = [];
    let i = 0, f = list.length ? list[0][1] : 1;
    for (let t = now - all().historyDays * 86400000; t < now - step / 2; t += step) {
      while (i < list.length && list[i][0] <= t) f = list[i++][1];
      out.push([t, Math.round(base * f * swing(cardId, t))]);
    }
    out.push([now, price]);
    return out;
  }
  /* 'high' | 'low' | '': where the price stands now, against its own last 7 days. */
  function mark(points) {
    if (!points || points.length < 2) return '';
    const avg = points.reduce((a, p) => a + p[1], 0) / points.length, now = points[points.length - 1][1];
    return now >= avg * all().mark.high ? 'high' : now <= avg * all().mark.low ? 'low' : '';
  }

  global.MosjesMarketHeat = { clamp, get, relation, applySale, recover, wobble, meta, noise, swing, line, mark };
})(window);
