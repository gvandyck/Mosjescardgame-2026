/* Bench v2: loose cards in the local market (?local). The records live in the market world: st.loose[key]. js/market/loose.js. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld, L = global.MosjesLoose, Local = global.LocalMarketService;
  const ok = (v) => Promise.resolve(v);
  const fail = (error) => ok({ error });
  const shop = () => { const st = W.load(); return st.loose || (st.loose = {}); };
  const liveAt = (cardId, g, finish) => W.price(cardId, g, finish);
  L.reads(Local, () => Object.values(shop()), liveAt);

  Local.sellRaw = function (picks) {
    W.tick();
    let out = null;
    Save.changeMe((p) => { out = L.take(p, picks); });
    if (!out || !out.copies) return fail('You have no copy like that to sell.');
    L.byKey(out.sold).forEach((g) => { const next = L.shelve(shop()[g.key], g); if (next) shop()[g.key] = next; });
    W.save();
    return ok({ copies: out.copies, coins: out.coins });
  };
  /* seen = the price on the button: it never costs more than that. */
  Local.buyRaw = function (cardId, finish, seen) {
    W.tick();
    const p = Save.me(), k = L.key(cardId, finish), rec = shop()[k];
    if (!rec || !rec.list.length) return fail('Someone was faster: that card is gone.');
    const price = L.price(rec, liveAt);
    if (seen && price > seen) return fail('The price just went up. Look again.');
    if (!p || p.coins < price) return fail('You need ' + price + ' coins.');
    const d = L.draw(rec, W.rng);
    shop()[k] = d.rec;
    Save.changeMe((x) => { global.MosjesLedger.change(x, -price, 'buy'); global.MosjesCopies.put(x, cardId, Object.assign({}, d.copy, { got: Date.now() })); global.MosjesLedger.event(x, 'got-cards'); });
    W.save();
    return ok({ cardId, finish, price });
  };
})(window, window.MosjesSave);
