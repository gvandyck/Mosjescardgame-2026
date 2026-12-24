/* Bench v2: the things you get with coins and keep or rent: Vitrine slots (phase 3), sleeves and playmats (phase 6),
   profile pictures and their foil frames (phase 8). One door for all of them; numbers in js/app/sinks-config.js. Nothing here sells back.
   Save: p.flex.own { id: 1 | { no } }, p.flex.rent (js/app/rent.js), p.flex.wear { sleeve, mat, pic, frame }.
   Pure: ctx = { level, now } comes from the caller (the level from MosjesLevel.of(p)); call get/equip in a changeMe. */
(function (g) {
  'use strict';
  const S = () => g.MosjesSinks.flex;
  const BASE_SLOTS = 3;
  const WEARABLE = ['sleeve', 'mat', 'pic', 'frame'];

  /* Every playmat is a profile picture too (Gandalf, 24 Dec 2026): 'pic-mat-daken' is yours for as long as 'mat-daken' is.
     Nothing is saved or sold for it; only wear.pic names it. matOf(id) → its playmat, or '' for any other id. */
  function matOf(id) {
    const m = /^pic-mat-/.test(id) ? String(id).slice(4) : '';
    return m && (S().items[m] || {}).kind === 'mat' ? m : '';
  }

  /* An item of the shop, a playmat's picture, or a limited picture drop (bought through js/app/numbered.js, not here). */
  function item(id) {
    const x = S().items[id], m = matOf(id);
    if (x) return Object.assign({ id }, x);
    if (m) return { id, kind: 'pic', name: S().items[m].name, mat: m };
    const d = S().drops.find((y) => y.id === id);
    return d ? Object.assign({ kind: 'pic', drop: true }, d) : null;
  }
  const items = (kind) => Object.keys(S().items).map(item).filter((x) => !kind || x.kind === kind);

  const owns = (p, id) => !!(p && p.flex && p.flex.own && p.flex.own[id]);
  const rented = (p, id) => !!(p && p.flex && p.flex.rent && p.flex.rent[id]);
  const has = (p, id) => { const src = matOf(id) || id; return owns(p, src) || rented(p, src); };
  /* The playmat pictures this player can wear now. */
  const matPics = (p) => items('mat').filter((x) => has(p, x.id) && ready(x.id)).map((x) => item('pic-' + x.id));
  const rentPrice = (id) => { const x = item(id); return (x && x.rent) || null; };
  /* A playmat is worn only once its art file is there (MosjesPics.matReady, chat B). Its picture waits for the same art. Everything else is
     always ready. */
  const ready = (id) => { const x = item(matOf(id) || id); return !x || x.kind !== 'mat' || !!(g.MosjesPics && g.MosjesPics.matReady && g.MosjesPics.matReady(x.id)); };

  /* This week's "Uitgelicht" item (Monday to Monday, Amsterdam), or null. */
  function featured(now) {
    const list = S().featured, T = g.MosjesMarketTime;
    if (!list.length) return null;
    const weeks = Math.round((T.weekStart(now) - T.weekStart(Date.UTC(2026, 11, 7, 12))) / (7 * T.DAY));
    return list[((weeks % list.length) + list.length) % list.length];
  }

  /* Why you can't get it now: 'owned' | 'mat' | 'reward' | 'level' | 'needs' | 'week' | 'drop', or null. */
  function blocked(p, x, ctx) {
    if (has(p, x.id)) return 'owned';
    if (x.drop) return 'drop';
    if (x.mat) return 'mat';
    if (x.reward) return 'reward';
    if (x.minLevel && !((ctx.level || 0) >= x.minLevel)) return 'level';
    if (x.needs && !has(p, x.needs)) return 'needs';
    if (S().featured.includes(x.id) && featured(ctx.now) !== x.id) return 'week';
    return null;
  }
  const WHY = { owned: 'You already have this.', mat: 'This one comes with its playmat.', reward: 'You get this with your level. It is not for sale.',
    level: 'Your level is too low for this.', needs: 'Get the one before it first.',
    week: 'Only in the week it is Uitgelicht.', drop: 'This one is numbered.' };

  /* Buy it, or pay the first week of rent. { ok } or { error, why }. */
  function get(p, id, ctx) {
    const x = item(id);
    if (!x) return { error: 'That is not for sale.', why: 'unknown' };
    const why = blocked(p, x, ctx);
    if (why) return { error: WHY[why], why };
    if (x.rent) return g.MosjesRent.start(p, id, x.rent, ctx.now);
    if (!g.MosjesLedger || !g.MosjesLedger.change(p, -x.price, S().reasons[x.kind], { item: id })) {
      return { error: 'You need ' + x.price + ' coins.', why: 'coins' };
    }
    p.flex = p.flex || {};
    p.flex.own = Object.assign({}, p.flex.own, { [id]: 1 });
    return { ok: true };
  }

  /* For the screens: one item as it stands for this player. */
  function state(p, id, ctx) {
    const x = item(id);
    if (!x) return null;
    const why = blocked(p, x, ctx);
    return Object.assign(x, { owned: x.mat ? has(p, id) : owns(p, id), rented: rented(p, id), blocked: why === 'owned' ? null : why,
      featured: featured(ctx.now) === id, afford: p.coins >= (x.rent || x.price), worn: worn(p)[x.kind] === id, ready: ready(id) });
  }

  /* Wear one you have ('' = the free default). Switching is free. A playmat with no art yet cannot be worn. */
  function equip(p, kind, id) {
    if (!WEARABLE.includes(kind)) return false;
    if (id && (!has(p, id) || (item(id) || {}).kind !== kind || !ready(id))) return false;
    p.flex = p.flex || {};
    p.flex.wear = Object.assign({}, p.flex.wear);
    if (id) p.flex.wear[kind] = id; else delete p.flex.wear[kind];
    return true;
  }

  /* What you wear now: '' = the default. */
  function worn(p) {
    const w = (p && p.flex && p.flex.wear) || {}, out = {};
    WEARABLE.forEach((k) => { out[k] = w[k] && has(p, w[k]) && ready(w[k]) ? w[k] : ''; });
    return out;
  }

  /* How many slabs your Vitrine holds: 3, 6, 9 or 12. */
  const slots = (p) => items('vitrine').reduce((n, x) => (has(p, x.id) ? Math.max(n, x.slots) : n), BASE_SLOTS);

  /* A reward (level track, js/app/level-track-config.js): given free, once, into p.flex.own. No ledger line: no coins move.
     p.flex.granted marks it as given, so the Gym refund (below) never pays for it. false when you already have it. */
  function grant(p, id) {
    const x = item(id);
    if (!x || x.drop || has(p, id)) return false;
    p.flex = p.flex || {};
    p.flex.own = Object.assign({}, p.flex.own, { [id]: 1 });
    p.flex.granted = Object.assign({}, p.flex.granted, { [id]: true });
    return true;
  }

  /* Coins back for a bought item once you reach its level (sinks-config flex.refunds; Gym: 10.000 at level 17). Only bought ones:
     not granted, and once. refundsDue → [{ id, coins }] for this player now; refund() pays them (inside a Save.changeMe). */
  function refundsDue(p, level) {
    const flex = (p && p.flex) || {}, done = flex.refunded || {}, granted = flex.granted || {};
    return Object.keys(S().refunds || {}).filter((id) => {
      const r = S().refunds[id];
      return owns(p, id) && !granted[id] && !done[id] && (level || 0) >= r.level;
    }).map((id) => ({ id, coins: S().refunds[id].coins }));
  }
  function refund(p, level) {
    const due = refundsDue(p, level);
    due.forEach(({ id, coins }) => {
      if (!g.MosjesLedger || !g.MosjesLedger.change(p, coins, S().reasons.mat, { item: id, refund: true })) return;
      p.flex.refunded = Object.assign({}, p.flex.refunded, { [id]: true });
    });
    return due;
  }

  g.MosjesFlexShop = { item, items, matPics, owns, rented, has, rentPrice, featured, state, get, equip, worn, slots, grant, refundsDue, refund };
})(typeof window !== 'undefined' ? window : globalThis);
