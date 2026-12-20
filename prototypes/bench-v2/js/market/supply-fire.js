/* Bench v2: supply in the shared online market. Every player's counts live in benchSupply/{uid} { counts, updatedAt }
   (only counts per card and version: your cards and slabs stay in your own player document). Friends read them all;
   you write yours when it changed. Totals = the friends' documents + your own save as it is now + the Market's slabs.
   Never blocks the Market: if the documents can't be read (rules not deployed yet), every factor stays 1.
   The counts arrive after the first screen is drawn: S.ready() says if they are in, S.load() fetches them,
   S.complete() that they were really read. */
(function (global, Save) {
  'use strict';
  const S = global.MosjesSupply, F = global.MosjesFire;
  if (!F || !Save || Save.mode !== 'cloud') return;
  let others = null, stop = null, forUid = null, cache = null, at = 0, lastSig = null;
  let paused = false, pausedFor = null;   // a hidden tab stops listening (js/app/cloud/tab-pause.js)
  let first = null, loading = null, loadingFor = null, loadedFor = null, wholeFor = null;   // first: the friends' counts answered

  function listen(uid) {
    if (stop) stop();
    const back = paused && pausedFor === uid;   // back from a pause: the friends' counts as last read stand in meanwhile
    paused = false;
    forUid = uid; cache = null;
    if (!back) others = null;
    first = new Promise((res) => {
      if (back) res();
      stop = F.fs().onSnapshot(F.col('benchSupply'), (snap) => {
        others = snap.docs.filter((d) => d.id !== uid).map((d) => d.data().counts || {});
        cache = null;
        res();
        F.changed();   // open market screens redraw with the new prices
        if (global.MosjesShare) global.MosjesShare.soon();   // new prices can change what your profile says you are worth
      }, (e) => { console.warn('[supply] not readable', e); others = null; cache = null; res(); });
    });
  }
  /* Both halves of the count: what the Market holds (F.start) and the friends' documents. A failure counts as
     answered (prices without supply), and the next call tries again. */
  S.load = () => {
    const uid = Save.cloud && Save.cloud.uid();
    if (!uid) return Promise.resolve();
    if (loading && loadingFor === uid) return loading;
    loadingFor = uid;
    const done = () => { cache = null; loadedFor = uid; F.changed(); };
    loading = F.start().then(() => { S.source(); return first; }).then(() => { wholeFor = uid; done(); },
      (e) => { console.warn('[supply] market not loaded', e); loading = null; done(); });
    return loading;
  };
  if (global.MosjesTabPause) {
    global.MosjesTabPause.add('supply', () => { if (!stop) return; stop(); stop = null; paused = true; pausedFor = forUid; forUid = null; },
      () => { if (paused && F.uid) listen(F.uid); });
  }
  S.ready = () => !!(Save.cloud && Save.cloud.uid()) && loadedFor === Save.cloud.uid();
  S.complete = () => S.ready() && wholeFor === Save.cloud.uid() && !!others;
  S.watch = (fn) => { const off = F.onChange(fn); S.load(); return off; };
  F.onChange(() => { cache = null; });   // the Market's copies changed: count again (first in line, before any screen redraws)
  S.source = () => {
    if (!F.uid) return null;
    if (F.uid !== forUid) listen(F.uid);
    if (!others) return null;
    if (!cache || Date.now() - at > 1000) {
      cache = S.merge(others.concat(S.countsOf(Save.me() || {}), market(), ...(F.holds || []).map((h) => S.countsOfSlabs(h.slabs))));
      at = Date.now();
      S.publish();   // your own counts go online too, so friends see the same prices (writes only when they changed)
    }
    return cache;
  };
  /* What the Market itself holds (its slabs and loose cards). Those are only read on the Market screens or before a move
     (js/market/fire-live.js): until then this device's last count stands in, so prices elsewhere stay as they were. */
  const KEPT = 'mosjes.marketCounts';
  let keptSig = null;
  function market() {
    if (!F.gotAt) { try { return JSON.parse(global.localStorage.getItem(KEPT)) || {}; } catch (e) { return {}; } }
    const c = S.merge([S.countsOfSlabs(F.stock), S.countsOfLoose(F.loose)]), sig = JSON.stringify(c);
    if (sig !== keptSig) { keptSig = sig; try { global.localStorage.setItem(KEPT, sig); } catch (e) { /* private mode */ } }
    return c;
  }
  /* Put your counts online when they changed. */
  S.publish = async () => {
    const uid = Save.cloud && Save.cloud.uid(), p = Save.me();
    if (!uid || !p || !Save.cloud.api()) return false;
    const counts = S.countsOf(p), now = JSON.stringify(counts);
    if (now === lastSig) return false;
    const was = lastSig; lastSig = now;
    try { const a = Save.cloud.api(); await a.fs.setDoc(a.fs.doc(a.db, 'benchSupply', uid), { counts, updatedAt: Date.now() }); return true; }
    catch (e) { lastSig = was; console.warn('[supply] publish failed', e); return false; }
  };
})(window, window.MosjesSave);
