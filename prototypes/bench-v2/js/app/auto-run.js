/* Bench v2 auto opener, the work (Gandalf, 14 Dec 2026: "make a autoclicker for me only, i still have to buy/open the packs").
   One step = up to 5 packs through the SAME calls a tap makes: Store.buy (only when you have none of that booster left
   unopened; 5 at once is the pack's own 5-deal) and Store.open. Nothing is rolled, priced or saved here. Screen: auto-open.js.
   The whole step goes to the online save as ONE write (Save.cloud.batch), so a long run does not upload your save 6× a second.
   It stops before the save is full, like the Shop (Store.room). What it buys it opens at once, so
   unopened packs of another booster don't count (Gandalf, 27 Dec 2026: it stopped with 2,000 places free). */
(function (global, Save, Store) {
  'use strict';
  const PER_STEP = 5;
  /* Worth stopping for on the players' Auto button (pack-auto.js; the admin's own picks: auto-foils.js): Trippy, Grinna, Confetti, Wavey, Fuzzy, and any shiny foil-only card. Not a Holo. */
  const rare = (c) => global.MosjesCopies.rank(c.id, c.finish) >= global.MosjesCopies.FINISH_RANK.woozy;

  /* → { packs, spent, cards } or { stop: 'full' | 'gone' | 'coins' | 'error' }. Synchronous: stopping never leaves half a step. */
  function step(packId, left) {
    const pk = Store.pack(packId), me = Save.me();
    const have = me.packs[packId] || 0;
    let n = Math.min(PER_STEP, left, have || PER_STEP, Store.room(pk));   // js/app/store.js: the save's limit
    if (n < 1) return { stop: 'full' };
    if (!have && !Store.onShelf(pk)) return { stop: 'gone' };
    if (!have) n = Math.min(n, Store.maxBuy(pk, me.coins));
    if (!n) return { stop: 'coins' };
    let packs = 0, spent = 0;
    const cards = [];
    const go = () => {
      if (!have) {
        const r = Store.buy(packId, n, true);
        if (r.error) return;
        spent = r.cost;
      }
      for (let i = 0; i < n; i++) {
        const res = Store.open(packId);
        if (res) { packs += 1; cards.push(...res.cards); }
      }
    };
    if (Save.cloud && Save.cloud.batch) Save.cloud.batch(go); else go();
    return packs ? { packs, spent, cards } : { stop: 'error' };
  }

  global.MosjesAutoRun = { PER_STEP, rare, step };
})(window, window.MosjesSave, window.MosjesStore);
