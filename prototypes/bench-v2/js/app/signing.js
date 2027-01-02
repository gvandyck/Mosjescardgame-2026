/* Bench v2: autographs on a slab (docs/coin-sinks, Gandalf 8 Dec 2026). Signing happens AT the Weekend Trader only.
   - 'player': you pay and YOUR name is written on your slab (any slab you own), in silver or gold (`sign.ink`, only
     saved for gold). It can still be sold; the name stays.
   - 'obby': the ObbyHouse autograph on the slab he gives for a trade (js/app/ruil.js). The Market never buys that slab; players may.
   A signed slab can be signed again for the full price; the new autograph replaces the old one (Gandalf, 26 Dec). On a No. 1 it adds 10.000 to the price, on any other slab nothing (Gandalf, 29 Dec; js/market/low-no.js).
   Taking an autograph off is free (Gandalf, 26 Dec), also his; the one you used of the weekend's five stays used.
   Numbers: js/app/sinks-config.js `sign`. The weekend limit for all players together lives in the market:
   MarketService.signInfo(slabId) / signSlab(slabId, ink, look) (js/market/sign-local.js / sign-fire.js), which call these pure rules.
   x, y, r are random numbers on the slab itself, so every autograph sits differently and stays put when the slab changes
   hands; the screen decides the box they map to.
   look = { text, font, size, x, y, was } is what the player wrote and where (26 Dec); without it: your name, somewhere by chance.
   `was` = the `at` of the autograph being replaced (0 = none), so a repeated or late request never pays twice.
   A free signature (p.stats.freeSigns, 26 Dec) goes first and is not one of the weekend's five, so signWeeks is left alone.
   MosjesSigning: price(ink) → coins | null, free(p) → how many free ones you have, left(signedThisWeekend), spot(rng, now), kept(slab) → text | null (this slab can't be signed),
   blocked(p, slab, look) → text | null, apply(p, slabId, rng, now, ink, look), remove(p, slabId, was) → { slab } | { error }. */
(function (global) {
  'use strict';
  const C = () => global.MosjesSinks.sign;
  const find = (p, id) => ((p && p.slabs) || []).find((s) => s.id === id) || null;
  const price = (ink) => (Object.prototype.hasOwnProperty.call(C().prices, ink || 'silver') ? C().prices[ink || 'silver'] : null);
  const left = (n) => Math.max(0, C().perWeek - (n || 0));
  const isObby = (n) => !!(global.MosjesObbyName && global.MosjesObbyName.is(n));
  const free = (p) => Math.max(0, ((p && p.stats && p.stats.freeSigns) | 0));   // free signatures from a present (js/app/gifts.js)
  const nameOf = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 20);

  /* Where this autograph sits. */
  function spot(rng, now) {
    const at = () => Math.round(rng() * 1000) / 1000;
    return { x: at(), y: at(), r: Math.round((at() * 2 - 1) * 1000) / 1000, at: now };
  }

  function kept(s) {
    if (!s) return 'That slab is not in your vault.';
    if (s.listing) return 'This slab is listed for players. Cancel the listing first.';
    return null;
  }
  const signedAt = (s) => (s.signedBy ? +(s.sign && s.sign.at) || 0 : 0);
  function blocked(p, s, look) {
    const no = kept(s), text = nameOf(look ? look.text : p && p.name);
    if (no) return no;
    if (s.signedBy && (!look || look.was !== signedAt(s))) return 'This slab is already signed.';
    if (!text) return 'You need a name to sign.';
    if (isObby(text)) return 'That name can not be signed.';   // the ObbyHouse autograph is Daggoe's alone
    return null;
  }

  const part = (v) => (typeof v === 'number' && v >= 0 && v <= 1 ? Math.round(v * 1000) / 1000 : .5);

  /* Pay for your name, or use a free signature: then no coins, any pen. In a change of the player (or a market transaction). */
  function apply(p, slabId, rng, now, ink, look) {
    const s = find(p, slabId), why = blocked(p, s, look), cost = price(ink);
    if (cost === null) return { error: 'That is not one of the pens.' };
    if (why) return { error: why };
    if (look && C().fonts.indexOf(look.font) < 0) return { error: 'That is not one of the hands.' };
    const gift = free(p) > 0;
    if (gift) p.stats = Object.assign({}, p.stats, { freeSigns: free(p) - 1 });
    else if (!global.MosjesLedger.change(p, -cost, 'sink:signature', { slab: slabId })) return { error: 'You need ' + cost + ' coins.' };
    s.signedBy = C().player;
    s.sign = Object.assign(look ? { x: part(look.x), y: part(look.y), at: now, name: nameOf(look.text), font: global.MosjesSlabExtras.packHand(look.font, look.size) }
      : Object.assign(spot(rng, now), { name: nameOf(p.name) }), ink === 'gold' ? { ink: 'gold' } : {});
    delete s.undo;   // a buy of this slab is final now
    return { price: gift ? 0 : cost, slab: s };
  }

  /* Take the autograph off, for free. was = its `at`, so a late request never takes off a newer one. */
  function remove(p, slabId, was) {
    const s = find(p, slabId), no = kept(s);
    if (no) return { error: no };
    if (!s.signedBy) return { error: 'This slab is not signed.' };
    if (was !== signedAt(s)) return { error: 'This signature was changed somewhere else. Look again first.' };
    delete s.signedBy;
    delete s.sign;
    delete s.undo;   // a buy of this slab is final now
    return { slab: s };
  }

  global.MosjesSigning = { price, left, free, spot, kept, signedAt, blocked, apply, remove };
})(typeof window !== 'undefined' ? window : globalThis);
