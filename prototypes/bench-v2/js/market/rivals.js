/* Bench v2: the tension on the shelf (Gandalf, 7 Dec 2026: "someone just put a 10/10 Coert for sale OMG! i need that!!
   and suddenly another NPC maybe bought it"). A slab on the shelf can be eyed by a rival trader, with its own clock:
   { rival, rivalName, takeAt }. Buy it before takeAt, or the rival takes it. No server: the times live on the slab, and
   whoever opens the game next plays out what is due (js/market/npcs-local.js, npcs-fire.js). Numbers: config.npcs.
   Pure: MosjesRivals.big(slab, price), gone(slab, now), eye(slab, o), news(o). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const N = () => global.MosjesNpcs;
  const cfg = () => C().npcs || {};
  const HOUR = 3600 * 1000;

  /* A secret version stays out of the Market: no rival, never announced (Gandalf, 7 Dec). */
  const secret = (x) => !!global.MosjesCopies && global.MosjesCopies.secret(x.finish);
  /* Worth shouting about: a 10, a Confetti, or expensive. */
  const big = (x, price) => x.grade >= 10 || x.finish === 'confetti' || price >= cfg().bigPrice;
  /* The rival's time is up: nobody can buy it any more, even before the take is written down. */
  const gone = (x, now) => N().on() && !!x.takeAt && x.takeAt <= now;

  /* Who is after this slab, and when do they strike? o: { wallets, value, price, from, rng }. null = nobody. */
  function eye(x, o) {
    if (!N().on() || secret(x)) return null;
    const loud = big(x, o.price);
    if (!loud && o.rng() >= cfg().eyeChance) return null;
    const after = N().list().filter((t) => t.id !== x.owner && (o.wallets.coins[t.id] || 0) >= o.price &&
      (t.type === 'flipper' || (t.type === 'rich' ? loud : t.type === 'collector' && N().wants(t, x.cardId, o.value))));
    if (!after.length) return null;
    const t = after[Math.floor(o.rng() * after.length)], [lo, hi] = cfg().takeHours[loud ? 'big' : 'other'];
    return { rival: t.id, rivalName: t.name, takeAt: Math.round(o.from + (lo + o.rng() * (hi - lo)) * HOUR) };
  }

  /* What to shout about. o: { shelf: [{...slab, price}] (live), sales, since, now }.
     hot: big slabs for sale now, newest first. away: what traders bought since your last visit, big ones first.
     fresh: how many slabs went on the shelf since then. */
  function news(o) {
    const shelf = o.shelf.filter((x) => !secret(x));
    const open = shelf.filter((x) => !gone(x, o.now));
    const when = (x) => x.inAt || x.at || 0;
    const struck = shelf.filter((x) => gone(x, o.now)).map((x) => ({ kind: 'market', t: x.takeAt, cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal',
      price: x.price, buyer: x.rival, buyerName: x.rivalName, sellerName: x.ownerName || null }));   // not written down yet
    /* Bought by a trader: off the shelf, or a player's listing. Not what you just quick sold yourself. */
    const bought = struck.concat(o.sales || []).filter((s) => (s.kind === 'market' || s.kind === 'listing') && !secret(s) &&
      String(s.buyer || '').startsWith('bot:') && s.t > o.since && s.t <= o.now);
    return {
      since: o.since,
      hot: open.filter((x) => big(x, x.price)).sort((a, b) => when(b) - when(a)).slice(0, 3),
      away: (o.since ? bought : []).sort((a, b) => big(b, b.price) - big(a, a.price) || b.t - a.t).slice(0, 5),
      sold: o.since ? bought.length : 0,
      fresh: o.since ? open.filter((x) => when(x) > o.since).length : 0
    };
  }

  global.MosjesRivals = { big, gone, eye, news };
})(typeof window !== 'undefined' ? window : globalThis);
