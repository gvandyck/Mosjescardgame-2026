/* Bench v2: sell many raw copies at once from the Collection (Gandalf, 6 Dec 2026).
   "Sell cards" turns on pick mode: each tap on a card picks one more copy to sell (the plainest, most worn first),
   − puts one back, "Sell" sells them all after one yes. Bulk selling never takes a copy that is in your deck,
   nor your best copy (js/app/copies.js bestCopy), so you always keep one. Prices: js/app/sell-raw.js.
   MosjesSellPick: sellable(p, id), add(p, id), drop(id), count(id), clear(), total(p), sellAll(). */
(function (global) {
  'use strict';
  const C = () => global.MosjesCopies;
  let pick = {};   // cardId -> copies picked

  /* The copies bulk sell may take, cheapest first: not in your deck, not your best copy. Indexes into Copies.list. */
  function sellable(p, id) {
    const list = C().list(p, id), best = C().bestIndex(p, id), rank = C().FINISH_RANK;
    const deck = global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id) : [];
    const g = (i) => C().gradeOfCopy(list[i]);
    return list.map((c, i) => i).filter((i) => i !== best && deck.indexOf(list[i].uid) < 0)
      .sort((a, b) => (rank[list[a].finish] - rank[list[b].finish]) || (g(a) - g(b)) || a - b);
  }
  const count = (id) => pick[id] || 0;
  function add(p, id) {
    if (count(id) >= sellable(p, id).length) return false;
    pick[id] = count(id) + 1;
    return true;
  }
  function drop(id) { if (count(id) > 1) pick[id] -= 1; else delete pick[id]; }
  function clear() { pick = {}; }
  /* What the picked copies make: { copies, coins }. Picks that are no longer possible are left out. */
  function total(p) {
    let copies = 0, coins = 0;
    Object.keys(pick).forEach((id) => {
      const list = C().list(p, id);
      sellable(p, id).slice(0, pick[id]).forEach((i) => { copies += 1; coins += global.MosjesSellRaw.price(id, list[i].finish); });
    });
    return { copies, coins };
  }
  /* Sell every picked copy in one save. Returns { copies, coins, ids } (ids = the cards that lost copies). */
  function sellAll() {
    const out = { copies: 0, coins: 0, ids: [] };
    global.MosjesSave.changeMe((p) => {
      C().sync(p);
      Object.keys(pick).forEach((id) => {
        const idx = sellable(p, id).slice(0, pick[id]).sort((a, b) => b - a);   // take from the back: the other indexes stay right
        idx.forEach((i) => {
          const c = C().take(p, id, i);
          if (!c) return;
          out.copies += 1; out.coins += global.MosjesSellRaw.price(id, c.finish);
        });
        if (idx.length) out.ids.push(id);
      });
      if (global.MosjesDeck && Array.isArray(p.deck)) global.MosjesDeck.ensure(p);
      p.coins = (p.coins | 0) + out.coins;
    });
    pick = {};
    return out;
  }

  global.MosjesSellPick = { sellable, add, drop, count, clear, total, sellAll };
})(globalThis);
