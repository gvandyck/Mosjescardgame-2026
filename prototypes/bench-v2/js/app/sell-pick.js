/* Bench v2: sell many raw copies at once from the Collection (Gandalf, 6 Dec 2026).
   "Sell cards" turns on pick mode: each tap on a card picks one more copy to sell (the plainest, most worn first),
   − puts one back, "Sell" sells them all after one yes. Prices: js/app/sell-raw.js.
   Gandalf, 6 Dec 2026 ("Yes, with a warning"): every copy can be sold, also one in your deck and your last one.
   Spare copies go first; deck copies and your best copy (js/app/copies.js bestCopy) only when you pick that many,
   and the Sell confirm then warns (warnings(p)).
   MosjesSellPick: cheapestFirst(cards, p, dearFirst), sellable(p, id), spare(p, id), add(p, id), drop(id), count(id), clear(), total(p), warnings(p), sellAll(). */
(function (global) {
  'use strict';
  const C = () => global.MosjesCopies;
  let pick = {};   // cardId -> copies picked

  /* Every copy, in the order bulk sell takes them: spare copies cheapest first, then deck copies, your best copy last.
     Indexes into Copies.list. */
  function protectedOf(p, id) {
    const list = C().list(p, id), best = C().bestIndex(p, id);
    const deck = global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id) : [];
    return (i) => (i === best ? 2 : deck.indexOf(list[i].uid) >= 0 ? 1 : 0);
  }
  function sellable(p, id) {
    const list = C().list(p, id), rank = C().FINISH_RANK, prot = protectedOf(p, id);
    const g = (i) => C().gradeOfCopy(list[i]);
    return list.map((c, i) => i)
      .sort((a, b) => (prot(a) - prot(b)) || (rank[list[a].finish] - rank[list[b].finish]) || (g(a) - g(b)) || a - b);
  }
  /* How many copies can go without touching your deck or your best copy. */
  function spare(p, id) { const prot = protectedOf(p, id); return C().list(p, id).filter((c, i) => !prot(i)).length; }
  /* What the picked copies would cost you: { deck: [card ids that lose a deck copy], last: [card ids you'd have none left of] }. */
  function warnings(p) {
    const out = { deck: [], last: [] }, deckOf = global.MosjesDeck ? (id) => global.MosjesDeck.copiesOf(p, id) : () => [];
    Object.keys(pick).forEach((id) => {
      const list = C().list(p, id), take = sellable(p, id).slice(0, pick[id]);
      if (!take.length) return;
      if (take.length >= list.length) out.last.push(id);
      if (take.some((i) => deckOf(id).indexOf(list[i].uid) >= 0)) out.deck.push(id);
    });
    return out;
  }
  /* The Collection's order while Sell cards is on (Gandalf, 6 Dec: "select the worst cards first, so you don't sell expensive
     10/10 cards"): the card whose first copy to go pays the least comes first; cards with nothing to sell go last.
     This is Sell cards' Value sort (7 Dec); dearFirst turns it round, and nothing-to-sell stays last. */
  function cheapestFirst(cards, p, dearFirst) {
    const first = {};
    cards.forEach((c) => {
      const i = sellable(p, c.id)[0];
      first[c.id] = i == null ? null : global.MosjesSellRaw.price(c.id, C().list(p, c.id)[i]);
    });
    return cards.slice().sort((a, b) => {
      const x = first[a.id], y = first[b.id];
      if (x == null || y == null) return (x == null) - (y == null) || (a.number || 0) - (b.number || 0);
      return (dearFirst ? y - x : x - y) || (a.number || 0) - (b.number || 0);
    });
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
      sellable(p, id).slice(0, pick[id]).forEach((i) => { copies += 1; coins += global.MosjesSellRaw.price(id, list[i]); });
    });
    return { copies, coins };
  }
  /* Sell every picked copy. Resolves to { copies, coins, ids } (ids = the cards that lost copies), plus error if none went. */
  async function sellAll() {
    const Save = global.MosjesSave;
    Save.changeMe((p) => { C().sync(p); C().ids(p); });
    const p = Save.me(), picks = [];
    Object.keys(pick).forEach((id) => sellable(p, id).slice(0, pick[id]).forEach((i) => picks.push({ id, uid: C().list(p, id)[i].uid })));
    const r = picks.length ? await global.MosjesSellRun.sell(picks) : { copies: 0, coins: 0 };
    pick = {};
    return r.error ? { copies: 0, coins: 0, ids: [], error: r.error } : { copies: r.copies, coins: r.coins, left: r.left, ids: Array.from(new Set(picks.map((x) => x.id))) };
  }

  global.MosjesSellPick = { cheapestFirst, sellable, spare, warnings, add, drop, count, clear, total, sellAll };
})(globalThis);
