/* Bench v2 friend match: your side of a match, as your friend's phone gets it (name, deck, look).
   MosjesLiveSide: deck() → { cards, finishes, size } or { reasons }; side() → the match's side, null when you can't play. */
(function (global, Save) {
  'use strict';
  function deck() {
    const D = global.MosjesDeck;
    D.sync();
    const p = Save.me();
    if (Array.isArray(p.deck)) {
      const k = D.check(p);
      return k.ok ? { cards: D.counts(p), finishes: D.finishes ? D.finishes(p) : {}, size: k.size } : { reasons: k.reasons };
    }
    const s = (global.MOSJES_DECK.decks || []).find((d) => p.starterDeck && d.id === p.starterDeck.id);
    return s ? { cards: s.cards, finishes: {}, size: Object.values(s.cards).reduce((a, b) => a + b, 0) } : { reasons: ['You have no deck yet.'] };
  }
  function look() {
    const p = Save.me(), worn = p.flex && global.MosjesFlexShop ? global.MosjesFlexShop.worn(p) : {};
    const S = global.MosjesSleeves, s = S && S.has(p) ? S.state(p) : null;   // your play sleeves, so your friend sees them too
    return { sleeve: s && s.sleeved ? global.MosjesSleeveLook.pack(global.MosjesSleeveLook.mine(p)) : '', mat: worn.mat || '', pic: worn.pic || '', frame: worn.frame || '' };
  }
  function side() {
    const d = deck();
    return d.reasons ? null : { name: Save.me().name, cards: d.cards, finishes: d.finishes, look: look() };
  }
  global.MosjesLiveSide = { deck, side, look };
})(window, window.MosjesSave);
