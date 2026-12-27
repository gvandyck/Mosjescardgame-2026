/* ObbyCasino: one playing card for every card table: the Mosjes art with a big rank, filled by its picture.
   Cards come out of the shoe (the pile on the table) when there is one. */
(function (G) {
  'use strict';
  /* Spades, hearts, diamonds, clubs: only the poker table has them. */
  const SUITS = ['M12 2c7 5.5 10 8.5 10 12a4.6 4.6 0 0 1-8.6 2.3L15 22H9l1.6-5.7A4.6 4.6 0 0 1 2 14C2 10.5 5 7.5 12 2z', 'M12 21.5C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13.5z',
    'M12 2l8 10-8 10-8-10z', 'M12 2a4.8 4.8 0 0 1 4.3 7A4.8 4.8 0 1 1 13.4 16L15 22H9l1.6-6a4.8 4.8 0 1 1-2.9-7A4.8 4.8 0 0 1 12 2z'];
  const mark = (s) => '<svg class="suit" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SUITS[s] + '"/></svg>';
  const K = G.MGKit, R = G.MGR.ranks, S = G.MGSound;
  function make(rank, down, suit) {
    const seat = K.el('seat'), card = K.el('pc' + (down ? ' down' : '')), front = K.pic(R.ART[rank], 'pcf');
    front.append(K.el(suit === 1 || suit === 2 ? 'red' : '', R.LABEL[rank] + (suit == null ? '' : mark(suit)), 'b')); card.append(front, K.el('pcb')); seat.append(card);
    seat.up = () => { card.classList.remove('down'); card.animate([{ transform: 'none' }, { transform: 'translateY(-7%) scale(1.07)' }, { transform: 'none' }], { duration: K.calm ? 1 : 430, easing: 'ease-in-out' }); S.play('flip'); };
    return seat;
  }
  /* Put a card in a hand. */
  function deal(hand, rank, down, suit) {
    const seat = make(rank, true, suit), card = seat.firstChild, shoe = document.querySelector('.shoe'); hand.append(seat); S.play('flip');
    const a = card.getBoundingClientRect(), b = shoe && shoe.getBoundingClientRect();
    const dx = b ? b.left + b.width / 2 - a.left - a.width / 2 : innerWidth * 0.6, dy = b ? b.top + b.height / 2 - a.top - a.height / 2 : -innerHeight * 0.6, s = b ? b.width / a.width : 1;
    card.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(18deg) scale(' + s + ')' }, { transform: 'translate(' + dx * 0.25 + 'px,' + (dy * 0.25 - 24) + 'px) rotate(6deg) scale(1.06)', offset: 0.65 }, { transform: 'none' }],
      { duration: K.calm ? 1 : 360, easing: 'cubic-bezier(.25,.7,.3,1)' });
    if (!down) setTimeout(() => card.classList.remove('down'), K.calm ? 0 : 150);
    return seat;
  }
  const shoe = () => K.el('shoe', '<i></i><i></i><i></i><i></i>');
  G.MGCard = { make, deal, shoe };
})(window);
