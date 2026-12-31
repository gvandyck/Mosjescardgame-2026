/* Bench v2 Vitrine: the Profile showcase with 3, 6, 9, 12 or 16 slots (js/app/flex-shop.js slots).
   Which slabs: the ones you picked (slabVault.profile, by place, '' = an empty place), else your most valuable. Picks beyond your slots are kept
   (rented slots that lapsed fill up again when you rent them again). Pure; toggle() in a changeMe. */
(function (g) {
  'use strict';
  /* Cards that are still in the game (like the Profile). */
  const mine = (p) => ((p && p.slabs) || []).filter((s) => !g.MosjesEngine || g.MosjesEngine.def(s.cardId));
  /* Your picks by place: the slab's id, '' = a place you left empty (Gandalf, 31 Dec 2026: "Aad at the right spot, middle
     empty"). Once you left a place empty, a slab that is gone leaves its place empty too, so nothing else moves. */
  function places(p) {
    const l = (p && p.slabVault && p.slabVault.profile) || [], here = (id) => mine(p).some((s) => s.id === id);
    const out = l.includes('') ? l.map((id) => (here(id) ? id : '')) : l.filter(here);
    return out.some(Boolean) ? out : [];
  }
  const picks = (p) => places(p).filter(Boolean);
  const trim = (l) => { const o = l.slice(); while (o.length && !o[o.length - 1]) o.pop(); return o; };

  /* The slabs shown, by place; null = an empty place (never at the end). worth(slab) → coins. */
  function list(p, worth) {
    const n = g.MosjesFlexShop.slots(p), ids = places(p);
    if (ids.length) return trim(ids.slice(0, n)).map((id) => mine(p).find((s) => s.id === id) || null);
    return mine(p).map((s) => ({ s, v: worth(s) })).sort((a, b) => b.v - a.v).slice(0, n).map((x) => x.s);
  }

  /* first = your places, kept = picks beyond your slots: those stay behind them. */
  function save(p, first, kept) {
    const n = g.MosjesFlexShop.slots(p), k = kept.filter((id) => id && !first.includes(id));
    const l = k.length ? Array.from({ length: n }, (_, i) => first[i] || '').concat(k) : trim(first);
    p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault, { profile: l });
  }

  /* Pick or unpick a slab. Unpicked, its place stays empty; a new pick takes the first empty place, or place `to` (a slab
     that already lies somewhere moves there). When the Vitrine is full a new pick replaces the last one shown. */
  function toggle(p, id, to) {
    if (!mine(p).some((s) => s.id === id)) return false;
    const n = g.MosjesFlexShop.slots(p), all = places(p), l = Array.from({ length: n }, (_, i) => all[i] || '');
    const at = l.indexOf(id), aim = to >= 0 && to < n;
    if (at >= 0) l[at] = '';
    if (at < 0 || aim) l[aim ? to : l.includes('') ? l.indexOf('') : n - 1] = id;
    save(p, l, all.slice(n));
    return true;
  }

  /* Your picks become these slabs, in these places (dragged in the picker); '' = empty. */
  function arrange(p, ids) {
    const n = g.MosjesFlexShop.slots(p), l = ids.filter((id, i) => !id || (ids.indexOf(id) === i && mine(p).some((s) => s.id === id))).slice(0, n);
    save(p, l, places(p).slice(n));
  }

  g.MosjesVitrine = { picks, list, toggle, arrange };
})(typeof window !== 'undefined' ? window : globalThis);
