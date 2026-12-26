/* Bench v2 Vitrine: the Profile showcase with 3, 6, 9, 12 or 16 slots (js/app/flex-shop.js slots).
   Which slabs: the ones you picked (slabVault.profile, in order), else your most valuable. Picks beyond your slots are kept
   (rented slots that lapsed fill up again when you rent them again). Pure; toggle() in a changeMe. */
(function (g) {
  'use strict';
  /* Cards that are still in the game (like the Profile). */
  const mine = (p) => ((p && p.slabs) || []).filter((s) => !g.MosjesEngine || g.MosjesEngine.def(s.cardId));
  const picks = (p) => ((p && p.slabVault && p.slabVault.profile) || []).filter((id) => mine(p).some((s) => s.id === id));

  /* The slabs shown, in order. worth(slab) → coins. */
  function list(p, worth) {
    const n = g.MosjesFlexShop.slots(p), ids = picks(p);
    if (ids.length) return ids.slice(0, n).map((id) => mine(p).find((s) => s.id === id));
    return mine(p).map((s) => ({ s, v: worth(s) })).sort((a, b) => b.v - a.v).slice(0, n).map((x) => x.s);
  }

  /* Pick or unpick a slab. When the Vitrine is full a new pick replaces the last one shown. */
  function toggle(p, id) {
    if (!mine(p).some((s) => s.id === id)) return false;
    const n = g.MosjesFlexShop.slots(p), l = picks(p);
    const next = l.includes(id) ? l.filter((x) => x !== id)
      : l.length < n ? l.concat(id)
        : l.slice(0, n - 1).concat(id, l.slice(n));
    p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault, { profile: next });
    return true;
  }

  /* Your picks become these slabs, in this order (dragged in the picker). Picks beyond your slots stay behind them. */
  function arrange(p, ids) {
    const n = g.MosjesFlexShop.slots(p), l = ids.filter((id, i) => ids.indexOf(id) === i && mine(p).some((s) => s.id === id)).slice(0, n);
    const kept = picks(p).slice(n).filter((id) => !l.includes(id));
    p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault, { profile: l.concat(kept) });
  }

  g.MosjesVitrine = { picks, list, toggle, arrange };
})(typeof window !== 'undefined' ? window : globalThis);
