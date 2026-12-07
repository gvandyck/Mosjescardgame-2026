/* Bench v2 Slab Market: Weekly Deals and Trade offers (prompt sections 6 and 7). Pure: rng and a price function in, an offer out.
   priceOf(cardId, grade, finish) = the live price now (js/market/local-service.js passes its own, with Heat and Trending). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const pickWeighted = (rows, w, rng) => {
    const total = rows.reduce((a, r) => a + w(r), 0);
    let x = rng() * total;
    for (const r of rows) { if ((x -= w(r)) < 0) return r; }
    return rows[rows.length - 1];
  };
  const uid = (rng, pre) => pre + Math.floor(rng() * 36 ** 8).toString(36).padStart(8, '0');
  const scores = (g, rng) => global.MosjesCopies.scoresFor(g, rng);

  /* One Weekly Deal: card by drop level (Common 60 / Rare 30 / Chase 10), grade + finish from config.deals.gradeFinish,
     price = live price × random(1–1.3), fixed when the deal is made. */
  function rollDeal(rng, priceOf, now, table) {
    const D = C().deals;
    const level = pickWeighted(D.level, (r) => r[1], rng)[0];
    const pool = P().cards().filter((c) => P().levelOf(c.id) === level);
    const cardId = pool[Math.floor(rng() * pool.length)].id;
    const [finish, rolled] = pickWeighted(table || D.gradeFinish, (r) => r[2], rng);
    const grade = capped(finish, rolled);
    const f = D.priceFactor[0] + rng() * (D.priceFactor[1] - D.priceFactor[0]);
    return { id: uid(rng, 'd'), cardId, grade, finish, scores: scores(grade, rng), price: Math.max(1, Math.round(priceOf(cardId, grade, finish) * f)),
      factor: f, at: now, ends: now + D.days * C().DAY, soldTo: null, isNew: true };
  }

  /* The Market never makes a numbered topper itself (7 Dec: "the computer never sells the top cards"; config.toppers). */
  const capped = (finish, g) => (g >= 10 && (C().toppers || {})[finish] ? 9.5 : g);

  /* One Trade offer for a slab you own: the Market gives a different card with a grade near yours (same finish;
     never a numbered topper) priced at most 85%–100% of what yours counts for, plus a small part of the difference in coins
     (config.trades.coinShare: full coins were a way around the low prices the traders pay).
     payOf = what the Market counts your slab as (without the supply bonus); priceOf = what its own card costs. */
  function makeTrade(slab, rng, priceOf, now, payOf) {
    const T = C().trades, value = (payOf || priceOf)(slab.cardId, slab.grade, slab.finish || 'normal');
    const give = global.MosjesResale.counted(slab, value);   // a bought slab counts for no more than you paid (resale.js)
    if (capped(slab.finish, slab.grade) !== slab.grade) return null;   // a numbered topper: the Market makes no offer for it
    const target = give * (T.valueRange[0] + rng() * (T.valueRange[1] - T.valueRange[0]));
    const fin = slab.finish || 'normal';
    const others = P().cards().filter((c) => c.id !== slab.cardId);
    /* The cards closest under the target, at any grade near yours; only if there is none, one grade lower at a time. */
    const at = (g) => others.map((c) => ({ id: c.id, g, v: priceOf(c.id, g, fin) }));
    let grades = Array.from(new Set(T.gradeSteps.map((d) => capped(fin, Math.max(1, Math.min(10, slab.grade + d))))));
    for (let low = Math.min(...grades); grades.length; low -= 0.5, grades = low >= 1 ? [low] : []) {
      const fits = [].concat(...grades.map(at)).filter((x) => x.v <= target).sort((a, b) => b.v - a.v).slice(0, T.nearestCards);
      if (!fits.length) continue;
      const pick = fits[Math.floor(rng() * fits.length)], g = pick.g;
      return { id: uid(rng, 't'), ask: slab.id, askCard: slab.cardId, askGrade: slab.grade, askFinish: fin, giveValue: give,
        get: { cardId: pick.id, grade: g, finish: fin, scores: scores(g, rng) }, getValue: pick.v,
        coins: Math.max(0, Math.floor((target - pick.v) * T.coinShare)), at: now, ends: now + T.days * C().DAY, isNew: true };
    }
    return null;
  }

  global.MosjesMarketOffers = { pickWeighted, rollDeal, makeTrade };
})(window);
