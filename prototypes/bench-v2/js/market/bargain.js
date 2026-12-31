/* Bench v2 Slab Market: the shop bargains on expensive slabs (Gandalf, 31 Dec 2026: "should bargain from 100k on higher,
   sometimes it offers 10% lower, sometimes 5% sometimes 1% etc. Changes daily. Bad days happen: only 70%"; "base this a bit
   on the current trend price").
   One offer per card and foil per day (Amsterdam), the same for everyone, from the date alone: nothing is stored. The card's
   trend is where its price stood when the day began (Heat × Trending × swing; 1 = normal): a card that is up gets a better
   offer and fewer bad days, a card that is down the other way round. Numbers: js/market/config.js bargain.
   Only selling to the shop uses it. Account worth, Trade offers and the Weekend Trader count the full Sell price.
   MosjesBargain: part(cardId, finish, now, open) → 0.7 to 0.99; offer(pay, cardId, finish, now, open) → whole coins.
   open = the world's dayOpen[cardId] (Heat × Trending at the start of the day; 1 when unknown). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig.bargain;
  const T = () => global.MosjesMarketTime;
  const H = () => global.MosjesMarketHeat;

  function part(cardId, finish, now, open) {
    const B = C(), roll = (what) => (H().noise(cardId + '|' + (finish || 'normal'), what + T().dayKey(now)) + 1) / 2;
    const trend = (open || 1) * H().swing(cardId, T().dayStart(now));
    const up = Math.max(-1, Math.min(1, (trend - 1) / B.trendSpan));   // -1 = well down, 1 = well up
    if (roll('bad') < B.badChance * (1 - B.trendPull * up)) return B.badPart;
    const [lo, hi] = B.off, x = Math.max(0, Math.min(1, roll('off') - up * B.trendShift));
    return 1 - Math.round((lo + (hi - lo) * x) * 100) / 100;
  }
  /* Never under `from` itself, so a slab worth a little more never gets less than one just below the line. */
  function offer(pay, cardId, finish, now, open) {
    const B = C();
    return !B || !B.from || pay <= B.from ? pay : Math.max(B.from, Math.floor(pay * part(cardId, finish, now, open) + 1e-6));
  }

  global.MosjesBargain = { part, offer };
})(typeof window !== 'undefined' ? window : globalThis);
