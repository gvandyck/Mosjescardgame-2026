/* Bench v2: one-time presents (Gandalf, 6 Dec 2026: "give Coert's account a present of 1000 coins").
   Only you can write your own save (firestore.rules), so a present is given by the game itself when that player
   signs in (js/app/cloud/cloud-save.js calls MosjesGifts.apply). Each present is given once: its id goes into
   stats.gifts { id: time given }. Add a present: one line in GIFTS, then deploy.
   `before`: only accounts made before that moment (default 6 Dec 21:00). `card`: a random card as a Wavey 10, loose,
   instead of coins. `spins`: extra turns on the Daily spin wheel (p.daily.extraSpins, wheel.js). `signs`: free signatures at the Weekend Trader (stats.freeSigns, js/app/signing.js).
   Every present shows as a glass present to open (js/app/gift-pop.js); only something taken back is a small toast with `text`. */
(function (global) {
  'use strict';
  const WELCOME_BEFORE = Date.UTC(2026, 11, 6, 20, 0);   // 6 Dec 2026, 21:00 in Amsterdam
  const GOLIVE_BEFORE = Date.UTC(2026, 11, 8, 18, 30);   // 8 Dec 2026, 19:30 in Amsterdam: the opening after the break
  const SPIN_BEFORE = Date.UTC(2026, 11, 16, 11, 0);     // 16 Dec 2026, 12:00 in Amsterdam
  const SIGN_BEFORE = Date.UTC(2026, 11, 26, 23, 0);     // 27 Dec 2026, 00:00 in Amsterdam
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
      text: 'Your present: +50000 coins!' },
    // Gandalf, 8 Dec evening: "give gandoe 5k", corrected right after to "gandalf*". Added on top, once.
    { id: 'gandalf-5000-8dec', coins: 5000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +5000 coins!' },
    // Gandalf, 9 Dec: "gift Gandoe 1m coins" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-1000000-9dec', coins: 1000000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +1000000 coins!' },
    { id: 'gandalf-10000-9dec', coins: 10000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +10000 coins!' },
    // Gandalf, 9 Dec: "Gift me 100k" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-100000-9dec', coins: 100000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +100000 coins!' },
    // Gandalf, 9 Dec: "Give me another 200k" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-200000-9dec', coins: 200000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +200000 coins!' },
    // Gandalf, 9 Dec: "Give Gandalf a 10 confetti Dj8020", then "it's a raw card, I'll grade it myself". One loose copy, four 10s.
    { id: 'gandalf-dj8020-raw-confetti10-9dec', loose: { cardId: 'dj-8020', finish: 'confetti' }, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: a loose 10/10 Confetti DJ 80/20 card!' },
    // Gandalf, 14 Dec: "give gandoe 1m", then "me" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-1000000-14dec', coins: 1000000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +1000000 coins!' },
    // Gandalf, 18 Dec: "give gandalf 200k" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-200000-18dec', coins: 200000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +200000 coins!' },
    // Gandalf, 20 Dec: "add 1m to gandoe" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-1000000-20dec', coins: 1000000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +1000000 coins!' },
    // Gandalf, 20 Dec: "give me a wavey 10 flightsim coert" (a loose copy, four 10s), and a little later "remove the flightsim
    // coert from my account again". The present is gone; an account that already got it gives that copy back, once.
    { id: 'gandalf-flightsim-coert-takeback-20dec', takeLoose: { cardId: 'flightsim-coert', finish: 'wavey', gift: 'gandalf-flightsim-coert-raw-wavey10-20dec' },
      match: (p) => /^gandalf/i.test(String(p.name || '').trim()) && !!(p.stats && p.stats.gifts && p.stats.gifts['gandalf-flightsim-coert-raw-wavey10-20dec']),
      text: 'The Wavey Flightsim Coert present was taken back.' },
    // Gandalf, 22 Dec: "give new players a gift of 100k (jeffrey, wastum)". Once per account, added on top.
    { id: 'jeffrey-wastum-100000-22dec', coins: 100000, match: (p) => /^(jeffrey|wastum)/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +100000 coins!' },
    // Gandalf, 26 Dec: "add 300k to my account" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-300000-26dec', coins: 300000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +300000 coins!' },
    // Gandalf, 1 Jan: "give me around 8mill" (his own account, named Gandalf). Added on top, once.
    { id: 'gandalf-8000000-1jan', coins: 8000000, match: (p) => /^gandalf/i.test(String(p.name || '').trim()),
      text: 'Your present: +8000000 coins!' },
    // Gandalf, 27 Dec: "Give wastum 100k". `before` = that evening: Wastum may have joined after 6 Dec. Added on top, once.
    { id: 'wastum-100000-27dec', coins: 100000, before: Date.UTC(2026, 11, 27, 20, 17), match: (p) => /^wastum/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +100000 coins!' },
    // Gandalf, 27 Dec: "Give Chris another 50k"; Chris plays as Wastum. Added on top, once.
    { id: 'wastum-50000-27dec', coins: 50000, before: Date.UTC(2026, 11, 27, 21, 13), match: (p) => /^wastum/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +50000 coins!' },
    // Gandalf, 2 Jan: "give her the 500k" (Michelle, who plays as Tuk). The exact name only, accounts from before that night. Added on top, once.
    { id: 'tuk-500000-2jan', coins: 500000, before: Date.UTC(2027, 0, 2, 0, 6), match: (p) => /^tuk$/i.test(String(p.name || '').trim()),
      text: 'A present from Gandalf: +500000 coins!' },
    // Gandalf, 8 Dec, for the opening: "gift them a Random 10/10 card (unslabbed) in Wavey". Every account from before it.
    { id: 'golive-wavey-8dec', card: true, before: GOLIVE_BEFORE, match: () => true, text: 'Free gift from Gandoe!' },
    // Gandalf, 16 Dec: "give users 1 free fortune spin for the issues" (lost cards). Every account from before it, once.
    { id: 'spin-16dec', spins: 1, before: SPIN_BEFORE, match: () => true, text: 'Sorry for the trouble! You get 1 extra spin on the wheel.' },
    // Gandalf, 26 Dec: "add 1 free Signature to each everyone saccount". Every account from before 27 Dec, once.
    { id: 'signature-26dec', signs: 1, before: SIGN_BEFORE, match: () => true, text: '1 free signature at Daggoe Van Obby.' }
  ];

  /* A random card that has art, as a loose Wavey with four 10s. Never a foil-only card (The Protector). Returns its id. */
  function giveCard(p) {
    const pool = ((global.MOSJES_DECK || {}).cards || []).filter((c) => c.art && !c.foilOnly && !c.altOf);
    const id = pool[Math.floor(Math.random() * pool.length)].id, C = global.MosjesCopies;
    p.collection = Object.assign({}, p.collection);
    C.put(p, id, { finish: 'wavey', scores: C.scoresFor(10), got: Date.now() });
    return id;
  }

  /* A named loose copy with four 10s (not graded: the player sends it to the grader). */
  function giveLoose(p, spec) {
    const C = global.MosjesCopies;
    p.collection = Object.assign({}, p.collection);
    C.put(p, spec.cardId, { finish: spec.finish, scores: C.scoresFor(10), got: Date.now() });
  }

  /* Take a gifted loose copy back: the one with that finish and four 10s that came with (or after) the present. */
  function takeLoose(p, spec) {
    const C = global.MosjesCopies, at = ((p.stats && p.stats.gifts) || {})[spec.gift] || 0;
    const i = C.list(p, spec.cardId).findIndex((c) => c.finish === spec.finish && C.gradeOf(c.scores) === 10 && (c.got || 0) >= at - 60e3);
    if (i < 0) return;
    p.collection = Object.assign({}, p.collection);
    C.take(p, spec.cardId, i);
  }

  /* In a change of the player (p is changed in place). Returns the presents given now ([] for none). */
  function apply(p) {
    if (!p) return [];
    /* Only accounts from before the present: a new one named after a friend would get their presents. */
    const had = (p.stats && p.stats.gifts) || {},
      given = GIFTS.filter((g) => !had[g.id] && !(p.createdAt > (g.before || WELCOME_BEFORE)) && g.match(p));
    if (!given.length) return [];
    p.stats = Object.assign({}, p.stats, { gifts: Object.assign({}, had) });
    return given.map((g) => {
      p.stats.gifts[g.id] = Date.now();
      if (g.spins) { p.daily = Object.assign({}, p.daily, { extraSpins: ((p.daily && p.daily.extraSpins) || 0) + g.spins }); return g; }
      if (g.signs) { p.stats.freeSigns = (p.stats.freeSigns | 0) + g.signs; return g; }
      if (g.loose) { giveLoose(p, g.loose); return Object.assign({ cardId: g.loose.cardId, finish: g.loose.finish }, g); }
      if (g.takeLoose) { takeLoose(p, g.takeLoose); return g; }
      if (g.card) return Object.assign({ cardId: giveCard(p), finish: 'wavey' }, g);
      global.MosjesLedger.change(p, g.set !== undefined ? g.set - (p.coins | 0) : g.coins, 'gift');
      return g;
    });
  }
  /* Show the presents once the game is on screen. */
  function announce(all) {
    global.MosjesGiftPop.show(all.filter((g) => !g.takeLoose));
    const given = all.filter((g) => g.takeLoose);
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
