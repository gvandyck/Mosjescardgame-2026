/* Bench v2: keeps the coin sinks up to date by itself: settles due rent (also the weeks you were away) and writes the
   graded count down once. Looks when the game starts, when you change screens or come back to it, and every minute.
   Does nothing until the coin ledger is there. MosjesFlexRun.tick() → what rent did, or null. */
(function (global, Save) {
  'use strict';
  function tick() {
    if (!global.MosjesLedger) return null;
    const me = Save.me(), now = Date.now();
    if (!me) return null;
    const rent = global.MosjesRent.due(me, now);
    if (!rent && global.MosjesTrophyCount.seeded(me)) return null;
    let out = null;
    Save.changeMe((p) => {
      global.MosjesTrophyCount.seed(p);
      if (rent) out = global.MosjesRent.settle(p, now, global.MosjesFlexShop.rentPrice);
    });
    return out;
  }
  global.MosjesFlexRun = { tick };
  global.addEventListener('hashchange', tick);
  global.addEventListener('load', tick);
  global.document.addEventListener('visibilitychange', () => { if (!global.document.hidden) tick(); });
  global.setInterval(tick, 60 * 1000);
})(window, window.MosjesSave);
