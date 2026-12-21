/* Bench v2: the shared Market's records are written by other players' browsers, and one broken record must never stop
   anyone's Market or fight (security fixes, 8 Dec 2026). A record the screens could not draw is left unseen; a broken
   part of the shared world is emptied, so the next catch-up fills it again. Nothing else is changed (the database rules
   compare some records byte for byte). Pure. MosjesClean: card(id), slab(x), listing(x), sale(x), loose(x), hold(x),
   world(w), history(h), deck(cards). */
(function (G) {
  'use strict';
  let kinds = null;
  const kindOf = (id) => {
    if (!kinds) kinds = new Map(((G.MOSJES_DECK && G.MOSJES_DECK.cards) || []).map((c) => [c.id, c.kind]));
    return kinds.get(id);
  };
  const card = (id) => !!kindOf(id);
  const map = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const num = (x) => Number.isFinite(x);
  /* A map with its own "toString" or "valueOf" breaks every line that makes text or a number of it. */
  const trap = (x) => !!x && typeof x === 'object' &&
    (Object.prototype.hasOwnProperty.call(x, 'toString') || Object.prototype.hasOwnProperty.call(x, 'valueOf') || Object.values(x).some(trap));
  const TEXTS = ['finish', 'owner', 'ownerName', 'seller', 'sellerName', 'buyer', 'buyerName', 'rival', 'rivalName', 'soldTo', 'soldName'];
  const NUMBERS = ['price', 'at', 'inAt', 'takeAt', 'ends', 't', 'soldAt', 'markup'];
  /* Fields that are there must be what the screens think they are. */
  const sound = (x) => map(x) && !trap(x) &&
    TEXTS.every((k) => x[k] == null || typeof x[k] === 'string') && NUMBERS.every((k) => x[k] == null || num(x[k]));
  /* A card at a grade: a slab on the shelf, in a listing or a deal, or the row of a sale. */
  const slab = (x) => sound(x) && card(x.cardId) && num(x.grade) && x.grade >= 1 && x.grade <= 10;

  /* A raw card for sale (21 Dec, js/market/raw-listing.js): { cardId, copy } with the copy's finish as text. */
  const raw = (c) => map(c) && !trap(c) && card(c.cardId) && map(c.copy) && typeof c.copy.uid === 'string' && (c.copy.finish == null || typeof c.copy.finish === 'string');
  const listing = (x) => sound(x) && num(x.price) && (x.slab != null ? !x.card && slab(x.slab) : raw(x.card));   // no `ends` needed (18 Dec); an old one is ignored
  const sale = (x) => (x.raw === true ? sound(x) && card(x.cardId) : slab(x)) && num(x.t) && num(x.price);
  const loose = (x) => sound(x) && card(x.cardId) && Array.isArray(x.list) && x.list.every(map);
  const hold = (x) => sound(x) && Array.isArray(x.slabs) && x.slabs.every(map);

  const numbers = (m) => {
    const out = {};
    if (map(m)) Object.keys(m).forEach((k) => { if (num(m[k])) out[k] = m[k]; });
    return out;
  };
  /* A document id Firestore will accept in a query. */
  const docId = (s) => typeof s === 'string' && s.length > 0 && s.length <= 100 && s.indexOf('/') < 0;

  function world(w) {
    if (!map(w)) return w;
    const out = Object.assign({}, w), has = (k) => out[k] !== undefined;
    ['heat', 'dayOpen'].forEach((k) => { if (has(k)) out[k] = numbers(out[k]); });
    if (has('dealIds')) out.dealIds = Array.isArray(w.dealIds) ? w.dealIds.filter(docId).slice(0, 30) : [];
    const t = w.trending, p = w.trendPlan;
    if (has('trending')) out.trending = map(t) && !trap(t) && typeof t.friend === 'string' && num(t.starts) && num(t.ends) ? t : null;
    if (has('trendPlan')) out.trendPlan = map(p) && typeof p.week === 'string' ? Object.assign({}, p, { times: Array.isArray(p.times) ? p.times.filter(num) : [] }) : null;
    ['lastTick', 'lastSample', 'offset'].forEach((k) => { if (has(k) && !num(out[k])) out[k] = 0; });
    if (has('cert') && !num(out.cert)) delete out.cert;
    ['dayKey', 'dealsWeek'].forEach((k) => { if (has(k) && typeof out[k] !== 'string') out[k] = null; });
    if (has('npcs') && (!map(out.npcs) || trap(out.npcs) || (out.npcs.packed !== undefined && !map(out.npcs.packed)))) delete out.npcs;
    return out;
  }

  /* The stored price lines, flat per card [t, f, t, f, …] → [[t, f], …]. */
  function history(h) {
    const out = {};
    if (!map(h)) return out;
    Object.keys(h).forEach((k) => {
      const a = Array.isArray(h[k]) ? h[k] : [], line = [];
      for (let i = 0; i + 1 < a.length; i += 2) if (num(a[i]) && num(a[i + 1])) line.push([a[i], a[i + 1]]);
      out[k] = line;
    });
    return out;
  }

  /* A friend's published deck { cardId: copies } that can really be fought: only cards that exist, sensible numbers (a
     billion copies freezes the game) and at least one Mosje (without one, the opening redraw never ends). */
  function deck(cards) {
    if (!map(cards)) return false;
    const ids = Object.keys(cards);
    if (!ids.every((id) => card(id) && Number.isInteger(cards[id]) && cards[id] >= 0 && cards[id] <= 500)) return false;
    return ids.reduce((a, id) => a + cards[id], 0) <= 2000 && ids.some((id) => cards[id] > 0 && kindOf(id) === 'mosje');
  }

  G.MosjesClean = { card, slab, listing, sale, loose, hold, world, history, deck };
})(typeof window !== 'undefined' ? window : globalThis);
