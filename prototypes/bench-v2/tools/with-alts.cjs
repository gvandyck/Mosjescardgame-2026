/* Alt Art cards (Gandalf, 29 Dec 2026): the same card with another picture, its own number (#A01), certs and No. 1s.
   data/deck.json "alts" holds only what differs: { of: the card, no, art, artPos }. This turns each into a whole card, so an
   Alt Art always plays exactly like the card it is of. New one: add a line at the END of "alts" (its No. never changes), then run
   make-deck-js, make-packs-js, make-card-values and make-card-thumbs.
   altOf = the card it is of. number only sorts them after the normal cards; players see "no". */
const ALT = '-alt';
module.exports = function withAlts(deck) {
  const byId = {}, nos = new Set();
  deck.cards.forEach((c) => { byId[c.id] = c; });
  const alts = (deck.alts || []).map((a, i) => {
    const c = byId[a.of];
    if (!c) throw new Error('Alt Art of an unknown card: ' + a.of);
    if (a.no !== 'A' + String(i + 1).padStart(2, '0')) throw new Error(a.of + ': Alt Art numbers count up (A01, A02, …); ' + a.no + ' is not next');
    if (!a.art || a.art === c.art) throw new Error(a.of + ': an Alt Art needs a picture of its own');
    if (byId[a.of + ALT] || nos.has(a.of)) throw new Error(a.of + ' has two Alt Arts: give the second its own id here first');
    nos.add(a.of);
    return Object.assign({}, c, { id: a.of + ALT, altOf: a.of, number: 1001 + i, no: a.no, epithet: (c.epithet ? c.epithet + ' · ' : '') + 'Alt Art', art: a.art, artPos: a.artPos || '50% 40%' });
  });
  return Object.assign({}, deck, { cards: deck.cards.concat(alts) });
};
