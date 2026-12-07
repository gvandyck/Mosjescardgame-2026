/* Bench v2 Slab Market, Phase A: bot sellers and buyers, so the board feels alive when you playtest alone.
   Off by default (config.bots.on); the dev panel turns it on. About config.bots.actionsPerDay actions a day:
   a bot sells a fresh slab to the Market (stock + Heat down), buys one from the Market (Heat up),
   or buys a player listing that is priced near the live price (the seller gets the coins). */
(function (global) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const NAMES = ['Bot Bas', 'Bot Fleur', 'Bot Sem', 'Bot Noor'];

  W.bot = function (s, t, hours) {
    const B = C().bots;
    if (W.rng() >= B.actionsPerDay / 24 * hours) return;
    const who = NAMES[Math.floor(W.rng() * NAMES.length)];
    if (W.rng() < B.sellShare) {
      const cards = P().cards().filter((x) => !x.foilOnly), c = cards[Math.floor(W.rng() * cards.length)];
      const r = W.rng(), finish = r < 0.02 ? 'confetti' : r < 0.2 ? 'holo' : 'normal';
      let g = global.MosjesCopies.rollGrade(W.rng, finish);
      if (g >= 10 && (C().toppers || {})[finish]) g = 9.5;   // numbered toppers only come from players' cards
      s.cert += 1;
      s.stock.push({ id: 'b' + t.toString(36) + Math.floor(W.rng() * 1e6).toString(36), cardId: c.id, grade: g, finish, holo: finish !== 'normal',
        scores: global.MosjesCopies.scoresFor(g, W.rng), cert: s.cert, at: t, inAt: t });
      W.sale({ t, kind: 'quick', cardId: c.id, grade: g, finish, price: P().sellFor(W.price(c.id, g, finish), g, finish), seller: 'bot:' + who, sellerName: who, buyer: 'market' });
      W.heatSale(c.id, 'sell');
      return;
    }
    const fair = s.listings.filter((l) => l.price <= W.price(l.slab.cardId, l.slab.grade, l.slab.finish || 'normal') * (0.95 + W.rng() * 0.15));
    if (fair.length && W.rng() < 0.5) { global.LocalMarketService._settleListing(fair[0], 'bot:' + who, who, null); return; }
    if (!s.stock.length) return;
    const i = Math.floor(W.rng() * s.stock.length), x = s.stock.splice(i, 1)[0];
    W.sale({ t, kind: 'market', cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal', price: P().buyFor(W.price(x.cardId, x.grade, x.finish || 'normal')), buyer: 'bot:' + who, buyerName: who, seller: 'market' });
    W.heatSale(x.cardId, 'buy');
  };
})(window);
