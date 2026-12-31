/* Bench v2 Slab Market: Daily Deals and Trade offers (prompt sections 6 and 7). Pure: rng and a price function in, an offer out.
   priceOf(cardId, grade, finish) = the price on screen now (the market service passes its own, with Heat, swing and Trending). */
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

  /* One Daily Deal: card by drop level (Common 60 / Rare 30 / Chase 10), grade + finish from config.deals.gradeFinish,
     price = what every shop seller asks (price + a fifth), fixed when the deal is made. top: the rare top 10 (config.deals.topTen),
     the one deal that may be a top-version 10. */
  function rollDeal(rng, priceOf, now, table, top) {
    const D = C().deals;
    const level = pickWeighted(D.level, (r) => r[1], rng)[0];
    const pool = P().cards().filter((c) => !c.foilOnly && !c.altOf && P().levelOf(c.id) === level);
    const cardId = pool[Math.floor(rng() * pool.length)].id;
    const [finish, rolled] = pickWeighted(table || D.gradeFinish, (r) => r[2], rng);
    const grade = top ? rolled : capped(finish, rolled);
    rng();   // one draw kept from the old price roll, so every version of the game rolls the same deals with the same ids
    return { id: uid(rng, 'd'), cardId, grade, finish, scores: scores(grade, rng), price: P().buyFor(priceOf(cardId, grade, finish)),
      at: now, ends: now + D.days * C().DAY, soldTo: null, isNew: true };
  }

  /* The Market never makes a top-version 10 itself (7 Dec: "the computer never sells the top cards"; config.toppers). */
  const capped = (finish, g) => (g >= 10 && (C().toppers || {})[finish] ? 9.5 : g);

  /* One Trade offer for a slab you own: another card (same finish, a grade near yours, never a top-version 10) that
     sells for at most 85%–100% of what yours sells for, plus coins so the two together come to 5–10% more than yours
     (20 Dec; o.bonus keeps that share, js/market/resale.js settle). It never gives a better-selling kind of
     slab (a 9.5 never becomes a 10). sellOf(cardId, grade, finish) = what the shop pays for that slab now.
     A 10's No. counts on both sides (26 Dec, js/market/low-no.js): nextNo(slab) = the No. a new 10 gets (0 = not known: no extra). */
  const lowNo = (v, s) => (global.MosjesLowNo ? global.MosjesLowNo.price(v, s) : Math.round(v));   // with an autograph on a No. 1 too (29 Dec)
  function makeTrade(slab, rng, sellOf, now, nextNo) {
    const T = C().trades, fin = slab.finish || 'normal', value = lowNo(sellOf(slab.cardId, slab.grade, fin), slab);
    const worth = (cardId, g) => { const s = { cardId, grade: g, finish: fin }; const v = sellOf(cardId, g, fin); return g >= 10 && nextNo ? lowNo(v, Object.assign(s, { topper: { no: nextNo(s) } })) : Math.round(v); };
    if (slab.ruil) return null;                                        // a Traded Slab (js/app/ruil.js) is not for trade
    if (capped(slab.finish, slab.grade) !== slab.grade) return null;   // a numbered topper: the Market makes no offer for it
    if ((P().card(slab.cardId) || {}).foilOnly) return null;           // nor for a foil-only card, which no offer gives either
    if (['dubbel', 'woozy', 'grinna', 'coderegen'].indexOf(fin) >= 0) return null;  // nor for a Dubbel zien, Trippy or Grinna: only packs make one
    const target = value * (T.valueRange[0] + rng() * (T.valueRange[1] - T.valueRange[0]));
    const others = P().cards().filter((c) => c.id !== slab.cardId && !c.foilOnly && !c.altOf);
    /* The cards closest under the target, at any grade near yours; only if there is none, one grade lower at a time. */
    const at = (g) => others.map((c) => ({ id: c.id, g, v: worth(c.id, g) }));
    let grades = Array.from(new Set(T.gradeSteps.map((d) => capped(fin, Math.max(1, Math.min(10, slab.grade + d))))))
      .filter((g) => P().sellPart(g, fin) <= P().sellPart(slab.grade, fin));
    for (let low = Math.min(...grades); grades.length; low -= 0.5, grades = low >= 1 ? [low] : []) {
      const fits = [].concat(...grades.map(at)).filter((x) => x.v <= target).sort((a, b) => b.v - a.v).slice(0, T.nearestCards);
      if (!fits.length) continue;
      const pick = fits[Math.floor(rng() * fits.length)], g = pick.g;
      const [blo, bhi] = T.bonus || [0, 0], bonus = blo + rng() * (bhi - blo);
      const coins = Math.max(0, Math.ceil(value * (1 + blo) - pick.v), Math.min(Math.floor(value * (1 + bhi) - pick.v), Math.round(value * (1 + bonus) - pick.v)));
      return { id: uid(rng, 't'), ask: slab.id, askCard: slab.cardId, askGrade: slab.grade, askFinish: fin, giveValue: value,
        get: { cardId: pick.id, grade: g, finish: fin, scores: scores(g, rng) }, getValue: pick.v,
        coins, bonus, at: now, ends: now + T.days * C().DAY, isNew: true };
    }
    return null;
  }

  global.MosjesMarketOffers = { pickWeighted, rollDeal, makeTrade };
})(window);
