/* League try-out: swapping cards in your deck before a match, at most MAX per deck. Mosjes and Basic Energy stay, so a deck keeps its team.
   swaps = [[out, in], ...] (card ids). L.tuned(deck id, swaps) → the deck with them · L.outs(deck) / L.ins(deck, style) → the cards to pick from
   L.swap(swaps, out, in) → the new list (the same card out and in again = no swap). */
(function (G) {
  'use strict';
  const L = G.League, E = G.MosjesEngine, MAX = 4;
  /* Who a card is for, where only its text says so. The rest is in the card's own data (onlyType, onlyFriend, playWith). */
  const FOR = { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative', arcade: 'Digital', keyboard: 'Digital', 'protein-shake': 'Physical', 'de-box': ['Gandoe'], thuiszorg: ['Michelle'],
    'terras-aad': ['Aad'], 'rugby-training': ['Alyssa'], 'lucky-coin': ['Jeffrey'], silverstone: ['Chris', 'Cless', 'West', 'Gandoe', 'Ronald'], 'obby-keuken': ['Ronald'], 'de-daken': ['West'],
    'kanji-flashcards': ['Cless'], 'blaze-grenade': ['West', 'Coert'], varkenspootjes: ['Binti'], 'fles-fireman': ['Ronald'], 'dubbele-dosis': ['DJ', 'Jeffrey', 'Chris'] };
  const loose = (id) => L.def(id).kind !== 'mosje' && L.def(id).energy !== 'basic';
  /* Every card that one of the eight clubs plays: these have a picture here. */
  const POOL = [...new Set(L.CLUBS.flatMap((c) => c.decks).flatMap((d) => Object.keys(L.deck(d).cards)))].filter(loose);

  function useful(id, team) {
    const d = L.def(id), who = FOR[id], is = (f) => team.some((m) => E.isFriend({ id: m }, [f])), type = (t) => team.some((m) => L.def(m).type === t);
    return (!d.onlyType || type(d.onlyType)) && (!d.onlyFriend || d.onlyFriend.some(is)) && (d.playWith || []).every(is) && (!who || (Array.isArray(who) ? who.some(is) : type(who)));
  }
  function tuned(id, swaps) {
    const d = L.deck(id), cards = Object.assign({}, d.cards);
    (swaps || []).forEach(([a, b]) => { cards[a] -= 1; if (!cards[a]) delete cards[a]; cards[b] = (cards[b] || 0) + 1; });
    return { id: d.id, name: d.name, cards };
  }
  const outs = (deck) => Object.keys(deck.cards).filter(loose);
  const ins = (deck, style) => {
    const team = Object.keys(deck.cards).filter((c) => L.def(c).kind === 'mosje');
    return POOL.filter((c) => (deck.cards[c] || 0) < (L.def(c).limit || 2) && useful(c, team)).sort((a, b) => L.suits(style, b, deck.cards) - L.suits(style, a, deck.cards));
  };
  function swap(swaps, out, into) {
    const list = swaps.map((x) => x.slice()), old = list.find((x) => x[1] === out);
    if (old) old[1] = into; else list.push([out, into]);
    return list.filter((x) => x[0] !== x[1]);
  }
  Object.assign(L, { SWAPS: MAX, tuned, outs, ins, swap });
})(typeof window !== 'undefined' ? window : globalThis);
