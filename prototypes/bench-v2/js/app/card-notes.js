/* Bench v2: a note per card in the Card index (Gandalf, 20 Dec 2026: "so you know what to do for each card when i copy it to you"),
   and the text "Copy notes" copies. On this device only (localStorage): not in the save, no Firestore reads or writes.
   Screen: js/app/card-index.js. The "Needs changes" ticks: js/app/card-ticks.js.
   A note is its text, or { t: text, refs: [image URL, …] } once it has reference images (js/app/card-refs.js, 20 Dec). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.cardNotes';
  let notes = null;   // { id: text or { t, refs } }, read once; stays right for this visit also when the browser refuses to store it

  function all() {
    if (!notes) {
      let o = null;
      try { o = JSON.parse(global.localStorage.getItem(KEY)); } catch (e) { /* nothing readable: start empty */ }
      notes = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    }
    return notes;
  }
  const one = (id) => { const v = all()[id]; return typeof v === 'string' ? { t: v, refs: [] } : { t: (v && v.t) || '', refs: (v && v.refs) || [] }; };
  const get = (id) => one(id).t;
  const refs = (id) => one(id).refs.slice();
  /* A note with text or a picture. */
  const has = (id) => !!(get(id) || refs(id).length);
  /* refs left out: the note keeps its pictures. Nothing left: the note goes. */
  function set(id, text, list) {
    const t = String(text || '').trim(), r = list ? list.slice() : refs(id);
    if (r.length) all()[id] = { t, refs: r }; else if (t) all()[id] = t; else delete all()[id];
    try { global.localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) { console.warn('[card notes] not stored', e); }
    return t;
  }
  /* The cards to copy: ticked or with a note, in the rows' own order (by number). A card that no longer exists drops out. */
  const of = (rows) => rows.filter((r) => has(r.id) || global.MosjesCardTicks.has(r.id));
  /* One line per card; a ticked card without a note ends in ": " so what is wrong can be typed after pasting.
     Each reference picture follows on its own line, as a full address Claude can open. */
  const text = (rows) => 'MOSJES cards that need changes (' + rows.length + '):\n\n' +
    rows.map((r) => r.no + ' ' + r.name + (r.epithet ? ' · ' + r.epithet : '') + ' (id ' + r.id + '): ' + get(r.id) +
      refs(r.id).map((u) => '\n  ref image: ' + u).join('')).join('\n');

  global.MosjesCardNotes = { KEY, get, refs, has, set, of, text };
})(window);
