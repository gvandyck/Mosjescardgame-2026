/* Blackjack against Jeffrey (The Silent Gambler). He stands on 17. Blackjack pays 3 to 2. You may double on your first two cards. */
(function (G) {
  'use strict';
  const R = G.MGR, card = (rng) => R.ranks.draw(rng);
  /* The best total, and if an ace still counts as 11. */
  function total(cards) {
    const n = cards.reduce((s, r) => s + Math.min(10, r), 0), soft = cards.includes(1) && n + 10 <= 21;
    return { n: soft ? n + 10 : n, soft };
  }
  const natural = (cards) => cards.length === 2 && total(cards).n === 21;
  /* pay = what comes back, times your bet (a double puts in one more bet). */
  function settle(s) {
    const y = total(s.you).n, d = total(s.dealer).n, k = s.doubled ? 2 : 1;
    let result = 'lose', pay = 0;
    if (y > 21) result = 'bust';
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
    const dealer = [...s.dealer];
    while (total(dealer).n < 17) dealer.push(card(rng));
    return settle({ ...s, dealer });
  }
  function hit(s, rng) {
    const next = { ...s, you: [...s.you, card(rng)] }, n = total(next.you).n;
    return n > 21 ? settle(next) : n === 21 ? stand(next, rng) : next;
  }
  function double(s, rng) {
    const next = { ...s, you: [...s.you, card(rng)], doubled: true };
    return total(next.you).n > 21 ? settle(next) : stand(next, rng);
  }
  R.blackjack = { total, natural, deal, hit, stand, double };
})(typeof window === 'undefined' ? globalThis : window);
