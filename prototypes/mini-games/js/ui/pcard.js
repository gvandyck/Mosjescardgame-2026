/* ObbyCasino: one playing card for every card table: the Mosjes art with a big rank, a gloss, and a foil on ace and pictures.
   Cards come out of the shoe (the pile on the table) when there is one. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.ranks, S = G.MGSound;
  function make(rank, down) {
    const seat = K.el('seat'), card = K.el('pc' + (down ? ' down' : '')), front = K.pic(R.ART[rank], 'pcf' + (rank === 1 || rank > 10 ? ' foil' : ''));
    front.append(K.el('', R.LABEL[rank], 'b'), K.el('low', R.LABEL[rank], 'b')); card.append(front, K.el('pcb')); seat.append(card);
    seat.up = () => { card.classList.remove('down'); card.animate([{ transform: 'none' }, { transform: 'translateY(-7%) scale(1.07)' }, { transform: 'none' }], { duration: K.calm ? 1 : 430, easing: 'ease-in-out' }); S.play('flip'); };
    return seat;
  }
  /* Put a card in a hand. */
  function deal(hand, rank, down) {
    const seat = make(rank, true), card = seat.firstChild, shoe = document.querySelector('.shoe'); hand.append(seat); S.play('flip');
    const a = card.getBoundingClientRect(), b = shoe && shoe.getBoundingClientRect();
    const dx = b ? b.left + b.width / 2 - a.left - a.width / 2 : innerWidth * 0.6, dy = b ? b.top + b.height / 2 - a.top - a.height / 2 : -innerHeight * 0.6, s = b ? b.width / a.width : 1;
    card.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(18deg) scale(' + s + ')' }, { transform: 'translate(' + dx * 0.25 + 'px,' + (dy * 0.25 - 24) + 'px) rotate(6deg) scale(1.06)', offset: 0.65 }, { transform: 'none' }],
      { duration: K.calm ? 1 : 360, easing: 'cubic-bezier(.25,.7,.3,1)' });
    if (!down) setTimeout(() => card.classList.remove('down'), K.calm ? 0 : 150);
    return seat;
  }
  const shoe = () => K.el('shoe', '<i></i><i></i><i></i><i></i>');
  /* The table under the cards: cloth = 'water' or 'nebula'. */
  const table = (cloth) => { const t = K.el('felt ' + cloth); t.append(K.el('cloth')); const w = K.el('feltbox'); w.append(t); return w; };
  G.MGCard = { make, deal, shoe, table };
})(window);
