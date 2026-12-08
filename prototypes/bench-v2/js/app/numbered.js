/* Bench v2: things numbered in order of buying, one per player: De Gouden Mos ("No. 3") and the limited picture drops
   ("No. 3 of 10"). The list of buyers is shared (js/app/numbered-store.js); this is the rule. Pure.
   Save: p.flex.mos = no, or p.flex.own[dropId] = { no }. */
(function (g) {
  'use strict';
  const S = () => g.MosjesSinks.flex;

  function def(key) {
    if (key === S().mos.key) return Object.assign({}, S().mos);
    const d = S().drops.find((x) => x.id === key);
    return d ? Object.assign({ key, reason: 'sink:picture', drop: true }, d) : null;
  }

  /* Why this player can't buy one now, or null. list = the buyers so far, in order. */
  function blocked(list, uid, d, now) {
    if (!d) return 'That is not for sale.';
    if (d.drop && !(now >= d.from && now < d.until)) return 'This drop is not on sale now.';
    if (list.includes(uid)) return 'You have this one already.';
    if (list.length >= d.max) return 'Sold out.';
    return null;
  }

  /* Pay and take the next number. Returns { no, list } or { error }. */
  function claim(p, list, uid, key, now) {
    const d = def(key), why = blocked(list, uid, d, now);
    if (why) return { error: why };
    if (!g.MosjesLedger || !g.MosjesLedger.change(p, -d.price, d.reason, { item: key })) return { error: 'You need ' + d.price + ' coins.' };
    const no = list.length + 1;
    p.flex = p.flex || {};
    if (d.drop) p.flex.own = Object.assign({}, p.flex.own, { [key]: { no } });
    else p.flex.mos = no;
    return { no, list: list.concat(uid) };
  }

  g.MosjesNumbered = { def, blocked, claim };
})(typeof window !== 'undefined' ? window : globalThis);
