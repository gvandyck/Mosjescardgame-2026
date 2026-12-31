/* Bench v2 Slab Market: prices (prompt section 2). Pure: numbers from js/market/config.js, cards from MOSJES_DECK,
   drop level from the card's rarity (data/packs.json). No state here: Heat and Trending are passed in.
     price(g)   = P6 × (P10/P6)^((g − 6)/4) for g 6–10;  below 6: P6 × 0.7^(6 − g)
     the price  = price(grade) × finish (× 2 for a Confetti 10) × Heat(card) × swing × (1.5 if Trending) × supply
                  (a Top Tier card's foils: config.topTier.price for a 10 in place of price × finish)
     Sell for   = the price × 1 (a 10), × 0.5 (a Wavey / Dubbel zien below 10), × 0.25 (9, 9.5, or Holo / Confetti),
                  × 0.08 (the rest)      (Gandalf, 7 Dec)
     Buy for    = the price × 1.2 */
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
  /* How many exist (js/market/supply.js; 1 when unknown). */
  const supplyFactor = (cardId, finish) => (global.MosjesSupply ? global.MosjesSupply.factor(cardId, finish) : 1);
  /* Top Tier (config.topTier): its own price per foil, for a 10; lower grades follow the card's own curve. 0 = not one. */
  const isTopTier = (cardId) => !!C().topTier && C().topTier.cards.indexOf(cardId) >= 0;
  const topPrice = (cardId, g, finish) => {
    const ten = isTopTier(cardId) && C().topTier.price[finish];
    return ten ? ten * gradePrice(cardId, g) / gradePrice(cardId, 10) : 0;
  };
  /* A copy's own value: no supply, Heat or Trending (a loose card sells for a part of this, js/app/sell-raw.js). */
  const value = (cardId, g, finish) => topPrice(cardId, g, finish) || gradePrice(cardId, g) * finishFactor(finish, g);
  /* The price on screen in whole coins. heat: this card's Heat × swing (1 = normal); trending: true when its friend is trending. */
  /* What this copy is worth before Heat and Trending (the price charts draw their line from it). */
  function worth(cardId, g, finish) {
    if ((card(cardId) || {}).foilOnly && (!finish || finish === 'normal')) finish = card(cardId).foil || 'holo';   // there is no plain copy
    return value(cardId, g, finish) * supplyFactor(cardId, finish);   // Top Tier too (Gandalf, 26 Dec: "i want it to be dynamic too")
  }
  const live = (cardId, g, finish, heat, trending) => Math.round(worth(cardId, g, finish) * (heat == null ? 1 : heat) * (trending ? C().trendingBonus : 1));
  /* ONE Sell price and ONE Buy price, from the price on screen. */
  const sellPart = (g, finish) => {
    const S = C().sellPart;
    if (g >= 10) return S.ten;
    if (g >= 9 && S.half.indexOf(finish) >= 0) return S.top;
    return g >= 9 || (finish && finish !== 'normal') ? S.good : S.rest;
  };
  const sellFor = (price, g, finish) => Math.max(1, Math.floor(price * sellPart(g, finish)));
  const buyFor = (price) => Math.max(1, Math.round(price * C().shopMarkup));
  /* A Daily Deal keeps its morning price, unless the card jumped so far that buying it and selling it straight back
     would earn: then it asks just what you could sell it for after the buy. deal: { price, grade, finish }. */
  const dealFor = (deal, price) => Math.max(deal.price, sellFor(Math.ceil(price * C().heat.boughtFromMarket[0]) + 1, deal.grade, deal.finish));
  /* The friend a card belongs to (for "same friend" Heat and Trending): a Mosje's name; FPS Coert and Flightsim Coert are Coert. */
  function friendOf(cardId) {
    const d = card(cardId);
    if (!d || d.kind !== 'mosje') return null;
    const alias = { 'FPS Coert': 'Coert', 'Flightsim Coert': 'Coert' };
    return d.friend || alias[d.name] || d.name;   // the friend tag: Tuk is Michelle, DJ 80/20 is Gandoe (Gandalf, 9 Dec)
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

  global.MosjesMarketPrices = { card, cards, isTopTier, levelOf, base, gradePrice, finishFactor, supplyFactor, value, worth, live, sellPart, sellFor, buyFor, dealFor, gradingFee, friendOf, typeOf, counterOf, bandOf };
})(window);
