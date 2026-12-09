/* Bench v2 shared Slab Market (Firestore, "friends' honour", Gandalf 3 Dec 2026), part 1: the live mirror.
   One onSnapshot per shared collection keeps a copy in memory, so every friend sees the same prices, listings, deals
   and sales the moment they change ("updates by itself", Gandalf 3 Dec). Screens listen with MosjesFire.onChange(fn).
   Firestore layout: docs/slab-market/SERVER.md. The SDK comes from the cloud save (js/app/cloud/cloud.js: api.fs, api.db). */
(function (global, Save) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const F = { uid: null, world: null, history: {}, stock: [], loose: [], holds: [], open: [], myListings: [], deals: [], me: {}, sales: [],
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

  function stop() {
    F.subs.forEach((u) => u());
    Object.assign(F, { subs: [], ready: null, uid: null, world: null, history: {}, stock: [], loose: [], holds: [], open: [], myListings: [], deals: [], me: {}, sales: [], healed: false, swapPosts: [], swapIn: [], swapOut: [], swapDown: false });
    F.made.clear();
  }
  F.shutdown = stop;

  /* Start (or restart for another account) the live copies. Resolves when every first snapshot is in. */
  F.start = function () {
    const uid = Save.cloud && Save.cloud.uid();
    if (!uid || !api()) return Promise.reject(new Error('Sign in first.'));
    if (F.ready && F.uid === uid) return F.ready;
    stop();
    F.uid = uid;
    const fs = F.fs(), waits = [];
    const named = (o) => { global.MosjesFinishNames.upgrade(o); return o; };
    /* Records about a card taken out of the game stay unseen (js/app/recall.js), and so do broken ones (clean.js, `ok`);
       a sold listing still pays its seller. */
    const list = (snap, ok) => snap.docs.map((d) => named(Object.assign({}, d.data(), { id: d.id })))
      .filter((x) => x.status === 'sold' || (ok(x) && !global.MosjesRecall.about(x)));
    const Clean = global.MosjesClean;
    const sub = (q, apply) => waits.push(new Promise((res, rej) => {
      let first = true;
      F.subs.push(fs.onSnapshot(q, (snap) => { apply(snap); if (first) { first = false; res(); } changed(); },
        (e) => { console.error('[market] live copy stopped', e); if (first) { first = false; rej(e); } }));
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
      dealStop = fs.onSnapshot(fs.query(F.col('weeklyDeals'), fs.where(fs.documentId(), 'in', ids)), (snap) => { F.deals = list(snap, Clean.slab); changed(); },
        (e) => console.error('[market] deals stopped', e));
    };
    sub(F.ref('market/world'), (s) => { F.world = s.exists() ? Clean.world(s.data()) : null; followDeals(); });
    sub(F.ref('market/history'), (s) => { F.history = F.unpackHistory(s.exists() && s.data().history); });
    sub(F.ref('config/market'), (s) => applyConfig(s.exists() ? s.data() : null));
    sub(fs.query(F.col('listings'), fs.where('status', '==', 'open')), (s) => { F.open = list(s, Clean.listing); });
    sub(fs.query(F.col('listings'), fs.where('seller', '==', uid)), (s) => { F.myListings = list(s, Clean.listing); });
    sub(F.col('stock'), (s) => { F.stock = list(s, Clean.slab); });
    /* Loose cards (js/market/loose.js). Never blocks the Market: rules without them just leave this part empty. */
    waits.push(new Promise((res) => {
      F.subs.push(fs.onSnapshot(F.col('loose'), (s) => { F.loose = list(s, Clean.loose); res(); changed(); },
        (e) => { console.warn('[market] loose cards not readable', e); F.loose = []; res(); }));
    }));
    /* What the Weekend Trader still holds (js/market/ruil-fire.js). Never blocks the Market either. */
    waits.push(new Promise((res) => {
      F.subs.push(fs.onSnapshot(F.col('weekendHold'), (s) => { F.holds = list(s, Clean.hold); res(); changed(); },
        (e) => { console.warn('[market] trader hold not readable', e); F.holds = []; res(); }));
    }));
    /* Swap (js/market/swap-fire.js): what is up, the offers on yours and your own offers. Nothing is filtered out: a
       held slab must always be able to come back. Never blocks the Market: rules without it just leave Swap closed. */
    const extra = (q, apply) => waits.push(new Promise((res) => {
      F.subs.push(fs.onSnapshot(q, (s) => { apply(s.docs.map((d) => named(Object.assign({}, d.data(), { id: d.id })))); res(); changed(); },
        (e) => { console.warn('[market] swap not readable', e); F.swapDown = true; res(); }));
    }));
    extra(F.col('swapPosts'), (l) => { F.swapPosts = l; });
    extra(fs.query(F.col('swapOffers'), fs.where('owner', '==', uid)), (l) => { F.swapIn = l; });
    extra(fs.query(F.col('swapOffers'), fs.where('from', '==', uid)), (l) => { F.swapOut = l; });
    sub(F.ref('marketPlayers/' + uid), (s) => {
      F.me = s.exists() ? named(s.data()) : {};
      if (F.me.offers) F.me.offers.list = global.MosjesRecall.records(F.me.offers.list);
    });
    sub(fs.query(F.col('sales'), fs.orderBy('t', 'desc'), fs.limit(C().salesKept)), (s) => { F.sales = list(s, Clean.sale); });
    F.ready = Promise.all(waits).catch((e) => { F.ready = null; throw e; });
    return F.ready;
  };

  global.MosjesFire = F;
})(window, window.MosjesSave);
