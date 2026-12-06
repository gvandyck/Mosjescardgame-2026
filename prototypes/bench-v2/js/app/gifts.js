/* Bench v2: one-time presents (Gandalf, 6 Dec 2026: "give Coert's account a present of 1000 coins").
   Only you can write your own save (firestore.rules), so a present is given by the game itself when that player
   signs in (js/app/cloud/cloud-save.js calls MosjesGifts.apply). Each present is given once: its id goes into
   stats.gifts { id: time given }. Add a present: one line in GIFTS, then deploy. */
(function (global) {
  'use strict';
  const GIFTS = [
    { id: 'coert-1000-6dec', coins: 1000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +1000 coins!' },
    // Gandalf, 6 Dec (later): "another 1k" → 2000 in total. Its own id, so a Coert who already got the first gets this one too.
    { id: 'coert-1000-6dec-2', coins: 1000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'Another present from Gandalf: +1000 coins!' },
    // Gandalf, 6 Dec (later still): "add coert another 5k" → 7000 in total.
    { id: 'coert-5000-6dec', coins: 5000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'A big present from Gandalf: +5000 coins!' }
  ];

  /* In a change of the player (p is changed in place). Returns the presents given now ([] for none). */
  function apply(p) {
    if (!p) return [];
    const had = (p.stats && p.stats.gifts) || {}, given = GIFTS.filter((g) => !had[g.id] && g.match(p));
    if (!given.length) return [];
    p.stats = Object.assign({}, p.stats, { gifts: Object.assign({}, had) });
    given.forEach((g) => { p.coins = (p.coins | 0) + g.coins; p.stats.gifts[g.id] = Date.now(); });
    return given;
  }
  /* Show the presents once the game is on screen. */
  function announce(given) {
    if (!given.length) return;
    setTimeout(() => {
      const el = document.getElementById('toast');
      if (!el) return;
      el.textContent = given.map((g) => g.text).join(' ');
      el.hidden = false;
      setTimeout(() => { el.hidden = true; }, 6000);
    }, 1200);
  }

  global.MosjesGifts = { GIFTS, apply, announce };
})(globalThis);
