/* Bench v2 Trofeeënkast: putting a reached trophy in your cabinet costs coins (Brons, Zilver, Goud, and Platina for a set or the casino). Placing a higher tier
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
    if (chosen(p)) setShown(p, id, true);   // you just paid for it: on your card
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

  /* Which trophies are on your Profile card, for you and for friends (Gandalf, 24 Dec 2026: "i wanna enable/disable trophies").
     Until you choose: your ROOM highest tiers. Your own choice has no limit, up to every trophy you have (Gandalf, 26 Dec:
     "player wants to show ALL trophies"). It is p.stats.trophiesOn, a list of ids (the save rules let stats hold anything;
     p.flex takes no new keys). */
  const ROOM = 8;
  const chosen = (p) => !!(p && p.stats && Array.isArray(p.stats.trophiesOn));
  function shown(p) {
    const have = g.MosjesTrophyRules.ids().filter((id) => placed(p, id));
    if (!chosen(p)) {
      const best = have.slice().sort((a, b) => placed(p, b) - placed(p, a)).slice(0, ROOM);
      return have.filter((id) => best.includes(id));
    }
    const on = p.stats.trophiesOn.map((id) => RENAMED[id] || id);
    return have.filter((id) => on.includes(id));
  }
  /* → false when it can't: not yours. */
  function setShown(p, id, on) {
    const now = shown(p), is = now.includes(id);
    if (!placed(p, id)) return false;
    p.stats = Object.assign({}, p.stats, { trophiesOn: on ? (is ? now : now.concat(id)) : now.filter((x) => x !== id) });
    return true;
  }
  /* Every trophy you have at once; off = no choice any more, so your highest tiers again. */
  const owned = (p) => g.MosjesTrophyRules.ids().filter((id) => placed(p, id));
  const allShown = (p) => shown(p).length === owned(p).length;
  function setAll(p, on) {
    p.stats = Object.assign({}, p.stats);
    if (on) p.stats.trophiesOn = owned(p); else delete p.stats.trophiesOn;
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

  g.MosjesTrophies = { placed, place, view, ROOM, chosen, shown, setShown, owned, allShown, setAll, mosHidden, setMosHidden, fold, upgrade, renamed: RENAMED };
})(typeof window !== 'undefined' ? window : globalThis);
