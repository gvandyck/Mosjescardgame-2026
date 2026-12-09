/* Bench v2: autographs on a slab (docs/coin-sinks, Gandalf 8 Dec 2026). Signing happens AT the Weekend Trader only.
   - 'player': you pay and YOUR name is written on your slab (any slab you own), in silver or gold (`sign.ink`, only
     saved for gold). It can still be sold; the name stays.
   - 'obby': the ObbyHouse autograph on the slab he gives for a trade (js/app/ruil.js). That slab is never for sale.
   One autograph per slab; it can't be removed and does not change what the slab sells for.
   Numbers: js/app/sinks-config.js `sign`. The weekend limit for all players together lives in the market:
   MarketService.signInfo(slabId) / signSlab(slabId, ink) (js/market/sign-local.js / sign-fire.js), which call these pure rules.
   x, y, r are random numbers on the slab itself, so every autograph sits differently and stays put when the slab changes
   hands; the screen decides the box they map to.
   MosjesSigning: price(ink) → coins | null, left(signedThisWeekend), spot(rng, now), blocked(p, slab) → text | null,
   apply(p, slabId, rng, now, ink). */
(function (global) {
  'use strict';
  const C = () => global.MosjesSinks.sign;
  const find = (p, id) => ((p && p.slabs) || []).find((s) => s.id === id) || null;
  const price = (ink) => (Object.prototype.hasOwnProperty.call(C().prices, ink || 'silver') ? C().prices[ink || 'silver'] : null);
  const left = (n) => Math.max(0, C().perWeek - (n || 0));
  const isObby = (n) => !!(global.MosjesObbyName && global.MosjesObbyName.is(n));
  const nameOf = (p) => String((p && p.name) || '').replace(/\s+/g, ' ').trim().slice(0, 20);

  /* Where this autograph sits. */
  function spot(rng, now) {
    const at = () => Math.round(rng() * 1000) / 1000;
    return { x: at(), y: at(), r: Math.round((at() * 2 - 1) * 1000) / 1000, at: now };
  }

  function blocked(p, s) {
    if (!s) return 'That slab is not in your vault.';
    if (s.listing) return 'This slab is listed for players. Cancel the listing first.';
    if (s.signedBy) return 'This slab is already signed.';
    if (!nameOf(p)) return 'You need a name to sign.';
    if (isObby(nameOf(p))) return 'That name can not be signed.';   // the ObbyHouse autograph is Daggoe's alone
    return null;
  }

  /* Pay for your name. In a change of the player (or a market transaction). */
  function apply(p, slabId, rng, now, ink) {
    const s = find(p, slabId), why = blocked(p, s), cost = price(ink);
    if (cost === null) return { error: 'That is not one of the pens.' };
    if (why) return { error: why };
    if (!global.MosjesLedger.change(p, -cost, 'sink:signature', { slab: slabId })) return { error: 'You need ' + cost + ' coins.' };
    s.signedBy = C().player;
    s.sign = Object.assign(spot(rng, now), { name: nameOf(p) }, ink === 'gold' ? { ink: 'gold' } : {});
    delete s.undo;   // a buy of this slab is final now
    return { price: cost, slab: s };
  }

  global.MosjesSigning = { price, left, spot, blocked, apply };
})(typeof window !== 'undefined' ? window : globalThis);
