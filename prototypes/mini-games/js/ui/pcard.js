/* Mini games: one playing card for every card table: the Mosjes art with a big rank, and the eclipse back. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.ranks, S = G.MGSound;
  function make(rank, down) {
    const seat = K.el('seat'), card = K.el('pc' + (down ? ' down' : '')), front = K.pic(R.ART[rank], 'pcf');
    front.append(K.el('', R.LABEL[rank], 'b')); card.append(front, K.el('pcb')); seat.append(card);
    seat.up = () => { card.classList.remove('down'); S.play('flip'); };
    return seat;
  }
  /* Put a card in a hand; it flies in from the top right. */
  function deal(hand, rank, down) {
    const seat = make(rank, down); hand.append(seat); S.play('flip');
    seat.firstChild.animate([{ transform: 'translate(60vw,-60vh) rotate(50deg)' }, { transform: 'none' }], { duration: K.calm ? 1 : 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return seat;
  }
  G.MGCard = { make, deal };
})(window);
