/* Bench v2 Slab Market: Heat (prompt section 3). Pure: a heat map { cardId: number } in, a new one out.
   - A sale moves this card, other cards of the same friend, the same type and the counter type, by config.heat factors.
     Each card gets one effect only, the closest relation: this card > same friend > same type > counter type.
   - Player-to-player sales and Trade offers: half the effect (×0.94 becomes ×0.97).
   - Recovery: every hour Heat += (1 − Heat) × 0.05. Daily wobble: × random(0.96–1.04). Always clamped to 0.4–3.0. */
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
  /* Each card in the winning deck of a battle: × 1.01 (once per card id). */
  function meta(heat, cardIds) {
    const out = Object.assign({}, heat);
    Array.from(new Set(cardIds)).forEach((id) => { out[id] = clamp(get(heat, id) * C().metaBonus); });
    return out;
  }

  global.MosjesMarketHeat = { clamp, get, relation, applySale, recover, wobble, meta };
})(window);
