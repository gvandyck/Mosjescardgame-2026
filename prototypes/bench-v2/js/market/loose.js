/* Bench v2: loose (not slabbed) cards on the Market (Gandalf, 7 Dec 2026: "selling raw cards: they should end up in the
   market too"). You are paid as before (js/app/sell-raw.js); the shop then offers that very copy to anyone.
   The shop keeps one record per card and finish: { cardId, finish, ask, list: [copies] }. Only card, finish, count and one
   price are ever shown: never a score or a mark. The buyer gets one of those copies, drawn at random, scores unchanged.
   Price: the card's average value plus a fifth ("normal shop price"). Only when a card is so hot that grading such copies
   would pay on average does it ask just more than that. No undo, no Heat: a look at the copy and a give-back would let you
   keep only the good ones, and Heat from cheap buys would lift your slabs.
   Pure; the two markets use it (loose-local.js, loose-fire.js). Tests: tests/proto-bench-v2/loose.test.ts. */
(function (global) {
  'use strict';
  const MAX = 200;   // copies of one card and finish the shop holds; more are paid for but not shelved (firestore.rules)
  const C = () => global.MosjesMarketConfig;
  const P = () => global.MosjesMarketPrices;
  const Cp = () => global.MosjesCopies;
  const Raw = () => global.MosjesSellRaw;
  const key = (cardId, finish) => cardId + '_' + (finish || 'normal');

  /* The normal shop price. */
  const ask = (cardId, finish) => Math.max(1, Math.round(Raw().average(cardId, finish) * (C().shopMarkup || 1.2)));
  /* What such a copy brings on average at today's prices to someone who grades the good ones and sells the rest loose.
     liveAt(cardId, grade, finish) = the price on screen. */
  function graded(cardId, finish, liveAt) {
    if (!P().sellFor) return 0;
    const fee = P().gradingFee(cardId, finish), loose = Raw().price(cardId, finish);
    let sum = 0, weight = 0;
    Raw().pulled(finish).forEach(([g, w]) => { sum += w * Math.max(loose, P().sellFor(liveAt(cardId, g, finish), g, finish) - fee); weight += w; });
    return sum / weight;
  }
  /* What one copy from this record costs now (never under what the record asks: firestore.rules). */
  const price = (rec, liveAt) => Math.max(ask(rec.cardId, rec.finish), Math.floor(graded(rec.cardId, rec.finish, liveAt)) + 1, rec.ask || 0);

  /* In a changeMe: sell these copies [{ id, uid }]: out of the save (and the deck), coins in.
     Returns { sold: [{ cardId, copy }], copies, coins }. */
  function take(p, picks) {
    const sold = [];
    let coins = 0;
    Cp().sync(p);
    picks.forEach(({ id, uid }) => {
      const i = Cp().list(p, id).findIndex((c) => c.uid === uid);
      if (i < 0) return;
      const copy = Cp().take(p, id, i);
      sold.push({ cardId: id, copy });
      coins += Raw().price(id, copy);
    });
    if (global.MosjesDeck && Array.isArray(p.deck)) global.MosjesDeck.ensure(p);   // a sold copy leaves your deck
    global.MosjesLedger.change(p, coins, 'sell', { what: 'loose' });
    return { sold, copies: sold.length, coins };
  }
  /* Sold copies per shop record: [{ key, cardId, finish, copies }]. */
  function byKey(sold) {
    const m = {};
    sold.forEach(({ cardId, copy }) => {
      const finish = copy.finish || 'normal', k = key(cardId, finish);
      (m[k] || (m[k] = { key: k, cardId, finish, copies: [] })).copies.push(copy);
    });
    return Object.values(m);
  }
  /* The record with these copies added at the end; null when the shelf for this card is full. */
  function shelve(rec, g) {
    const had = (rec && rec.list) || [];
    if (had.length >= MAX) return null;
    return { cardId: g.cardId, finish: g.finish, ask: ask(g.cardId, g.finish), list: had.concat(g.copies).slice(0, MAX) };
  }
  /* One copy out, at random: { copy, rec }. */
  function draw(rec, rng) {
    const i = Math.min(rec.list.length - 1, Math.floor(rng() * rec.list.length));
    return { copy: rec.list[i], rec: Object.assign({}, rec, { list: rec.list.filter((c, j) => j !== i) }) };
  }
  const count = (recs) => recs.reduce((a, r) => a + r.list.length, 0);
  /* What the screens get: [{ cardId, finish, count, price }], dearest first. */
  const groups = (recs, liveAt) => recs.filter((r) => r.list.length && P().card(r.cardId))
    .map((r) => ({ cardId: r.cardId, finish: r.finish, count: r.list.length, price: price(r, liveAt) }))
    .sort((a, b) => b.price - a.price || a.cardId.localeCompare(b.cardId));

  /* Add the loose cards to what a market service reads: getStock().loose, getCard().loose, and per card on the board. */
  function reads(svc, records, liveAt) {
    const wrap = (name, add) => { const was = svc[name]; svc[name] = function (a) { return was.apply(this, arguments).then((r) => { add(r, a); return r; }); }; };
    wrap('getStock', (r) => { r.loose = groups(records(), liveAt); });
    wrap('getCard', (r, cardId) => { r.loose = groups(records().filter((x) => x.cardId === cardId), liveAt); });
    wrap('getBoard', (r, f) => {
      const w = f || {};
      r.cards.forEach((c) => {
        const mine = records().filter((x) => x.cardId === c.cardId);
        c.loose = count(mine);
        if (!w.onlyGrade) c.match += count(mine.filter((x) => !w.onlyFinish || x.finish === w.onlyFinish));   // no grade to match
      });
    });
  }

  global.MosjesLoose = { MAX, key, ask, graded, price, take, byKey, shelve, draw, groups, reads };
})(typeof window !== 'undefined' ? window : globalThis);
