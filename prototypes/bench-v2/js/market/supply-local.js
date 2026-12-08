/* Bench v2: supply on one device (?local): every profile on the device plus what the local Market holds.
   Recounted only when the save or the market in localStorage changed. */
(function (global) {
  'use strict';
  const S = global.MosjesSupply;
  let sig = null, totals = null;
  function count() {
    const Save = global.MosjesSave, W = global.MosjesMarketWorld;
    if (!Save || Save.mode !== 'local') return null;
    let now = null;
    try { now = (global.localStorage.getItem(Save.KEY) || '') + '\n' + ((W && global.localStorage.getItem(W.KEY)) || ''); } catch (e) { return null; }
    if (now === sig) return totals;
    sig = now;
    const maps = Save.profiles().map(S.countsOf);
    if (W) maps.push(S.countsOfSlabs(W.load().stock), S.countsOfLoose(Object.values(W.load().loose || {})), ...(W.load().held || []).map((h) => S.countsOfSlabs(h.slabs)));
    totals = maps.length ? S.merge(maps) : null;
    return totals;
  }
  S.source = count;
})(window);
