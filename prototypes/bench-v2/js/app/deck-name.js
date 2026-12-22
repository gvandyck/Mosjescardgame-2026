/* Bench v2: your deck's own name (Home, Daily spin rename, 22 Dec 2026). The name lives in starterDeck.name with
   starterDeck.named = true, so it stays after a reload. Max 24 characters; empty keeps the old name.
   Friends see it in Auto battle, always escaped there. MosjesDeckName.clean(v) · .save(v) → the saved name or null. */
(function (global, Save) {
  'use strict';
  const MAX = 24;
  const clean = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, MAX);
  function save(v) {
    const t = clean(v);
    if (!t) return null;
    Save.changeMe((p) => {
      if (p.starterDeck && p.starterDeck.id) { p.starterDeck.name = t; p.starterDeck.named = true; }
    });
    return t;
  }
  global.MosjesDeckName = { MAX, clean, save };
})(window, window.MosjesSave);
