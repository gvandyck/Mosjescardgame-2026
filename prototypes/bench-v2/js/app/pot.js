/* Bench v2 Daily spin: the jackpot, one pot that grows with every pack anyone buys (Gandalf, 14 Dec 2026). It starts at
   5000; a bought pack adds 10% of its price; whoever hits POT on the wheel takes it all and it starts again.
   This is the local save's pot (this device); online it is shared by all friends (js/app/pot-fire.js, same methods).
   window.MosjesPot: amount() (null: not known yet), add(cost), claim(apply), follow(fn). */
(function (global, Save) {
  'use strict';
  const R = () => global.MosjesWheelRules;
  const KEY = 'mosjes.benchv2.spinpot';
  const fns = [];
  const tell = () => fns.forEach((fn) => fn());
  function read() {
    let n = 0;
    try { n = +global.localStorage.getItem(KEY) || 0; } catch (e) { /* private mode */ }
    return Math.max(n, R().POT_START);
  }
  function write(n) {
    try { global.localStorage.setItem(KEY, String(n)); } catch (e) { /* private mode */ }
    tell();
  }
  global.MosjesPot = {
    tell,
    follow(fn) { fns.push(fn); },
    amount: read,
    add(cost) { const share = R().potShare(cost); if (share > 0) write(read() + share); },
    /* apply(player, coins) gives the pot to the player. Resolves to the coins, or null when nothing was taken. */
    claim(apply) {
      const coins = read();
      let ok = false;
      Save.changeMe((p) => { ok = apply(p, coins); });
      if (ok) write(R().POT_START);
      return Promise.resolve(ok ? coins : null);
    }
  };
})(window, window.MosjesSave);
