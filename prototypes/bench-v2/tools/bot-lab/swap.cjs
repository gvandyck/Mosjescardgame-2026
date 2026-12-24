/* Bot lab: the deck with one copy of card id swapped for something else. into 'energy': a Basic Energy of the deck's main type.
   into 'blank': a card that can never be played, so the score says what the card adds in the bot's hands (below 0 = the bot
   plays it when it shouldn't). The new card takes that copy's place in the list, so the same seed deals the same cards in the
   same order: a fight only changes once that one card matters. */
module.exports = function swap(E, deck, id, into) {
  const basics = Object.keys(deck.cards).filter((c) => E.def(c).energy === 'basic');
  const main = basics.sort((a, b) => deck.cards[b] - deck.cards[a])[0], alias = into === 'blank' ? 'lab-blank' : 'lab-' + main;
  if (!E.defs[alias]) E.defs[alias] = into === 'blank' ? { id: alias, kind: 'blank', name: 'Blank' } : Object.assign({}, E.defs[main], { id: alias });
  const cards = {};
  Object.keys(deck.cards).forEach((c) => {
    if (c !== id) { cards[c] = deck.cards[c]; return; }
    if (deck.cards[c] > 1) cards[c] = deck.cards[c] - 1;
    cards[alias] = 1;
  });
  return { id: deck.id + ' − ' + id, cards };
};
