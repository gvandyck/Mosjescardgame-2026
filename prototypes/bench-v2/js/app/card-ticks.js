/* Bench v2: the "Needs changes" ticks of the Card index (Gandalf, 17 Dec 2026), and the text "Copy to Claude" copies.
   Kept on this device only: not in the player's save, not in Firestore. Screen: js/app/card-index.js. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.cardTicks';
  let ids = null;   // a Set, read once; stays right for this visit also when the browser refuses to store it

  function all() {
    if (!ids) {
      let l = [];
      try { l = JSON.parse(global.localStorage.getItem(KEY)); } catch (e) { /* nothing readable: start empty */ }
      ids = new Set(Array.isArray(l) ? l : []);
    }
    return ids;
  }
  function store() {
    try { global.localStorage.setItem(KEY, JSON.stringify([...ids])); } catch (e) { console.warn('[card ticks] not stored', e); }
  }
  const has = (id) => all().has(id);
  function toggle(id) {
    if (!all().delete(id)) ids.add(id);
    store();
    return ids.has(id);
  }
  function clear() { ids = new Set(); store(); }
  /* The ticked cards out of the index's rows, in the rows' own order (by number). The copied text: js/app/card-notes.js. */
  const of = (rows) => rows.filter((r) => has(r.id));

  global.MosjesCardTicks = { KEY, has, toggle, clear, of };
})(window);
