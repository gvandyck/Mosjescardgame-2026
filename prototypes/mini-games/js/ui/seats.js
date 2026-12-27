/* Dikke Sp*n together: the seats at your table, top left. Everybody puts down chips, everybody presses Ready, one spin for all.
   create(stage, c, show) = { open, you, all, settle, close }; show(friend number, { spot: coins }) draws that friend's chips on the board. */
(function (G) {
  'use strict';
  const K = G.MGKit, T = G.MGR.table, R = G.MGR.roulette;
  const purse = T.FRIENDS.map(() => T.START);                                   // the friends' coins, as long as the page is open
  const PIC = ['w-physical-7', 'w-physical-1'];

  function create(stage, c, show) {
    const box = K.el('seats'); stage.append(box); let timers = [], play = [], closed = false;
    const seat = (cls, name, pic) => { const s = K.el('seat ' + cls); s.append(K.pic(pic, 'face'), K.el('', name, 'b'), K.el('coins', '', 'span'), K.el('says', '', 'i')); box.append(s); return s; };
    const me = seat('me', 'You', 'wizard'), seats = T.FRIENDS.map((f, i) => seat('f' + i, f.name, PIC[i]));
    const say = (s, text, cls) => { s.querySelector('.says').innerHTML = text; s.classList.toggle('ready', cls === 'ready'); s.classList.toggle('won', cls === 'won'); };
    const later = (ms, f) => timers.push(setTimeout(() => { if (!c.gone && !closed) f(); }, ms));
    const purses = () => seats.forEach((s, i) => { s.querySelector('.coins').innerHTML = K.coin + K.num(purse[i]); });
    const coinsOf = (p) => Object.fromEntries(Object.entries(T.bets(p.list.slice(0, p.down))).map(([id, n]) => [id, n * p.price]));
    function drop(i) {                                                          // the next chip of friend i, or ready
      const p = play[i]; if (p.ready) return;
      if (p.down < p.list.length) { p.down++; purse[i] -= p.price; purses(); show(i, coinsOf(p)); say(seats[i], 'Choosing'); }
      else { p.ready = true; say(seats[i], 'Ready', 'ready'); }
    }
    /* A new round: they start after a moment, so you can still read who won. */
    function open(wait) {
      timers.forEach(clearTimeout); timers = [];
      play = T.FRIENDS.map((f, i) => { if (purse[i] < c.price * 4) purse[i] = Math.max(T.START, c.price * 20); return { list: T.chips(f, purse[i], c.price, Math.random), price: c.price, down: 0, ready: false }; });
      later(wait, () => { say(me, ''); play.forEach((p, i) => { show(i, {}); say(seats[i], 'Choosing'); purses(); let at = 300 + Math.random() * 900; for (let n = 0; n <= p.list.length; n++) { later(at, () => drop(i)); at += 500 + Math.random() * 900; } }); });
    }
    /* You are ready: wait for the others. Pressing again hurries them. */
    async function all() {
      say(me, 'Ready', 'ready');
      while (play.some((p) => !p.ready)) { if (c.quick) play.forEach((p, i) => { while (!p.ready) drop(i); }); else await c.wait(120); }
      timers.forEach(clearTimeout); timers = []; await c.wait(350);
    }
    const result = (s, cost, got, on) => say(s, got ? 'Wins ' + K.num(got) + '<span> on ' + on + '</span>' : cost ? 'Loses ' + K.num(cost) : 'Watched', got ? 'won' : '');
    function settle(at, on, cost, got) {
      result(me, cost, got, on);
      play.forEach((p, i) => { const won = R.pay(T.bets(p.list), at) * p.price; purse[i] += won; result(seats[i], p.list.length * p.price, won, on); }); purses();
    }
    purses();
    return { open, all, settle, close() { closed = true; timers.forEach(clearTimeout); seats.forEach((_, i) => show(i, {})); box.remove(); } };
  }
  G.MGSeats = { create };
})(window);
