/* Bench v2 Slab Market: the resale wait and the 2-minute undo of a bought slab (Coert's playtest, 7 Dec 2026). Pure rules,
   used by the local and the online market (undo-local.js, undo-fire.js) and the screens (js/app/buy-hold-ui.js).
   - Wait: a slab you buy can be sold or listed config.resaleWaitMinutes later. Slabs still held under the old 24-hour rule
     follow the same rule, counted from when you bought them (slab.at). A buy from a friend never moved a price.
   - Undo: slab.undo = { kind: 'market'|'deal'|'listing', ref, price, t, until, before, fix, back }, kept on your own slab.
   The undo must never make money (Gandalf, 7 Dec: "close loopholes pls"):
   - any sale, listing or trade of yours makes your open buys final (close);
   - a friend who sells the Market a card your buy pushed up makes that buy final (blocked);
   - at most config.buyUndoMax buys are open at once, so buying one type can't push the other type down far enough to pay. */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const H = () => global.MosjesMarketHeat;
  const P = () => global.MosjesMarketPrices;
  const MIN = 60 * 1000, SKEW = 10 * MIN;   // friends' clocks differ a little
  const waitMs = () => (C().resaleWaitMinutes || 0) * MIN;
  const undoMs = () => (C().buyUndoMinutes || 0) * MIN;

  /* When a held slab is free again (0 = it never was held). */
  const freeAt = (s) => (waitMs() && s && s.heldUntil ? Math.min(s.heldUntil, s.at ? s.at + waitMs() : s.heldUntil) : 0);
  const waitLeft = (s, now) => Math.max(0, freeAt(s) - now);
  /* Every buy comes through here: the report on the seller's slab is cleaned before it goes into your save. */
  const hold = (s, now) => {
    if (s.scores && global.MosjesCopies) s.scores = global.MosjesCopies.report(s.scores, s.grade);
    if (waitMs()) s.heldUntil = now + waitMs();
    return s;
  };
  const holdMsg = (s, now) => (waitLeft(s, now) ? 'You bought this slab recently. You can sell or list it in ' + Math.ceil(waitLeft(s, now) / MIN) + ' min.' : null);
  const undoLeft = (s, now) => (s && s.undo && !s.listing ? Math.max(0, s.undo.until - now) : 0);

  /* How much a Market buy of `bought` moved the Heat of `other` (1 = not at all). */
  function factor(bought, other, half) {
    const r = H().relation(bought, other);
    if (r < 0) return 1;
    const m = C().heat.boughtFromMarket[r];
    return half ? 1 + (m - 1) * C().heat.playerSaleFactor : m;
  }
  /* Where the Heat hit its floor or ceiling, the real change was smaller: remember it, so undo doesn't overshoot. */
  function clamped(before, after, bought, half) {
    const fix = {};
    P().cards().forEach((c) => {
      const real = H().get(after, c.id) / H().get(before, c.id);
      if (Math.abs(real - factor(bought, c.id, half)) > 1e-9) fix[c.id] = real;
    });
    return fix;
  }
  /* The Heat with this buy taken out again (a buy from a friend never moved it). */
  function heatBack(heat, bought, undo) {
    const out = Object.assign({}, heat), half = false;
    if (undo.kind === 'listing') return out;
    P().cards().forEach((c) => {
      const m = (undo.fix && undo.fix[c.id]) || factor(bought, c.id, half);
      if (m !== 1) out[c.id] = H().clamp(H().get(heat, c.id) / m);
    });
    return out;
  }

  const key = (x) => x.id || [x.t, x.cardId, x.seller, x.price].join('|');
  const sells = (x) => x.kind === 'quick' || x.kind === 'trade' || x.kind === 'listing';
  /* The sales that already existed when you bought (so "since your buy" doesn't depend on whose clock is right). */
  const before = (sales, now) => sales.filter((x) => sells(x) && x.t > now - SKEW).map(key);

  /* Put the undo on a slab that was just bought (call before the slab goes into p); p = the buyer. */
  function open(p, s, o) {
    if (!undoMs()) return s;
    const mine = (p.slabs || []).filter((x) => x.undo && x.undo.until > o.t).sort((a, b) => a.undo.t - b.undo.t);
    mine.slice(0, Math.max(0, mine.length - (C().buyUndoMax || 5) + 1)).forEach((x) => { delete x.undo; });
    s.undo = { kind: o.kind, ref: o.ref, price: o.price, t: o.t, until: o.t + undoMs(), before: before(o.sales, o.t), fix: o.fix || {} };
    if (o.back) s.undo.back = o.back;
    return s;
  }
  /* You sold, listed or traded something: every open buy is final. */
  const close = (p) => { (p.slabs || []).forEach((s) => { delete s.undo; }); };

  /* Why this buy can't be taken back any more, or null. sales = the sales history now. */
  function blocked(s, me, sales, now) {
    const u = s && s.undo;
    if (!u || s.listing || u.until <= now) return 'Too late to undo this buy.';
    const had = new Set(u.before || []);
    const since = sales.filter((x) => sells(x) && x.t > u.t - SKEW && !had.has(key(x)));
    if (since.some((x) => x.seller === me)) return 'You sold something since: this buy is final.';
    if (u.kind !== 'listing' && since.some((x) => x.kind !== 'listing' && x.seller !== me && factor(s.cardId, x.cardId, false) > 1)) return 'Too late: someone sold a card like this to the Market since you bought it.';
    return null;
  }

  global.MosjesBuyHold = { waitMs, undoMs, freeAt, waitLeft, undoLeft, hold, holdMsg, clamped, heatBack, open, close, blocked };
})(typeof window !== 'undefined' ? window : globalThis);
