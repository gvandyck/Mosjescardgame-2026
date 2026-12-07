/* Bench v2 Slab Market: prices (prompt section 2). Pure: numbers from js/market/config.js, cards from MOSJES_DECK,
   drop level from the card's rarity (data/packs.json). No state here: Heat and Trending are passed in.
     price(g)   = P6 × (P10/P6)^((g − 6)/4) for g 6–10;  below 6: P6 × 0.7^(6 − g)
     live price = price(grade) × finish (× 2 for a Confetti 10) × Heat(card) × (1.5 if Trending) */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const cards = () => (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
  let byId = null;
  const card = (id) => { if (!byId) { byId = {}; cards().forEach((c) => { byId[c.id] = c; }); } return byId[id] || null; };

  /* 'common' | 'rare' | 'chase' (the plan's drop levels). */
  function levelOf(cardId) {
    const o = C().priceOverride[cardId];
    if (o && o.level) return o.level;
    const r = global.MOSJES_PACKS && global.MOSJES_PACKS.rarity[cardId];
    return C().dropLevelOf[r] || 'common';
  }
  function base(cardId) {
    const o = C().priceOverride[cardId] || {}, b = C().basePrice[levelOf(cardId)];
    return { p6: o.p6 || b.p6, p10: o.p10 || b.p10 };
  }
  /* Normal finish, Heat 1, no Trending. Not rounded. */
  function gradePrice(cardId, g) {
    const b = base(cardId);
    return g >= 6 ? b.p6 * Math.pow(b.p10 / b.p6, (g - 6) / 4) : b.p6 * Math.pow(C().belowSixStep, 6 - g);
  }
  function finishFactor(finish, g) {
    return (C().finish[finish] || 1) * (finish === 'confetti' && g >= 10 ? C().grailBonus : 1);
  }
  /* How many exist (js/market/supply.js; 1 when unknown). noBonus: what the Market pays, never more than the plain price. */
  const supplyFactor = (cardId, finish, noBonus) => {
    const f = global.MosjesSupply ? global.MosjesSupply.factor(cardId, finish) : 1;
    return noBonus ? Math.min(1, f) : f;
  };
  /* The live price in whole coins. heat: this card's Heat (1 = normal); trending: true when its friend is trending.
     noBonus (what the computer pays): no "few of them" bonus, and Heat never counts above normal, so pushing a price up
     (buying a lot, or friends trading it back and forth) earns nothing at the computer (7 Dec). */
  function live(cardId, g, finish, heat, trending, noBonus) {
    const h = heat == null ? 1 : noBonus ? Math.min(1, heat) : heat;
    return Math.round(gradePrice(cardId, g) * finishFactor(finish, g) * h * (trending ? C().trendingBonus : 1) *
      supplyFactor(cardId, finish, noBonus));
  }
  /* The friend a card belongs to (for "same friend" Heat and Trending): a Mosje's name; FPS Coert and Flightsim Coert are Coert. */
  function friendOf(cardId) {
    const d = card(cardId);
    if (!d || d.kind !== 'mosje') return null;
    const alias = { 'FPS Coert': 'Coert', 'Flightsim Coert': 'Coert' };
    return alias[d.name] || d.name;
  }
  const typeOf = (cardId) => { const d = card(cardId); return (d && d.type) || null; };
  /* The type that beats this type (Physical > Digital > Creative > Physical): selling Digital pushes Physical up. */
  const counterOf = (type) => Object.keys(C().beats).find((t) => C().beats[t] === type) || null;
  /* The grade band of a grade, for the price line and the average sale: its label from config.bands. */
  const bandOf = (g) => (C().bands.find((b) => g >= b[0]) || C().bands[C().bands.length - 1])[1];

  /* Coins to send one copy to grading: rarity (data/packs.json) × finish (config.gradingFee / gradingFinish).
     An old config that still has one number for gradingFee uses that number for every rarity. */
  function gradingFee(cardId, finish) {
    const f = C().gradingFee, r = global.MOSJES_PACKS && global.MOSJES_PACKS.rarity[cardId];
    const base = typeof f === 'number' ? f : (f && (f[r] || f.common)) || 200;
    return Math.round(base * ((C().gradingFinish || {})[finish] || 1));
  }

  global.MosjesMarketPrices = { card, cards, levelOf, base, gradePrice, finishFactor, supplyFactor, live, gradingFee, friendOf, typeOf, counterOf, bandOf };
})(window);
