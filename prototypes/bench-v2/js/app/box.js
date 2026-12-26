/* Bench v2: booster boxes (Gandalf, 15 Dec 2026). A box = "box" in data/packs.json: 50 packs of one booster for 10000 coins
   (cheaper than 50 loose ones: something to save up for) and one free card on top, apart from the packs: a Confetti, or a Wavey 1 time in 10 (box.waveyPct). The card comes from that booster's own pool by its
   normal pull weights (never a foil-only card) with a normally rolled condition.
   The payment, the packs and the card are ONE change of the save, made before the box opens on screen (box-moment.js), so a
   reload can never lose anything. No sealed box is kept.
   MosjesBox: list(), room(pk), max(pk), stop(pk, n) → why you can't buy n of them or '', pick(pk), finish(pk),
   buy(packId, n) → { ok, cost, packId, count: all the packs, cards: one free card per box } or { error }. */
(function (global, Save, Store) {
  'use strict';
  const list = () => Store.data.packs.filter((p) => p.box);

  /* How many whole boxes fit in the save? Store.buyRoom counts the packs as opened; the card on top of each box counts as one
     more pack (a bit too much, so on the safe side). */
  const room = (pk) => Math.floor(Store.buyRoom(pk) / (pk.box.count + 1));
  /* The most boxes you can buy at once (Gandalf, 26 Dec 2026: several in one go): your coins and your save's room. */
  const max = (pk) => Math.min(Math.floor(Save.me().coins / pk.box.price), room(pk));

  function stop(pk, n) {
    n = n || 1;
    const short = n * pk.box.price - Save.me().coins;
    if (short > 0) return 'You need ' + short + ' more coins.';
    if (room(pk) >= n) return '';
    return room(pk) ? 'Your save only has room for ' + room(pk) + ' more.' : 'No room for a box: sell some cards first.';
  }

  const pick = (pk) => Store.pickWeighted(pk, Store.pool(pk).filter((c) => !c.foilOnly), Store.rng());

  /* The free card's version. */
  const finish = (pk) => (Store.rng() * 100 < pk.box.waveyPct ? 'wavey' : pk.box.gift);

  function buy(packId, n = 1) {
    const pk = Store.pack(packId);
    if (!pk || !pk.box || !Save.me()) return { error: 'That box isn’t for sale.' };
    if (!Number.isInteger(n) || n < 1) return { error: 'You can only buy whole boxes.' };
    const why = stop(pk, n);
    if (why) return { error: why };
    const box = pk.box, cost = n * box.price, count = n * box.count;
    const free = Array.from({ length: n }, () => ({ id: pick(pk).id, finish: finish(pk) }));
    let cards = null;
    Save.changeMe((p) => {
      if (!global.MosjesLedger.change(p, -cost, 'pack')) return;
      global.MosjesPacksOpened.ensure(p);   // an old save counts opened packs from its cards: these cards are not packs
      p.packs[packId] = (p.packs[packId] || 0) + count;
      cards = free.map((f) => {
        const copy = global.MosjesCopies.add(p, f.id, f.finish);
        return { id: f.id, uid: copy.uid, finish: copy.finish, scores: copy.scores };
      });
      free.forEach(() => global.MosjesLedger.event(p, 'booster-box', { pack: packId }));
    });
    if (!cards) return { error: 'You don’t have enough coins.' };
    if (global.MosjesPot) global.MosjesPot.add(cost);   // like every bought pack, a share goes to the Daily spin's jackpot
    return { ok: true, cost, packId, count, cards };
  }

  global.MosjesBox = { list, room, max, stop, pick, finish, buy };
})(window, window.MosjesSave, window.MosjesStore);
