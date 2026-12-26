/* Bench v2: the things you get with coins and keep or rent: Vitrine slots (phase 3), sleeves and playmats (phase 6),
   profile pictures and their foil frames (phase 8). One door for all of them; numbers in js/app/sinks-config.js. Nothing here sells back.
   Save: p.flex.own { id: 1 | { no } }, p.flex.rent (js/app/rent.js), p.flex.wear { sleeve, mat, pic, frame }.
   Pure: ctx = { level, now } comes from the caller (the level from MosjesLevel.of(p)); call get/equip in a changeMe. */
(function (g) {
  'use strict';
  const S = () => g.MosjesSinks.flex;
  const BASE_SLOTS = 3;
  const WEARABLE = ['sleeve', 'mat', 'pic', 'frame'];

  /* Every playmat is a profile picture and a Profile banner too (Gandalf, 24 Dec 2026): 'pic-mat-daken' and 'ban-mat-daken' are
     yours for as long as 'mat-daken' is. Nothing is saved or sold for them; only wear.pic and stats.banner name them.
     matOf(id) → its playmat, or '' for any other id. */
  function matOf(id) {
    const m = /^(pic|ban)-mat-/.test(id) ? String(id).slice(4) : '';
    return m && (S().items[m] || {}).kind === 'mat' ? m : '';
  }

  /* An item of the shop, a playmat's picture, or a limited picture drop (bought through js/app/numbered.js, not here). */
  function item(id) {
    const x = S().items[id], m = matOf(id);
    if (x) return Object.assign({ id }, x);
    if (m) return { id, kind: /^ban-/.test(id) ? 'banner' : 'pic', name: S().items[m].name, mat: m };
    const d = S().drops.find((y) => y.id === id);
    return d ? Object.assign({ kind: 'pic', drop: true }, d) : null;
  }
  const items = (kind) => Object.keys(S().items).map(item).filter((x) => !kind || x.kind === kind);

  const owns = (p, id) => !!(p && p.flex && p.flex.own && p.flex.own[id]);
  const rented = (p, id) => !!(p && p.flex && p.flex.rent && p.flex.rent[id]);
  /* A thing that left the game (Het Podium, 26 Dec 2026) may still be in a save: nobody has it any more, and the save stays as it is. */
  const has = (p, id) => { const src = matOf(id) || id; return !!item(src) && (owns(p, src) || rented(p, src)); };
  /* The playmat pictures this player can wear now; and every banner, also the ones they don't have yet (Gandalf, 26 Dec 2026). */
  const matPics = (p) => items('mat').filter((x) => has(p, x.id) && ready(x.id)).map((x) => item('pic-' + x.id));
  const banners = () => items('mat').filter((x) => ready(x.id)).map((x) => item('ban-' + x.id));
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
    if (has(p, x.id) && !(x.price && rented(p, x.id) && !owns(p, x.id))) return 'owned';   // rented from before it was for sale: you may buy it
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
    if (rented(p, id)) delete p.flex.rent[id];
    return { ok: true };
  }

  /* For the screens: one item as it stands for this player. */
  function state(p, id, ctx) {
    const x = item(id);
    if (!x) return null;
    const why = blocked(p, x, ctx);
    return Object.assign(x, { owned: x.mat ? has(p, id) : owns(p, id), rented: rented(p, id), blocked: why === 'owned' ? null : why,
      featured: featured(ctx.now) === id, afford: p.coins >= (x.rent || x.price), worn: (x.kind === 'banner' ? banner(p) : x.kind === 'case' ? caseLook(p) : worn(p)[x.kind]) === id, ready: ready(id) });
  }

  /* Wear one you have ('' = the free default). Switching is free. A playmat with no art yet cannot be worn. */
  function equip(p, kind, id) {
    if (kind === 'case') return setCase(p, id);
    if (kind === 'banner') return setBanner(p, id);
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

  /* The banner behind your name on your Profile: a playmat you have, or '' = the playmat you use in battle. The database rules
     allow no new key in flex.wear, so the choice is in p.stats.banner (a free map, like hidePrices). It is not in worn(): that
     goes into decks and matches, which know no banner. bannerMat(p) → the playmat to draw, or ''. */
  const banner = (p) => {
    const id = 'ban-' + ((p && p.stats && p.stats.banner) || ''), m = matOf(id);
    return m && has(p, m) && ready(m) ? id : '';
  };
  function setBanner(p, id) {
    if (id && ((item(id) || {}).kind !== 'banner' || !has(p, id) || !ready(id))) return false;
    p.stats = Object.assign({}, p.stats);
    if (id) p.stats.banner = matOf(id); else delete p.stats.banner;
    return true;
  }
  const bannerMat = (p) => matOf(banner(p)) || worn(p).mat;

  /* The look of your display case ('' = the black one). In p.stats.case, for the same reason as the banner. */
  const caseLook = (p) => { const id = (p && p.stats && p.stats.case) || ''; return id && has(p, id) && (item(id) || {}).kind === 'case' ? id : ''; };
  function setCase(p, id) {
    if (id && ((item(id) || {}).kind !== 'case' || !has(p, id))) return false;
    p.stats = Object.assign({}, p.stats);
    if (id) p.stats.case = id; else delete p.stats.case;
    return true;
  }

  /* Where slabs 10-12 lie: a 4th row below (true) or a 4th column on the right (Gandalf, 26 Dec 2026). You choose when you buy
     them; moving them later costs flex.caseMove. With 16 (4 × 4) there is nothing to move. In p.stats.caseRow, for the same reason as the banner. */
  const caseRow = (p) => !!(p && p.stats && p.stats.caseRow);
  function setCaseRow(p, row) {
    p.stats = Object.assign({}, p.stats);
    if (row) p.stats.caseRow = true; else delete p.stats.caseRow;
  }
  function moveCase(p, row) {
    if (!owns(p, 'vitrine-12') || owns(p, 'vitrine-16') || caseRow(p) === !!row) return { error: 'They are already there.', why: 'same' };
    const price = S().caseMove;
    if (!g.MosjesLedger || !g.MosjesLedger.change(p, -price, S().reasons.vitrine, { item: 'case-move' })) return { error: 'You need ' + price + ' coins.', why: 'coins' };
    setCaseRow(p, row);
    return { ok: true };
  }

  /* How many slabs your Vitrine holds: 3, 6, 9, 12 or 16. */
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

  g.MosjesFlexShop = { item, items, matPics, banners, banner, bannerMat, caseLook, owns, rented, has, rentPrice, featured, state, get, equip, worn, slots, grant, refundsDue, refund, caseRow, setCaseRow, moveCase };
})(typeof window !== 'undefined' ? window : globalThis);
