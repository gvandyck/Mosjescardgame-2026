/* Bench v2: "Track" a card (Gandalf, 7 Dec 2026); players know it as "Hunting for" since 31 Dec (js/app/hunt-ui.js). What you track, and how many of those are for sale now.
   Online: benchTracks/{uid} = { cards: { cardId: { slabs, loose, off } }, mine: [loose copy uids you sold] }, only you read
   or write it (firestore.rules); the push sender (tools/push/send.cjs) reads it too. ?local: this device.
   Screens: js/app/track-ui.js. Matching: js/market/track-match.js. */
(function (global, Save, Shell) {
  'use strict';
  const MAX = 50, MINE = 300;   // cards you can track; own sold copies remembered (firestore.rules says the same)
  const Match = global.MosjesTrackMatch;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const blank = () => ({ cards: {}, mine: [] });
  let doc = blank(), owner = null, unwatch = null, ready = null, found = {};
  const listeners = new Set();
  const cloud = () => Save.mode === 'cloud';
  const api = () => Save.cloud.api();
  const uid = () => (cloud() ? Save.cloud.uid() : (Save.current() || {}).id) || null;
  const key = (id) => 'mosjes.track.' + id;
  const shaped = (d) => ({ cards: (d && d.cards) || {}, mine: (d && d.mine) || [] });
  const tell = () => listeners.forEach((fn) => { try { fn(); } catch (e) { console.error('[track]', e); } });

  /* Load this player's tracks (again when another account signs in). */
  function load() {
    const id = Save.current() ? uid() : null;
    if (id === owner && ready) return ready;
    if (unwatch) { unwatch(); unwatch = null; }
    owner = id; doc = blank(); found = {};
    if (!id) { ready = null; return Promise.resolve(); }
    if (!cloud()) {
      try { doc = shaped(JSON.parse(global.localStorage.getItem(key(id)) || 'null')); } catch (e) { doc = blank(); }
      ready = Promise.resolve();
      return ready;
    }
    ready = new Promise((done) => {
      unwatch = api().fs.onSnapshot(api().fs.doc(api().db, 'benchTracks/' + id), (s) => {
        doc = shaped(s.exists() ? s.data() : null);
        done();
        refresh();
      }, (e) => { console.warn('[track] not readable', e && e.code); done(); });
    });
    return ready;
  }
  function store() {
    if (!owner) return Promise.resolve();
    if (!cloud()) { try { global.localStorage.setItem(key(owner), JSON.stringify(doc)); } catch (e) { /* private mode */ } return Promise.resolve(); }
    return api().fs.setDoc(api().fs.doc(api().db, 'benchTracks/' + owner), clone(doc)).catch((e) => console.error('[track] not saved', e && e.code));
  }

  const get = (cardId) => doc.cards[cardId] || null;
  const list = () => Object.keys(doc.cards);
  const shape = (track) => ({ slabs: track.slabs !== false, loose: track.loose !== false, off: (track.off || []).slice() });
  /* Track a card with these choices, or stop (track = null). Returns false when the list is full. */
  async function set(cardId, track) {
    await load();
    if (track && !doc.cards[cardId] && list().length >= MAX) return false;
    if (track) doc.cards[cardId] = shape(track);
    else { delete doc.cards[cardId]; delete found[cardId]; }
    store();   // not awaited: offline, the write waits for the connection
    refresh();
    return true;
  }

  /* Several at once, one write: { cardId: track or null }. Cards past MAX are left out. */
  async function setMany(changes) {
    await load();
    const all = Object.keys(changes);
    if (!all.length) return;
    all.filter((id) => !changes[id]).forEach((id) => { delete doc.cards[id]; delete found[id]; });
    all.filter((id) => changes[id] && (doc.cards[id] || list().length < MAX)).forEach((id) => { doc.cards[id] = shape(changes[id]); });
    store();
    tell();
    refresh();
  }

  /* The Weekend Trader while he is in town. His requests are read once a visit; what you did is in your save. */
  let town = null;
  async function visit(M, now) {
    const R = global.MosjesRuil;
    if (!R || !M.ruilVisit || !R.hours(now).open) return null;
    const week = R.hours(now).week;
    if (!town || town.week !== week) {
      const v = await M.ruilVisit();
      if (v.error || !v.open) return null;
      town = { week: v.week, requests: v.requests };
    }
    return { week, requests: town.requests, done: R.done(Save.me(), week) };
  }
  /* Your Trade offers, only the ones the Market already made today (looking here never makes new ones). */
  async function offers(M, now) {
    const had = M.kind === 'firestore' ? global.MosjesFire.me.offers : (global.MosjesMarketWorld.load().offers || {})[owner];
    const cycle = global.MosjesMarketConfig.cycle || 'week';
    if (!had || !(had.list || []).length || had.week !== global.MosjesMarketTime.cycleKey(now, cycle)) return [];
    return [{ uid: owner, list: (await M.getTradeOffers()).offers.filter((o) => !o.gone) }];
  }

  /* What you can get right now (the same lists the screens show). */
  async function market() {
    const M = global.MarketService;
    await M.getStock();   // online: the live copies are in and caught up
    if (M.kind === 'firestore') {
      const F = global.MosjesFire, ids = (F.world || {}).dealIds || [];
      const by = {};
      F.sales.forEach((s) => { if (s.id && s.id[0] === 'Q') by[s.id.slice(1)] = s.seller; });
      /* Loose copies: only the tracked cards' records are read in full (js/market/loose-index.js). */
      return { now: F.now(), data: { stock: F.stock, listings: F.open, deals: F.deals.filter((d) => ids.indexOf(d.id) >= 0), loose: await F.looseFull((id) => !!doc.cards[id]), soldBy: (id) => by[id],
        visit: await visit(M, F.now()), offers: await offers(M, F.now()) } };
    }
    const W = global.MosjesMarketWorld, s = W.load();
    return { now: W.now(), data: { stock: s.stock, listings: s.listings, deals: s.deals, loose: Object.values(s.loose || {}),
      visit: await visit(M, W.now()), offers: await offers(M, W.now()) } };
  }
  let busy = null, again = false, watching = null;
  /* Look again which tracked cards are for sale; tells the listeners when that changed. */
  function refresh() {
    if (busy) { again = true; return busy; }
    busy = (async () => {
      await load();
      /* Online the whole live Market is only read on the Market screens (js/market/fire-live.js, 19 Dec 2026 "read less"):
         elsewhere the last count stays. */
      const F = global.MosjesFire;
      if (cloud() && F && F.onMarket && !F.onMarket()) { tell(); return; }
      let next = {};
      if (owner && list().length && global.MarketService) {
        const m = await market();
        /* Online: look again whenever the shared market changes. */
        if (!watching && global.MarketService.watch) watching = global.MarketService.watch(() => { if (Save.current()) refresh(); });
        next = Match.forPlayer(doc, Match.items(m.data, m.now), owner);
      }
      found = next;
      tell();
    })().catch((e) => console.warn('[track]', e)).finally(() => { busy = null; if (again) { again = false; refresh(); } });
    return busy;
  }
  /* How many copies of this card you asked about are for sale; and how many tracked cards have one. */
  const count = (cardId) => (found[cardId] || []).length;
  const rows = (cardId) => (found[cardId] || []).slice();
  const hits = () => Object.keys(found).filter((id) => doc.cards[id] && found[id].length).length;

  /* Your own loose sales are remembered first, so neither the badge nor your phone tells you about them. */
  function noteOwn(uids) {
    return load().then(() => {
      if (!owner || !uids.length) return null;
      doc.mine = doc.mine.filter((u) => uids.indexOf(u) < 0).concat(uids).slice(-MINE);
      return store();
    });
  }
  const M = global.MarketService;
  if (M && M.sellRaw) {
    const sell = M.sellRaw;
    M.sellRaw = function (picks) {
      noteOwn((picks || []).map((p) => p.uid).filter(Boolean)).catch((e) => console.warn('[track]', e));
      return sell.apply(this, arguments);
    };
  }

  /* On every screen but a battle: keep the count up to date. */
  function onRoute() {
    if (!Save.current()) { load(); tell(); return; }   // signed out: let go of that player's list
    if (String(Shell.current() || '').indexOf('game') === 0) return;
    load().then(() => (list().length ? refresh() : tell()));
  }

  global.MosjesTrack = { MAX, load, get, list, set, setMany, count, rows, hits, refresh, noteOwn, onRoute,
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); } };
})(window, window.MosjesSave, window.Shell);
