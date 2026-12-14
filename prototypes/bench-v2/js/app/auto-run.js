/* Bench v2 auto opener, the work (Gandalf, 14 Dec 2026: "make a autoclicker for me only, i still have to buy/open the packs").
   One step = up to 5 packs through the SAME calls a tap makes: Store.buy (only when you have none of that booster left
   unopened; 5 at once is the pack's own 5-deal) and Store.open. Nothing is rolled, priced or saved here. Screen: auto-open.js.
   The whole step goes to the online save as ONE write (Save.cloud.batch), so a long run does not upload your save 6× a second.
   The save is one document with a hard size limit (1 MiB online); every card is in it. The run stops well before that:
   past it nothing would be saved any more. */
(function (global, Save, Store) {
  'use strict';
  const PER_STEP = 5;
  const SAVE_MAX = 900000;    // bytes; Firestore refuses a document from 1,048,576
  const CARD_BYTES = 150;     // one card copy in the save, rounded up

  function saveSize() {
    const me = Save.me(), doc = Save.mode === 'cloud' ? Save.cloud.toDoc(me) : me;
    return new TextEncoder().encode(JSON.stringify(doc)).length;
  }
  /* How many packs of this booster still fit in the save. */
  const room = (pk) => Math.max(0, Math.floor((Auto.saveMax - saveSize()) / (pk.slots.length * CARD_BYTES)));
  /* Worth stopping for (his pick): Confetti, Wavey, Fuzzy, and any shiny foil-only card. Not a Holo. */
  const rare = (c) => global.MosjesCopies.rank(c.id, c.finish) >= global.MosjesCopies.FINISH_RANK.confetti;

  /* What `left` packs would cost now: your unopened ones are used first, the rest bought (in fives, then the last few). */
  function cost(packId, left) {
    const pk = Store.pack(packId), buy = Math.max(0, left - (Save.me().packs[packId] || 0));
    const fives = Math.floor(buy / PER_STEP), rest = buy % PER_STEP;
    return (fives ? fives * Store.price(pk, PER_STEP) : 0) + (rest ? Store.price(pk, rest) : 0);
  }

  /* → { packs, spent, cards } or { stop: 'full' | 'coins' | 'error' }. Synchronous: stopping never leaves half a step. */
  function step(packId, left) {
    const pk = Store.pack(packId), me = Save.me();
    let n = Math.min(PER_STEP, left, room(pk));
    if (n < 1) return { stop: 'full' };
    const have = me.packs[packId] || 0;
    n = Math.min(n, have || Store.maxBuy(pk, me.coins));
    if (!n) return { stop: 'coins' };
    let packs = 0, spent = 0;
    const cards = [];
    const go = () => {
      if (!have) {
        const r = Store.buy(packId, n);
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

  const Auto = global.MosjesAutoRun = { PER_STEP, saveMax: SAVE_MAX, saveSize, room, rare, cost, step };   // saveMax: tests lower it
})(window, window.MosjesSave, window.MosjesStore);
