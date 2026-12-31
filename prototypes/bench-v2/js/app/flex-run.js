/* Bench v2: keeps the coin sinks up to date by itself: settles due rent (also the weeks you were away) and writes the
   graded count down once. Looks when the game starts, when you change screens or come back to it, and every minute.
   Does nothing until the coin ledger is there. MosjesFlexRun.tick() → what rent did, or null. */
(function (global, Save) {
  'use strict';
  const level = (p) => (global.MosjesLevel ? global.MosjesLevel.of(p) : 0);
  function tick() {
    if (!global.MosjesLedger || (global.MosjesLook && global.MosjesLook.on())) return null;   // just looking: nothing is settled
    const me = Save.me(), now = Date.now();
    if (!me) return null;
    const rent = global.MosjesRent.due(me, now), lvl = level(me);
    const refunds = global.MosjesFlexShop.refundsDue(me, lvl).length > 0;   // Gym's coins back at level 17 (flex-shop.js refund)
    if (!rent && !refunds && global.MosjesTrophyCount.seeded(me)) return null;
    let out = null;
    Save.changeMe((p) => {
      global.MosjesTrophyCount.seed(p);
      if (rent) out = global.MosjesRent.settle(p, now, global.MosjesFlexShop.rentPrice);
      global.MosjesFlexShop.refund(p, level(p));
    });
    return out;
  }
  /* And then the pictures on the page: a frame whose rent has just ended goes, yours and your friends'. */
  function run() { tick(); if (global.MosjesPics) global.MosjesPics.refresh(); }
  global.MosjesFlexRun = { tick };
  global.addEventListener('hashchange', run);
  global.addEventListener('load', run);
  global.document.addEventListener('visibilitychange', () => { if (!global.document.hidden) run(); });
  global.setInterval(run, 60 * 1000);
})(window, window.MosjesSave);
