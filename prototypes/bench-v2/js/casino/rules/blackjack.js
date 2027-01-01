/* Blackjack against Jeffrey (The Silent Gambler). He stands on 17. Blackjack pays 3 to 2. You may double on your first two cards.
   Five cards that are not over 21 win at once (Gandalf, 1 Jan 2027: more luck).
   Two equal cards may be split, once: s.hands = [{ you, doubled, done, result, pay }], s.at = the one you play now. Aces get one card each, and 21 after a split pays as a win. */
(function (G) {
  'use strict';
  const R = G.MGR, card = (rng) => R.ranks.draw(rng);
  /* The best total, and if an ace still counts as 11. */
  function total(cards) {
    const n = cards.reduce((s, r) => s + Math.min(10, r), 0), soft = cards.includes(1) && n + 10 <= 21;
    return { n: soft ? n + 10 : n, soft };
  }
  const natural = (cards) => cards.length === 2 && total(cards).n === 21;
  const five = (cards) => cards.length >= 5 && total(cards).n <= 21;
  /* pay = what comes back, times your bet (a double puts in one more bet). */
  function settle(s) {
    const y = total(s.you).n, d = total(s.dealer).n, k = s.doubled ? 2 : 1;
    let result = 'lose', pay = 0;
    if (y > 21) result = 'bust';
    else if (five(s.you)) { result = 'five'; pay = 2; }
    else if (natural(s.you) && !natural(s.dealer)) { result = 'blackjack'; pay = 2.5; }
    else if (natural(s.dealer) && !natural(s.you)) result = 'lose';
    else if (d > 21 || y > d) { result = 'win'; pay = 2 * k; }
    else if (y === d) { result = 'push'; pay = k; }
    return { ...s, state: 'done', result, pay };
  }
  function deal(rng) {
    const s = { you: [card(rng), card(rng)], dealer: [card(rng), card(rng)], doubled: false, state: 'play' };
    return natural(s.you) || natural(s.dealer) ? settle(s) : s;
  }
  function stand(s, rng) {
    if (s.hands) return playSplit(s, { done: true }, rng);
    const dealer = [...s.dealer];
    while (total(dealer).n < 17) dealer.push(card(rng));
    return settle({ ...s, dealer });
  }
  function hit(s, rng) {
    if (s.hands) return playSplit(s, { you: [...s.hands[s.at].you, card(rng)] }, rng);
    const next = { ...s, you: [...s.you, card(rng)] }, n = total(next.you).n;
    return n > 21 || five(next.you) ? settle(next) : n === 21 ? stand(next, rng) : next;
  }
  function double(s, rng) {
    if (s.hands) return playSplit(s, { you: [...s.hands[s.at].you, card(rng)], doubled: true, done: true }, rng);
    const next = { ...s, you: [...s.you, card(rng)], doubled: true };
    return total(next.you).n > 21 ? settle(next) : stand(next, rng);
  }
  const canSplit = (s) => s.state === 'play' && !s.hands && s.you.length === 2 && s.you[0] === s.you[1];
  function split(s, rng) {
    const aces = s.you[0] === 1, hands = s.you.map((c) => ({ you: [c, card(rng)], doubled: false, done: aces }));
    return onward({ ...s, hands, at: 0 }, rng);
  }
  const playSplit = (s, change, rng) => onward({ ...s, hands: s.hands.map((h, i) => (i === s.at ? { ...h, ...change } : h)) }, rng);
  /* To the next hand that still plays; after the last one Jeffrey takes his cards, unless both hands are over already (over 21, or five cards). */
  function onward(s, rng) {
    const hands = s.hands.map((h) => (total(h.you).n >= 21 || five(h.you) ? { ...h, done: true } : h)), at = hands.findIndex((h) => !h.done);
    if (at >= 0) return { ...s, hands, at };
    const dealer = [...s.dealer];
    if (hands.some((h) => total(h.you).n <= 21 && !five(h.you))) while (total(dealer).n < 17) dealer.push(card(rng));
    const d = total(dealer).n, ends = hands.map((h) => { const y = total(h.you).n, k = h.doubled ? 2 : 1, result = y > 21 ? 'bust' : five(h.you) ? 'five' : d > 21 || y > d ? 'win' : y === d ? 'push' : 'lose'; return { ...h, result, pay: result === 'win' || result === 'five' ? 2 * k : result === 'push' ? k : 0 }; });
    return { ...s, dealer, hands: ends, at: -1, state: 'done', result: 'split', pay: ends[0].pay + ends[1].pay };
  }
  /* How many bets you put in. */
  const bets = (s) => (s.hands || [s]).reduce((n, h) => n + (h.doubled ? 2 : 1), 0);
  R.blackjack = { total, natural, deal, hit, stand, double, canSplit, split, bets };
})(typeof window === 'undefined' ? globalThis : window);
