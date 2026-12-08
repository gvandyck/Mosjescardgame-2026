/* Bench v2: one-time presents (Gandalf, 6 Dec 2026: "give Coert's account a present of 1000 coins").
   Only you can write your own save (firestore.rules), so a present is given by the game itself when that player
   signs in (js/app/cloud/cloud-save.js calls MosjesGifts.apply). Each present is given once: its id goes into
   stats.gifts { id: time given }. Add a present: one line in GIFTS, then deploy. */
(function (global) {
  'use strict';
  const WELCOME_BEFORE = Date.UTC(2026, 11, 6, 20, 0);   // 6 Dec 2026, 21:00 in Amsterdam
  const GIFTS = [
    { id: 'coert-1000-6dec', coins: 1000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +1000 coins!' },
    // Gandalf, 6 Dec (later): "another 1k" → 2000 in total. Its own id, so a Coert who already got the first gets this one too.
    { id: 'coert-1000-6dec-2', coins: 1000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'Another present from Gandalf: +1000 coins!' },
    // Gandalf, 6 Dec (later still): "add coert another 5k" → 7000 in total.
    { id: 'coert-5000-6dec', coins: 5000, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'A big present from Gandalf: +5000 coins!' },
    // Gandalf, 6 Dec (evening): "give Gandoe 10k coins, and give all other accounts (excl. coert) a 5k welcome bonus".
    // The welcome bonus is for every account that exists now (made before 6 Dec 21:00 Amsterdam), except Coert and Gandoe;
    // a player who signs up later starts with the normal 500.
    { id: 'gandoe-10000-6dec', coins: 10000, match: (p) => /^gandoe/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +10000 coins!' },
    // Gandalf, 7 Dec: "also, give Gandoe around 10k coins". Its own id, so a Gandoe who already got the 6 Dec one gets this too.
    { id: 'gandoe-10000-7dec', coins: 10000, match: (p) => /^gandoe/i.test(String(p.name || '').trim()),
      text: 'Another present from Gandalf: +10000 coins!' },
    { id: 'welcome-5000-6dec', coins: 5000, match: (p) => !/^(coert|gandoe)/i.test(String(p.name || '').trim()) && !(p.createdAt > WELCOME_BEFORE),
      text: 'Welcome bonus from Gandalf: +5000 coins!' },
    // Gandalf, 7 Dec: "if hes got 60, make it 1337 coins". `set` replaces the coins instead of adding, once only.
    // Keep it after Coert's other presents: one he had not collected yet must not land on top of the 1337.
    { id: 'coert-set-1337-7dec', set: 1337, match: (p) => /^coert/i.test(String(p.name || '').trim()),
      text: 'Gandalf set your coins to 1337!' },
    // Gandalf, 7 Dec: "give me 50k" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-50000-7dec', coins: 50000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +50000 coins!' }
  ];

  /* In a change of the player (p is changed in place). Returns the presents given now ([] for none). */
  function apply(p) {
    if (!p || p.createdAt > WELCOME_BEFORE) return [];   // only accounts from before: a new one named after a friend got their presents
    const had = (p.stats && p.stats.gifts) || {}, given = GIFTS.filter((g) => !had[g.id] && g.match(p));
    if (!given.length) return [];
    p.stats = Object.assign({}, p.stats, { gifts: Object.assign({}, had) });
    given.forEach((g) => { global.MosjesLedger.change(p, g.set !== undefined ? g.set - (p.coins | 0) : g.coins, 'gift'); p.stats.gifts[g.id] = Date.now(); });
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
