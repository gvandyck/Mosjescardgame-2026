/* ObbyCasino: your bet on the table, as a flat pill: stack(coins, what it is). slide(e, to) takes it away: to = 'you' or 'them'. */
(function (G) {
  'use strict';
  const K = G.MGKit;
  const stack = (coins, what) => K.el('chips', K.coin + '<b>' + K.num(coins) + '</b>' + (what ? '<i>' + what + '</i>' : ''), 'span');
  const slide = (e, to) => e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + (to === 'you' ? 26 : -34) + 'vh) scale(.8)', opacity: 0 }], { duration: K.calm ? 1 : 520, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
  G.MGChips = { stack, slide };
})(window);
