/* Alt Art cards (Gandalf, 29 Dec 2026): the same card with another picture. It keeps the #number of its
   card and says Alt Art on its left edge (Gandalf, 29 Dec, later: "the same #number as they had, but get like a special Alt text or icon"); its certs and No. 1s are its own.
   data/deck.json "alts" holds only what differs: { of: the card, art, artPos }. This turns each into a whole card, so an
   Alt Art always plays exactly like the card it is of. New one: add a line to "alts", then run
   make-deck-js, make-packs-js, make-card-values and make-card-thumbs.
   altOf = the card it is of. number (a half more) only sorts it right after that card; players see "no".
   title = the card's own second line; epithet has "Alt Art" behind it, for lists without a picture. */
const ALT = '-alt';
module.exports = function withAlts(deck) {
  const byId = {}, nos = new Set();
  deck.cards.forEach((c) => { byId[c.id] = c; });
  const alts = (deck.alts || []).map((a) => {
    const c = byId[a.of];
    if (!c) throw new Error('Alt Art of an unknown card: ' + a.of);
    if (!a.art || a.art === c.art) throw new Error(a.of + ': an Alt Art needs a picture of its own');
    if (byId[a.of + ALT] || nos.has(a.of)) throw new Error(a.of + ' has two Alt Arts: give the second its own id here first');
    nos.add(a.of);
    return Object.assign({}, c, { id: a.of + ALT, altOf: a.of, number: c.number + 0.5, no: String(c.number).padStart(3, '0') + ' Alt', title: c.epithet || '', epithet: (c.epithet ? c.epithet + ' · ' : '') + 'Alt Art', art: a.art, artPos: a.artPos || '50% 40%' });
  });
  return Object.assign({}, deck, { cards: deck.cards.concat(alts) });
};
