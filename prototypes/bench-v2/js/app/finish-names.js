/* Bench v2: the foil first shipped as "vissa" is called "wavey" (7 Dec 2026). Players already own copies and slabs under
   the old name, so every save and market record is carried over where it is READ; nothing is deleted or reset.
   MosjesFinishNames: upgrade(data) changes every ...finish: 'vissa' in place (true if it changed anything),
   keys(map) renames tuning numbers written under the old name ({ vissa: 15 }). */
(function (global) {
  'use strict';
  const OLD = 'vissa', NEW = 'wavey';
  function upgrade(o) {
    if (!o || typeof o !== 'object') return false;
    let changed = false;
    Object.keys(o).forEach((k) => {
      const v = o[k];
      if (v === OLD && /finish$/i.test(k)) { o[k] = NEW; changed = true; }   // only finishes: somebody may be called that
      else if (v && typeof v === 'object' && upgrade(v)) changed = true;
    });
    return changed;
  }
  function keys(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
    const out = {};
    Object.keys(o).forEach((k) => { out[k === OLD ? NEW : k] = keys(o[k]); });
    return out;
  }
  global.MosjesFinishNames = { upgrade, keys };
})(typeof window !== 'undefined' ? window : globalThis);
