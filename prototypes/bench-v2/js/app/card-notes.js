/* Bench v2: a note per card in the Card index (Gandalf, 20 Dec 2026: "so you know what to do for each card when i copy it to you"),
   and the text "Copy notes" copies. On this device only (localStorage): not in the save, no Firestore reads or writes.
   Screen: js/app/card-index.js. The "Needs changes" ticks: js/app/card-ticks.js. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.cardNotes';
  let notes = null;   // { id: text }, read once; stays right for this visit also when the browser refuses to store it

  function all() {
    if (!notes) {
      let o = null;
      try { o = JSON.parse(global.localStorage.getItem(KEY)); } catch (e) { /* nothing readable: start empty */ }
      notes = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    }
    return notes;
  }
  const get = (id) => all()[id] || '';
  /* An empty note removes it. */
  function set(id, text) {
    const t = String(text || '').trim();
    if (t) all()[id] = t; else delete all()[id];
    try { global.localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) { console.warn('[card notes] not stored', e); }
    return t;
  }
  /* The cards to copy: ticked or with a note, in the rows' own order (by number). A card that no longer exists drops out. */
  const of = (rows) => rows.filter((r) => get(r.id) || global.MosjesCardTicks.has(r.id));
  /* One line per card; a ticked card without a note ends in ": " so what is wrong can be typed after pasting. */
  const text = (rows) => 'MOSJES cards that need changes (' + rows.length + '):\n\n' +
    rows.map((r) => r.no + ' ' + r.name + (r.epithet ? ' · ' + r.epithet : '') + ' (id ' + r.id + '): ' + get(r.id)).join('\n');

  global.MosjesCardNotes = { KEY, get, set, of, text };
})(window);
