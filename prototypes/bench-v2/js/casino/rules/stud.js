/* Caribbean Stud: you and the dealer get 5 cards, one of the dealer's lies open. Fold, or raise twice your bet.
   A card is 0 to 51: rank(c) is 1 (A) to 13 (K), suit(c) is 0 to 3. One deck for the whole table.
   Money is counted in bets: result().pay is what comes back, of the 1 you put in and the 2 of the raise. */
(function (G) {
  'use strict';
  const HANDS = 5, MOST = 9;                                                     // cards in a hand; players one deck is enough for
  /* The hands from low to high, and what they pay on the raise. Two pair and three of a kind pay more than in a real casino (2 and 3),
     which makes the game about fair (Gandalf, 1 Jan 2027: more luck). */
  const KINDS = [['High card', 1], ['Pair', 1], ['Two pair', 2.5], ['Three of a kind', 3.5], ['Straight', 5], ['Flush', 6], ['Full house', 8], ['Four of a kind', 20], ['Straight flush', 50], ['Royal flush', 100]];
  const rank = (c) => c % 13 + 1, suit = (c) => Math.floor(c / 13), high = (r) => (r === 1 ? 14 : r);
  const WORD = { 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' }, name = (v) => WORD[v] || String(v), Name = (v) => name(v)[0].toUpperCase() + name(v).slice(1);

  /* What a hand is worth: { kind, order: high to low, used: the cards that make it, say }. */
  function read(cards) {
    const by = {}; cards.forEach((c) => { const v = high(rank(c)); by[v] = (by[v] || 0) + 1; });
    let order = Object.keys(by).map(Number).sort((a, b) => by[b] - by[a] || b - a);
    const n = order.map((v) => by[v]), flush = cards.every((c) => suit(c) === suit(cards[0]));
    if (order.join() === '14,5,4,3,2') order = [5, 4, 3, 2, 1];                   // the ace counts low here
    const straight = order.length === 5 && order[0] - order[4] === 4;
    const kind = straight && flush ? (order[0] === 14 ? 9 : 8) : n[0] === 4 ? 7 : n[0] === 3 && n[1] === 2 ? 6 : flush ? 5 : straight ? 4 : n[0] === 3 ? 3 : n[1] === 2 ? 2 : n[0] === 2 ? 1 : 0;
    const used = cards.filter((c) => (kind >= 4 && kind !== 7) || (kind ? by[high(rank(c))] > 1 : high(rank(c)) >= order[1]));
    const say = kind === 0 ? Name(order[0]) + ' and ' + name(order[1]) + ' high' : kind === 1 ? 'Pair of ' + name(order[0]) + 's' : kind === 2 ? 'Two pair, ' + name(order[0]) + 's and ' + name(order[1]) + 's' : kind === 3 ? 'Three ' + name(order[0]) + 's' : kind === 7 ? 'Four ' + name(order[0]) + 's' : KINDS[kind][0];
    return { kind, order, used, say };
  }
  function compare(a, b) {
    if (a.kind !== b.kind) return a.kind - b.kind;
    for (let i = 0; i < a.order.length; i++) if (a.order[i] !== b.order[i]) return a.order[i] - b.order[i];
    return 0;
  }
  /* The dealer only plays with an ace and a king, or better. */
  const plays = (h) => h.kind > 0 || (h.order[0] === 14 && h.order[1] === 13);

  /* One shuffled deck: the dealer's hand and one for every player. The same rng gives the same cards on every phone. */
  function deal(players, rng) {
    const deck = Array.from({ length: 52 }, (_, i) => i), need = HANDS * (1 + MOST);
    for (let i = 0; i < need; i++) { const j = i + Math.floor(rng() * (52 - i)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const hand = (i) => deck.slice(i * HANDS, (i + 1) * HANDS);
    return { dealer: hand(0), hands: Array.from({ length: Math.min(players, MOST) }, (_, i) => tidy(hand(i + 1))) };
  }
  /* Your own cards lie in order: pairs first, then high to low. */
  function tidy(cards) { const o = read(cards).order.map((v) => (v === 1 ? 14 : v)); return [...cards].sort((a, b) => o.indexOf(high(rank(a))) - o.indexOf(high(rank(b)))); }

  function result(cards, dealer, raised) {
    if (!raised) return { result: 'fold', pay: 0 };
    const you = read(cards), them = read(dealer);
    if (!plays(them)) return { result: 'noplay', pay: 4 };                        // your bet wins, the raise comes back
    const d = compare(you, them);
    return d > 0 ? { result: 'win', pay: 4 + 2 * KINDS[you.kind][1] } : d < 0 ? { result: 'lose', pay: 0 } : { result: 'push', pay: 3 };
  }
  G.MGR.stud = { KINDS, MOST, rank, suit, read, compare, plays, deal, result };
})(typeof window === 'undefined' ? globalThis : window);
