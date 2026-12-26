/* Bench v2 shared Slab Market (Firestore, "friends' honour", Gandalf 3 Dec 2026), part 1: the live mirror.
   One onSnapshot per shared collection keeps a copy in memory, so every friend sees the same prices, listings, deals
   and sales the moment they change ("updates by itself", Gandalf 3 Dec). Screens listen with MosjesFire.onChange(fn).
   Firestore layout: docs/slab-market/SERVER.md. The SDK comes from the cloud save (js/app/cloud/cloud.js: api.fs, api.db). */
(function (global, Save) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const F = { uid: null, world: null, history: {}, stock: [], loose: [], holds: [], open: [], myListings: [], deals: [], me: {}, sales: [], broken: {},
    swapPosts: [], swapIn: [], swapOut: [], swapDown: false, subs: [], ready: null, fns: new Set(), made: new Set(), healed: false };
  const api = () => Save.cloud.api();
  F.api = api;
  F.fs = () => api().fs;
  F.ref = (path) => api().fs.doc(api().db, path);
  F.col = (name) => api().fs.collection(api().db, name);
  /* The market clock: real time + the shared playtest offset (the admin's dev panel moves it for everyone). */
  F.now = () => Date.now() + ((F.world && F.world.offset) || 0);

  /* Config numbers from config/market (admin-only), on top of js/market/config.js: tune without a deploy. */
  const base = JSON.parse(JSON.stringify(global.MosjesMarketConfig));
  function applyConfig(over) {
    const cfg = global.MosjesMarketConfig;
    Object.keys(base).forEach((k) => { cfg[k] = JSON.parse(JSON.stringify(base[k])); });
    const tuned = global.MosjesFinishNames.keys(over || {});   // numbers written under a foil's old name still count
    Object.keys(tuned).forEach((k) => {
      const v = tuned[k];
      cfg[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? Object.assign({}, base[k], v) : v;
    });
  }

  let timer = null;
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (F.afterChange) F.afterChange();
      F.fns.forEach((fn) => { try { fn(); } catch (e) { console.error('[market]', e); } });
    }, 200);
  }
  F.changed = changed;   // for copies kept elsewhere (js/market/supply-fire.js)
  F.onChange = (fn) => { F.fns.add(fn); return () => F.fns.delete(fn); };
  const Clean = () => global.MosjesClean;
  F.named = (o) => { global.MosjesFinishNames.upgrade(o); return o; };
  /* Records about a card taken out of the game stay unseen (js/app/recall.js), and so do broken ones (clean.js, `ok`);
     a sold listing still pays its seller. */
  F.list = (snap, ok) => snap.docs.map((d) => F.named(Object.assign({}, d.data(), { id: d.id })))
    .filter((x) => x.status === 'sold' || (ok(x) && !global.MosjesRecall.about(x)));

  function stop() {
    if (F.dropLive) F.dropLive();
    F.subs.forEach((u) => u());
    Object.assign(F, { subs: [], ready: null, uid: null, world: null, history: {}, stock: [], loose: [], holds: [], open: [], myListings: [], deals: [], me: {}, sales: [], broken: {}, healed: false, swapPosts: [], swapIn: [], swapOut: [], swapDown: false, gotAt: 0 });
    F.made.clear();
  }
  F.shutdown = stop;

  /* Start (or restart for another account) the small copies every screen needs: the world (clock, prices, today's deals),
     the price history, the config, your own listings and Market page, Swap, and what the Weekend Trader holds. Resolves when every
     first snapshot is in. The big ones (every loose card, Market slab, listing, sale and swap) only come on the Market
     screens, or once for a move made elsewhere: js/market/fire-live.js (19 Dec 2026, "read less": the daily quota ran out). */
  F.light = function () {
    const uid = Save.cloud && Save.cloud.uid();
    if (!uid || !api()) return Promise.reject(new Error('Sign in first.'));
    if (F.ready && F.uid === uid) return F.ready;
    if (F.paused && F.uid === uid) F.subs = [];   // back from a pause (js/app/cloud/tab-pause.js): keep what was read
    else stop();
    F.paused = false;
    F.uid = uid;
    const fs = F.fs(), waits = [];
    /* Stopped before its first answer (a pause): it counts as answered, so nobody waits for ever. */
    const sub = (q, apply) => waits.push(new Promise((res, rej) => {
      let first = true;
      const u = fs.onSnapshot(q, (snap) => { apply(snap); if (first) { first = false; res(); } changed(); },
        (e) => { console.error('[market] live copy stopped', e); if (first) { first = false; rej(e); } });
      F.subs.push(() => { u(); if (first) { first = false; res(); } });
    }));
    /* The current deals, fetched by their ids in the world (6 Dec 2026: 5 a day; the newest-12-by-time query lost them
       after admin clock jumps + a Reset, when future-dated old deals filled the window). Re-listens when the ids change. */
    let dealKey = null, dealStop = null;
    F.subs.push(() => { if (dealStop) dealStop(); dealStop = null; });
    const followDeals = () => {
      const ids = ((F.world && F.world.dealIds) || []).slice(0, 30), key = ids.join(',');
      if (key === dealKey) return;
      dealKey = key;
      if (dealStop) { dealStop(); dealStop = null; }
      if (!ids.length) { F.deals = []; return; }
      dealStop = fs.onSnapshot(fs.query(F.col('weeklyDeals'), fs.where(fs.documentId(), 'in', ids)), (snap) => { F.deals = F.list(snap, Clean().slab); changed(); },
        (e) => console.error('[market] deals stopped', e));
    };
    sub(F.ref('market/world'), (s) => { F.world = s.exists() ? Clean().world(s.data()) : null; followDeals(); });
    sub(F.ref('market/history'), (s) => { F.history = F.unpackHistory(s.exists() && s.data().history); });
    sub(F.ref('config/market'), (s) => applyConfig(s.exists() ? s.data() : null));
    sub(fs.query(F.col('listings'), fs.where('seller', '==', uid)), (s) => { F.myListings = F.list(s, Clean().listing); });
    /* The broken numbers (js/market/low-no.js). Never blocks the Market: without them each No. counts as it is printed. */
    waits.push(new Promise((res) => {
      const u = fs.onSnapshot(F.ref('market/broken'), (s) => { F.broken = (s.exists() && s.data().nos) || {}; res(); changed(); },
        (e) => { console.warn('[market] broken numbers not readable', e); res(); });
      F.subs.push(() => { u(); res(); });
    }));
    /* What the Weekend Trader still holds (js/market/ruil-fire.js). Never blocks the Market. */
    waits.push(new Promise((res) => {
      const u = fs.onSnapshot(F.col('weekendHold'), (s) => { F.holds = F.list(s, Clean().hold); res(); changed(); },
        (e) => { console.warn('[market] trader hold not readable', e); F.holds = []; res(); });
      F.subs.push(() => { u(); res(); });
    }));
    /* Swap (js/market/swap-fire.js): what is up, the offers on yours and your own offers. Few documents, so always live.
       Nothing is filtered out: a held slab must always be able to come back. Never blocks the Market. */
    const extra = (q, apply) => waits.push(new Promise((res) => {
      const u = fs.onSnapshot(q, (s) => { apply(s.docs.map((d) => F.named(Object.assign({}, d.data(), { id: d.id })))); res(); changed(); },
        (e) => { console.warn('[market] swap not readable', e); F.swapDown = true; res(); });
      F.subs.push(() => { u(); res(); });
    }));
    extra(F.col('swapPosts'), (l) => { F.swapPosts = l; });
    extra(fs.query(F.col('swapOffers'), fs.where('owner', '==', uid)), (l) => { F.swapIn = l; });
    extra(fs.query(F.col('swapOffers'), fs.where('from', '==', uid)), (l) => { F.swapOut = l; });
    sub(F.ref('marketPlayers/' + uid), (s) => {
      F.me = s.exists() ? F.named(s.data()) : {};
      if (F.me.offers) F.me.offers.list = global.MosjesRecall.records(F.me.offers.list);
    });
    F.ready = Promise.all(waits).catch((e) => { F.ready = null; throw e; });
    return F.ready;
  };
  /* A hidden tab stops listening (js/app/cloud/tab-pause.js); what was read stays, F.start() listens again. */
  F.pause = function () {
    if (F.dropLive) F.dropLive();
    if (!F.subs.length) return;
    F.subs.forEach((u) => u());
    F.subs = [];
    F.ready = null;
    F.paused = true;
  };
  F.start = F.light;   // js/market/fire-live.js: the whole live Market on the Market screens

  global.MosjesFire = F;
})(window, window.MosjesSave);
