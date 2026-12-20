/* Bench v2 Trofeeënkast: putting a reached trophy in your cabinet costs coins (Brons, Zilver, Goud, and Platina for a set). Placing a higher tier
   later pays that tier's full price. Once placed it stays, also if you sell what earned it.
   Save: p.flex.trophies { id: tier }, p.flex.mos (De Gouden Mos' number, js/app/numbered.js). Pure; place() in a changeMe. */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.trophies;
  const placed = (p, id) => (p && p.flex && p.flex.trophies && p.flex.trophies[id]) || 0;

  function place(p, id, tier) {
    const R = g.MosjesTrophyRules;
    if (!R.ids().includes(id) || !(Number.isInteger(tier) && tier >= 1 && tier <= R.top(id))) return { error: 'There is no such trophy.', why: 'unknown' };
    if (tier <= placed(p, id)) return { error: 'It is in your cabinet already.', why: 'placed' };
    if (tier > R.reached(p, id)) return { error: 'You have not earned this yet.', why: 'locked' };
    const price = C().price[tier - 1];
    if (!g.MosjesLedger || !g.MosjesLedger.change(p, -price, 'sink:trophy', { trophy: id, tier })) {
      return { error: 'You need ' + price + ' coins.', why: 'coins' };
    }
    p.flex = p.flex || {};
    p.flex.trophies = Object.assign({}, p.flex.trophies, { [id]: tier });
    return { ok: true, price };
  }

  /* For your own profile: every trophy. placed < reached = the empty outline you can fill (friends don't see those).
     next = the tier you would get next: { tier, price, have, need }, null at the top tier. */
  function view(p) {
    const R = g.MosjesTrophyRules;
    return R.ids().map((id) => {
      const have = placed(p, id), got = R.reached(p, id);
      const tier = got > have ? got : have + 1;
      return { id, placed: have, reached: got,
        next: tier > R.top(id) ? null : Object.assign({ tier, price: C().price[tier - 1] }, R.progress(p, id, tier)) };
    });
  }

  /* Hiding De Gouden Mos (9 Dec 2026): a private flag in the trophies map (the database rules bound that map only by size, and
     the public copy in flex-share.js drops it). Not hidden is the default; nothing is stored until you choose. */
  const HIDE = 'hideMos';
  const mosHidden = (p) => !!(p && p.flex && p.flex.trophies && p.flex.trophies[HIDE]);
  function setMosHidden(p, on) {
    p.flex = p.flex || {};
    const t = Object.assign({}, p.flex.trophies);
    if (on) t[HIDE] = 1; else delete t[HIDE];
    p.flex.trophies = t;
  }

  /* A set trophy that became part of another (18 Dec 2026: Martin and West are one friend, the West set). A placed old one
     moves to the new id at its tier; with both placed the higher tier stays. Nothing is refunded or charged.
     fold(map) → a new map; upgrade(p) on load, true = changed. firestore.rules keep allowing the old ids for old data. */
  const RENAMED = { 'set-martin': 'set-west' };
  function fold(t) {
    const out = Object.assign({}, t);
    Object.keys(RENAMED).forEach((old) => {
      if (!(old in out)) return;
      const to = RENAMED[old], tier = Math.max(+out[old] || 0, +out[to] || 0);
      delete out[old];
      if ([1, 2, 3, 4].includes(tier)) out[to] = tier;
    });
    return out;
  }
  function upgrade(p) {
    const t = p && p.flex && p.flex.trophies;
    if (!t || !Object.keys(RENAMED).some((old) => old in t)) return false;
    p.flex.trophies = fold(t);
    return true;
  }

  g.MosjesTrophies = { placed, place, view, mosHidden, setMosHidden, fold, upgrade, renamed: RENAMED };
})(typeof window !== 'undefined' ? window : globalThis);
