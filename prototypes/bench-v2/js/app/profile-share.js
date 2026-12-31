/* Bench v2: shared profiles (Gandalf, 6 Dec 2026: "do we already have a shared profile page?" → "Yes: friends can open it").
   One door, two backends, like the Auto battle pool (js/app/autobattle-pool.js):
   - Signed in (the cloud save): your Profile's summary is published to Firestore benchProfiles/{uid}
     { name, updatedAt, worth {total, cards, slabs, coins}, owned, total, slabs, wins, losses, games, packsOpened, showcase [≤3 slabs] }.
     worth is the collection only (14 Dec: friends must not see your wallet): total = cards + slabs, coins always 0. The
     coins field stays because firestore.rules and tabs opened before that day expect it.
     wins, losses and games are own games + Auto battles together since 15 Dec (js/app/win-record.js): add nothing to them.
     (packsOpened since 7 Dec: profiles published before that don't have it.)
     Since 8 Dec also level and xpSplit { duelist, trader, collector } in percent (js/app/level.js), when you have XP;
     trader is the number of the title you chose, or 0 (MosjesLevel.shared).
     Everyone signed in reads them; only you write yours (firestore.rules). Your real save stays private.
   - ?local (one device, the Playwright specs): the other players on this device are the friends.
   It follows your save by itself (7 Dec: friends saw old numbers), but every half hour, not live (21 Dec, js/app/profile-poll.js):
   the first change after a quiet half hour goes out a few seconds later, the next ones wait for the half hour; leaving the
   tab sends what is waiting (at most once per 10 minutes).
   MosjesShare: summary(p), publish(), soon(), list() → [{ key, ...summary }], get(key). Never rejects. every = the half hour (ms).
   watch(key, cb) / watchList(cb): the same answers as get / list, now and then every half hour; they return the stop function. */
(function (global, Save) {
  'use strict';
  let lastSig = null;   // what we published last, so an unchanged profile is not written again
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  const myKey = () => (Save.mode === 'cloud' ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const int = (n) => Math.max(0, Math.round(+n || 0));
  const DELAY = 3000;   // changes within this time are one write (a pack opening, a few sales in a row)
  const LEAVE = 10 * 60 * 1000;   // leaving the tab sends what waits, but not more often than this
  const Poll = () => global.MosjesProfilePoll;
  let timer = null, lastAt = 0;

  /* Prices hidden from friends (Gandalf, 19 Dec 2026: "you can hide it from people if you want"; p.stats.hidePrices, off by
     default). firestore.rules allow no new field without a rules deploy, so it travels in the worth itself: every coin
     number 0 and coins 1, a combination no real profile has (coins has always been 0 since 14 Dec). The numbers are not
     sent at all then, not just hidden on the screen. */
  const HIDDEN = { total: 0, cards: 0, slabs: 0, coins: 1 };
  const hidesPrices = (p) => !!(p && p.stats && p.stats.hidePrices);
  const pricesHidden = (f) => !!(f && f.worth && f.worth.coins === 1 && !f.worth.total && !f.worth.cards && !f.worth.slabs);

  /* One showcase slab as friends get it. An empty place is a slab without a card (31 Dec 2026): firestore.rules take it as
     it is, and a game opened before that day skips it. */
  function shape(s) {
    if (!s) return { cardId: '', grade: 1, finish: 'normal' };
    const o = { cardId: s.cardId, grade: +s.grade, finish: s.finish || (s.holo ? 'holo' : 'normal'), cert: Number.isInteger(s.cert) && s.cert >= 0 ? s.cert : 0 };
    if (s.topper && Number.isInteger(s.topper.no) && s.topper.no > 0) o.no = s.topper.no;   // a 10's "No."
    if (s.scores) { o.scores = {}; ['centering', 'corners', 'surface', 'print', 'v'].forEach((k) => { if (typeof s.scores[k] === 'number') o.scores[k] = s.scores[k]; }); }
    if (global.MosjesSlabExtras) global.MosjesSlabExtras.copy(s, o);   // Slab Studio, signature, Traded Slab
    return o;
  }

  /* The public summary of a player: their Profile's numbers, without the coins. */
  function summary(p) {
    const W = global.MosjesWorth.of(p), all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [], rec = global.MosjesWinRecord.of(p);
    const show = global.MosjesVitrine ? global.MosjesVitrine.list(p, global.MosjesWorth.slab).slice(0, 3) : [];
    const lv = global.MosjesLevel && p.xp ? global.MosjesLevel.info(p) : null;
    return Object.assign(lv ? { level: lv.level, xpSplit: global.MosjesLevel.shared(p) } : {}, {
      name: String(p.name || '?').slice(0, 20), updatedAt: Date.now(),
      worth: hidesPrices(p) ? Object.assign({}, HIDDEN) : { total: int(W.cards.coins) + int(W.slabs.coins), cards: int(W.cards.coins), slabs: int(W.slabs.coins), coins: 0 },
      owned: global.MosjesOwned.count(p, all), total: all.length, slabs: (p.slabs || []).length,
      wins: rec.wins, losses: rec.losses, games: rec.games, packsOpened: int(global.MosjesPacksOpened.of(p)),
      showcase: show.map(shape)
    });
  }
  const ref = (uid) => { const a = Save.cloud.api(); return a.fs.doc(a.db, 'benchProfiles', uid); };
  const everyone = () => { const a = Save.cloud.api(); return a.fs.collection(a.db, 'benchProfiles'); };
  /* The collection's documents → everyone else's profile, newest first. */
  function others(snap) {
    const me = myKey(), out = [];
    snap.forEach((x) => { if (x.id !== me) out.push(Object.assign({ key: x.id }, x.data())); });
    return out.sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
  }
  const Share = {
    summary, shape, hidesPrices, pricesHidden, every: 30 * 60 * 1000,
    /* Put your profile online (cloud only) when it changed since the last time. */
    async publish() {
      if (!cloud() || !Save.me()) return false;
      /* Never a number worked out before the prices are in: fetch them, then publish. */
      if (!global.MosjesWorth.ready() && global.MosjesSupply.load) { global.MosjesSupply.load().then(() => Share.soon()); return false; }
      const d = summary(Save.me()), sig = JSON.stringify(Object.assign({}, d, { updatedAt: 0 }));
      if (sig === lastSig) return false;
      const was = lastSig; lastSig = sig;   // claim it first: two quick renders must not both write
      try { await Save.cloud.api().fs.setDoc(ref(Save.cloud.uid()), d); lastAt = Date.now(); return true; }
      catch (e) { lastSig = was; console.warn('[profile] publish failed', e); return false; }
    },
    /* Publish when the half hour allows. A change while one is already waiting rides along with it. */
    soon() { if (!timer) timer = global.setTimeout(() => { timer = null; Share.publish(); }, Poll().wait(lastAt, Date.now(), Share.every, DELAY)); },
    /* Leaving the tab: what waits goes now, if the last write is 10 minutes old. */
    leave() {
      if (!timer || Date.now() - lastAt < LEAVE) return;
      global.clearTimeout(timer); timer = null; Share.publish();
    },
    /* On one device (?local) nothing changes under your eyes: one answer is all. Online: now, then every half hour. */
    watch(key, cb) {
      if (!cloud()) { Share.get(key).then(cb); return () => {}; }
      return Poll().every(() => Share.get(key), cb, Share.every);
    },
    watchList(cb) {
      if (!cloud()) { Share.list().then(cb); return () => {}; }
      return Poll().every(() => Share.list(), cb, Share.every);
    },
    /* Everyone else's profile, newest first. */
    async list() {
      const me = myKey();
      try {
        if (!cloud()) return Save.profiles().filter((p) => p.id !== me).map((p) => Object.assign({ key: p.id }, summary(Object.assign(Save.defaults(), p))));
        return others(await Save.cloud.api().fs.getDocs(everyone()));
      } catch (e) { console.warn('[profile] friends did not load', e); return []; }
    },
    async get(key) {
      try {
        if (!cloud()) { const p = Save.profiles().find((x) => x.id === key); return p ? Object.assign({ key }, summary(Object.assign(Save.defaults(), p))) : null; }
        const s = await Save.cloud.api().fs.getDoc(ref(key));
        return s.exists() ? Object.assign({ key }, s.data()) : null;
      } catch (e) { console.warn('[profile] friend did not load', e); return null; }
    },
    /* Tests only. */
    reset() { lastSig = null; lastAt = 0; }
  };
  global.MosjesShare = Share;
  if (Save.cloud && Save.cloud.onChange) Save.cloud.onChange(Share.soon);
  if (global.document) global.document.addEventListener('visibilitychange', () => { if (global.document.hidden) Share.leave(); });
})(window, window.MosjesSave);
