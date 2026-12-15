/* Bench v2: booster boxes (Gandalf, 15 Dec 2026). A box = "box" in data/packs.json: 50 packs of one booster for 10000 coins
   (cheaper than 50 loose ones: something to save up for) and one free card on top, apart from the packs: a Confetti, or a Wavey 1 time in 10 (box.waveyPct). The card comes from that booster's own pool by its
   normal pull weights (never a foil-only card) with a normally rolled condition.
   The payment, the packs and the card are ONE change of the save, made before the box opens on screen (box-moment.js), so a
   reload can never lose anything. No sealed box is kept.
   MosjesBox: list(), save(pk) = coins less than loose packs, room(pk), stop(pk) → why you can't buy it or '', pick(pk), finish(pk),
   buy(packId) → { ok, cost, packId, count, card } or { error }. */
(function (global, Save, Store) {
  'use strict';
  const list = () => Store.data.packs.filter((p) => p.box);
  const save = (pk) => pk.box.count * pk.price - pk.box.price;

  /* Does the whole box fit in the save? Store.buyRoom counts the packs as opened; the card on top counts as one more pack
     (a bit too much, so on the safe side). */
  const room = (pk) => Store.buyRoom(pk) >= pk.box.count + 1;

  function stop(pk) {
    const short = pk.box.price - Save.me().coins;
    if (short > 0) return 'You need ' + short + ' more coins.';
    return room(pk) ? '' : 'No room for a box: sell some cards first.';
  }

  const pick = (pk) => Store.pickWeighted(pk, Store.pool(pk).filter((c) => !c.foilOnly), Store.rng());

  /* The free card's version. */
  const finish = (pk) => (Store.rng() * 100 < pk.box.waveyPct ? 'wavey' : pk.box.gift);

  function buy(packId) {
    const pk = Store.pack(packId);
    if (!pk || !pk.box || !Save.me()) return { error: 'That box isn’t for sale.' };
    const why = stop(pk);
    if (why) return { error: why };
    const box = pk.box, id = pick(pk).id, version = finish(pk);
    let got = null;
    Save.changeMe((p) => {
      if (!global.MosjesLedger.change(p, -box.price, 'pack')) return;
      global.MosjesPacksOpened.ensure(p);   // an old save counts opened packs from its cards: this card is not a pack
      p.packs[packId] = (p.packs[packId] || 0) + box.count;
      const copy = global.MosjesCopies.add(p, id, version);
      got = { id, uid: copy.uid, finish: copy.finish, scores: copy.scores };
      global.MosjesLedger.event(p, 'booster-box', { pack: packId });
    });
    if (!got) return { error: 'You don’t have enough coins.' };
    if (global.MosjesPot) global.MosjesPot.add(box.price);   // like every bought pack, a share goes to the Daily spin's jackpot
    return { ok: true, cost: box.price, packId, count: box.count, card: got };
  }

  global.MosjesBox = { list, save, room, stop, pick, finish, buy };
})(window, window.MosjesSave, window.MosjesStore);
