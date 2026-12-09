/* Bench v2 Trofeeënkast: putting a reached trophy in your cabinet costs coins (Brons, Zilver, Goud). Placing a higher tier
   later pays that tier's full price. Once placed it stays, also if you sell what earned it.
   Save: p.flex.trophies { id: tier }, p.flex.mos (De Gouden Mos' number, js/app/numbered.js). Pure; place() in a changeMe. */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.trophies;
  const placed = (p, id) => (p && p.flex && p.flex.trophies && p.flex.trophies[id]) || 0;

  function place(p, id, tier) {
    const R = g.MosjesTrophyRules;
    if (!R.ids().includes(id) || ![1, 2, 3].includes(tier)) return { error: 'There is no such trophy.', why: 'unknown' };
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
     next = the tier you would get next: { tier, price, have, need }, null at Goud. */
  function view(p) {
    const R = g.MosjesTrophyRules;
    return R.ids().map((id) => {
      const have = placed(p, id), got = R.reached(p, id);
      const tier = got > have ? got : have + 1;
      return { id, placed: have, reached: got,
        next: tier > 3 ? null : Object.assign({ tier, price: C().price[tier - 1] }, R.progress(p, id, tier)) };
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

  g.MosjesTrophies = { placed, place, view, mosHidden, setMosHidden };
})(typeof window !== 'undefined' ? window : globalThis);
