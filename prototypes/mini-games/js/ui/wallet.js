/* Mini games: the practice wallet. Own coins, kept in this browser only; it never touches a real save. */
(function (G) {
  'use strict';
  const KEY = 'mosjes.minigames.v1', START = 5000, RESET = 1;                  // raise RESET to put everybody back at START once
  let me = { coins: START, cards: {}, price: 100, sound: true };
  try { me = Object.assign(me, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* no storage here: play on without */ }
  if (me.reset !== RESET) { me.coins = START; me.reset = RESET; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* same */ } };
  save();
  G.MGWallet = {
    START,
    get coins() { return me.coins; },
    get cards() { return me.cards; },
    get price() { return me.price; },
    set price(v) { me.price = v; save(); },
    get sound() { return me.sound; },
    set sound(v) { me.sound = v; save(); },
    add(n) { me.coins = Math.max(0, Math.round(me.coins + n)); save(); },
    reset() { me.coins = START; save(); },
    addCard(id) { me.cards[id] = (me.cards[id] || 0) + 1; save(); }
  };
})(window);
