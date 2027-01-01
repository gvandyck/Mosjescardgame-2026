/* Bench v2 app shell: #store, screen 5 (Store) + the pack logic Pack opening (packs.js) uses.
   Numbers come from data/packs.json (window.MOSJES_PACKS); cards from data/deck.json (window.MOSJES_DECK).
   window.MosjesStore: pack, cardsIn, price, maxBuy, buy, claimFree, freeReady, open (roll + save), plus the pack face markup. */
(function (global, Shell, Save, P, DECK) {
  'use strict';
  const esc = Shell.esc;
  const FREE_ID = P.packs.find((p) => p.free).id;       // the old 3-card free pack: some players still have one unopened
  const DAILY_ID = P.packs.find((p) => p.free).gives;   // what the daily claim gives: 1 Duure (Gandalf, 25 Dec 2026)
  const MAX_BUY = 99;   // packs in one purchase
  const boosts = {};    // per pack id: the lift of its Mosjes' weights (Store.mosjeBoost)
  /* The online save is one document with a hard size limit (Firestore: 1,048,576 bytes) and every card is in it; past it
     nothing is saved any more. Buying and opening stop well before that (Gandalf, 14 Dec 2026). */
  const SAVE_MAX = 900000;    // bytes
  const CARD_BYTES = 150;     // one card copy in the save, rounded up
  const FULL = 'Save almost full: sell some cards';
  const PACKS_FULL = 'Your unopened packs need the last space: sell some cards';   // there is space, but your own packs keep it
  const NEAR = 300;           // fewer free places than this: the card counter warns (js/app/card-room.js)
  /* The cards still inside your unopened packs. */
  const waiting = (me, pk) => Object.entries(me.packs || {}).reduce((n, [id, k]) => n + k * ((Store.pack(id) || pk).slots.length), 0);
  let counted = null;         // Store.cards: the last answer and the save it belongs to

  /* The chance per card that a pack of n slots holds it (Rosén): 1 − e^(−weight × t), with the chances adding up to n. */
  function chances(w, n) {
    const sum = (t) => w.reduce((s, x) => s + 1 - Math.exp(-x * t), 0);
    let a = 0, b = 1;
    while (sum(b) < n && b < 1e12) b *= 2;
    for (let i = 0; i < 60; i++) { const t = (a + b) / 2; if (sum(t) < n) a = t; else b = t; }
    return w.map((x) => 1 - Math.exp(-x * a));
  }

  const Store = global.MosjesStore = {
    data: P,
    FREE_ID,
    MAX_BUY,
    FULL,
    saveMax: SAVE_MAX,             // tests lower it
    rng: Math.random,              // tests may swap this for a fixed roll
    now: () => new Date(),         // tests may swap this to try another week
    pack: (id) => P.packs.find((p) => p.id === id),
    /* For sale now. The third place on the shelf rotates (Gandalf, 30 Dec 2026): "shop": false in data/packs.json takes a booster off it; copies players have still open. */
    onShelf: (pk) => !pk.free && pk.shop !== false,
    card: (id) => DECK.cards.find((c) => c.id === id),
    /* The cards a pack can give (9 Dec 2026): its "cards" list, else every card. Foil-only cards keep their own rule (roll). */
    pool: (pk) => (pk && pk.cards ? DECK.cards.filter((c) => pk.cards.indexOf(c.id) >= 0) : DECK.cards.filter((c) => !c.foilOnly && !c.altOf)),
    /* The Alt Arts (29 Dec 2026): only an "alt" slot of a pack holds them, and now and then one more slot (pk.extraAltPct). */
    altPool: (pk) => (pk && pk.slots.some((s) => s.alt) ? DECK.cards.filter((c) => c.altOf) : []),
    art: (path) => (path ? '../../' + path : null),
    /* Every card a pack can give, in card-number order: its pool, and the foil-only cards if it has a shiny slot (roll). */
    cardsIn(pk) {
      const shiny = pk.slots.some((s) => !s.alt && (s.holo || s.confetti)), alt = pk.slots.some((s) => s.alt);
      return DECK.cards.filter((c) => (c.altOf ? alt : c.foilOnly ? shiny : !pk.cards || pk.cards.indexOf(c.id) >= 0)).sort((a, b) => a.number - b.number);
    },

    /* Local YYYY-MM-DD, and the Monday that starts the week of a date (the free pack resets then). */
    day(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    monday(d) { const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; },
    nextMonday(d) { const m = Store.monday(d); m.setDate(m.getDate() + 7); return m; },
    /* When the next free pack is ready: tomorrow 00:00, or next Monday with a weekly cycle. */
    nextFree(d) { if ((global.MosjesMarketConfig || {}).cycle === 'week') return Store.nextMonday(d); const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() + 1); return m; },
    freeReady(p) {
      const last = p && p.daily && p.daily.packClaimed;
      // Gandalf, 6 Dec 2026 ("daily, faster gameplay"): a free pack every day; with the market cycle set to 'week', every Monday
      const weekly = (global.MosjesMarketConfig || {}).cycle === 'week';
      return !last || last < Store.day(weekly ? Store.monday(Store.now()) : Store.now());
    },
    unopened(p) { return Object.keys(p.packs || {}).reduce((n, k) => n + (p.packs[k] || 0), 0); },

    /* What n packs cost: the bundle price for exactly its count, else n × one pack (a booster box has its own price: js/app/box.js). */
    price: (pk, n) => (pk.bundle && n === pk.bundle.count ? pk.bundle.price : n * pk.price),
    /* The most packs these coins buy at once; 0 = not even one. */
    maxBuy(pk, coins) {
      for (let n = MAX_BUY; n > 0; n--) if (Store.price(pk, n) <= coins) return n;
      return 0;
    },
    saveSize() {
      const me = Save.me();
      return JSON.stringify(Save.mode === 'cloud' ? Save.cloud.toDoc(me) : me).length;
    },
    /* How many packs of this booster can still be opened before the save is full. */
    room: (pk) => Math.max(0, Math.floor((Store.saveMax - Store.saveSize()) / (pk.slots.length * CARD_BYTES))),
    /* How many can still be bought: your unopened packs need their room too. */
    buyRoom(pk) {
      return Math.max(0, Math.floor((Store.saveMax - Store.saveSize() - waiting(Save.me(), pk) * CARD_BYTES) / (pk.slots.length * CARD_BYTES)));
    },
    /* The card counter (Gandalf, 16 Dec 2026: "999/1200 so users know how many they can add before needing to sell").
       { owned: every card you have (loose, slabs, at the grader), max: the most that fit, open: free places for opening,
         left: free places for buying (your unopened packs need theirs), waiting: the cards in those packs, near,
         full: no booster can be bought }.
       Same sum as room() and buyRoom(), so it is full exactly when the Shop says so. max is rounded down to a hundred to stay
       calm, and exact once it is near. Writing out a big save is slow, so the answer is kept until the save changes. */
    cards() {
      const p = Save.current();
      if (!p) return null;
      const key = [p, p.collection, p.copies, p.packs, p.slabs, p.slabVault, p.ledger, Store.saveMax];
      if (counted && key.every((k, i) => k === counted.key[i])) return counted.value;
      const me = Save.me(), small = P.packs.filter((x) => !x.free).sort((a, b) => a.slots.length - b.slots.length)[0], booster = small.slots.length;
      const owned = Object.values(me.collection).reduce((n, k) => n + k, 0) + me.slabs.length + ((me.slabVault && me.slabVault.grading) || []).length;
      const fits = Math.floor((Store.saveMax - Store.saveSize()) / CARD_BYTES);
      const usable = (n) => (n < booster ? 0 : n);   // a last bit of space no booster fits in is no space
      const open = usable(fits), left = usable(fits - waiting(me, small)), near = left < NEAR;
      const value = { owned, open, left, waiting: waiting(me, small), near, full: !left, max: near ? owned + open : Math.floor((owned + open) / 100) * 100 };
      counted = { key, value };
      return value;
    },

    /* Buy n packs (1 to MAX_BUY) in one go: one coin ledger entry. Returns { ok } or { error }. openNow: they are opened in the
       same step (auto-run.js), so your other unopened packs don't keep their room free (Gandalf, 27 Dec 2026). */
    buy(packId, n, openNow) {
      const pk = Store.pack(packId), me = Save.me();
      if (!pk || !Store.onShelf(pk) || !me) return { error: 'That pack isn’t for sale.' };
      if (!Number.isInteger(n) || n < 1 || n > MAX_BUY) return { error: 'You can buy 1 to ' + MAX_BUY + ' packs at a time.' };
      const cost = Store.price(pk, n);
      if (me.coins < cost) return { error: 'You need ' + (cost - me.coins) + ' more coins. Win games to earn coins.' };
      const fits = openNow ? Store.room(pk) : Store.buyRoom(pk);
      if (n > fits) return { error: fits ? 'Your save only has room for ' + fits + ' more.' : Store.room(pk) ? PACKS_FULL : FULL };
      let paid = false;
      Save.changeMe((p) => { if ((paid = global.MosjesLedger.change(p, -cost, 'pack'))) p.packs[packId] = (p.packs[packId] || 0) + n; });
      if (paid && global.MosjesPot) global.MosjesPot.add(cost);   // a share of every bought pack grows the Daily spin's jackpot
      return { ok: true, cost };
    },
    /* Claim today's free pack (1 Duure): it goes to your unopened packs. */
    claimFree() {
      const me = Save.me();
      if (!me || !Store.freeReady(me)) return { error: 'You already have today’s free pack.' };
      Save.changeMe((p) => { p.packs[DAILY_ID] = (p.packs[DAILY_ID] || 0) + 1; p.daily.packClaimed = Store.day(Store.now()); });
      return { ok: true };
    },

    /* A card's pull weight (Gandalf, 7 Dec 2026: only strength decides it, stronger = rarer): js/market/card-values.js,
       or config.dropWeightOverride. A higher weight is pulled more often; 1 for every card when the values aren't loaded. */
    weight(id) {
      if ((Store.card(id) || {}).foilOnly) return 0.01;   // never drawn by weight (see roll); this only ranks it as the rarest
      const o = global.MosjesMarketConfig && global.MosjesMarketConfig.dropWeightOverride, V = global.MosjesCardValues;
      return (o && o[id]) || (V && V[id] && V[id].weight) || 1;
    },
    /* A card's weight inside one pack (Gandalf, 14 Dec 2026): a pack with "mosjesPerPack" lifts its Mosjes so it holds that
       many on average. The weights were made for one booster with every card; Eclipse and Frosty hold only a part. */
    packWeight(pk, c) { return Store.weight(c.id) * (c.kind === 'mosje' ? Store.mosjeBoost(pk) : 1); },
    mosjeBoost(pk) {
      if (!pk.mosjesPerPack) return 1;
      if (!boosts[pk.id]) {
        const pool = Store.pool(pk);
        let lo = 0.2, hi = 5;
        for (let i = 0; i < 40; i++) {
          const k = (lo + hi) / 2, w = pool.map((c) => Store.weight(c.id) * (c.kind === 'mosje' ? k : 1));
          const mosjes = chances(w, Store.plainSlots(pk)).reduce((s, p, j) => s + (pool[j].kind === 'mosje' ? p : 0), 0);
          if (mosjes < pk.mosjesPerPack) lo = k; else hi = k;
        }
        boosts[pk.id] = lo;
      }
      return boosts[pk.id];
    },
    /* Pick one card of a pack's pool by weight; r is a roll in [0, 1). */
    pickWeighted(pk, pool, r) {
      let x = r * pool.reduce((s, c) => s + Store.packWeight(pk, c), 0);
      for (const c of pool) { x -= Store.packWeight(pk, c); if (x < 0) return c; }
      return pool[pool.length - 1];
    },
    /* The chance one pack holds a card (0.02 = about 1 in 50 packs). A card sits in a pack at most once, so it is not simply
       slots × share: Rosén's approximation, chance = 1 − e^(−weight × t) with the chances adding up to the number of slots
       (the same sum as tools/make-card-values.cjs). */
    chance(packId, id) {
      const pk = Store.pack(packId);
      if (!pk || !Store.card(id)) return 0;
      if (Store.card(id).foilOnly) return pk.slots.some((s) => !s.alt && (s.holo || s.confetti)) ? Store.foilShare(id) : 0;
      if (Store.card(id).altOf) return Store.altChance(pk, id);
      if (pk.cards && pk.cards.indexOf(id) < 0) return 0;
      const pool = Store.pool(pk), i = pool.findIndex((c) => c.id === id), w = pool.map((c) => Store.packWeight(pk, c));
      const any = chances(w, Store.plainSlots(pk))[i], last = pk.slots[pk.slots.length - 1];
      if (pk.shinyMosjePct === undefined) return any;
      /* Duure: a shiny last card comes from its group (Mosje or not), the other slots as always. */
      const mosje = pool[i].kind === 'mosje', group = w.reduce((s, x, j) => s + ((pool[j].kind === 'mosje') === mosje ? x : 0), 0);
      const shiny = ((last.holo || 0) + (last.confetti || 0) + (last.confetti ? P.waveyPct || 0 : 0)) / 100;
      const before = chances(w, pk.slots.length - 1)[i], part = (mosje ? pk.shinyMosjePct : 100 - pk.shinyMosjePct) / 100;
      return (1 - shiny) * any + shiny * (before + (1 - before) * part * w[i] / group);
    },
    /* How many of a pack's slots hold a normal card, on average. */
    plainSlots: (pk) => pk.slots.filter((s) => !s.alt).length - (pk.extraAltPct || 0) / 100,
    altChance(pk, id) {
      const pool = Store.altPool(pk), i = pool.findIndex((c) => c.id === id), n = pk.slots.filter((s) => s.alt).length;
      if (i < 0) return 0;
      const w = pool.map((c) => Store.packWeight(pk, c)), x = (pk.extraAltPct || 0) / 100;
      return (1 - x) * chances(w, n)[i] + x * chances(w, n + 1)[i];
    },
    /* A shiny Mosje from a pack with "shinyMosjeTenPct" (Duure) is a 10 at least that % of the time; 0 = no such rule.
       Not for a Fuzzy or a foil-only card. */
    tenPct(pk, id, finish) {
      const c = Store.card(id);
      return c.kind === 'mosje' && !c.foilOnly && ['holo', 'confetti', 'wavey'].indexOf(finish) >= 0 ? pk.shinyMosjeTenPct || 0 : 0;
    },

    /* The chance a shiny slot holds one given foil-only card, in whatever version. A card may have odds of its own (foilOnly.own; none has now). */
    foilOdds: (id) => (P.foilOnly.own && P.foilOnly.own[id]) || P.foilOnly.oneIn,
    foilShare: (id) => Object.values(Store.foilOdds(id)).reduce((s, n) => s + 1 / n, 0),

    /* Roll one pack: one card per slot, any card of the deck, no card twice in one pack.
       Returns [{ id, finish }]: a slot's "holo" / "confetti" (%) is the chance its card comes out in that version, whatever
       the card (only the last slot has them: BUILD-DECISIONS.md). One roll per slot for the card, one for the version. */
    /* Dubbel zien (Gandalf, 7 Dec) is only for substance cards, and only once they have art (there is nothing to double without). */
    dubbelCards: () => DECK.cards.filter((c) => c.substance && c.art && !c.foilOnly && !c.altOf),
    /* opts.noDubbel: a trader's booster (js/market/npcs.js). Only a player's own pack gives a Dubbel zien, or follows the
       Duure rule for shiny Mosjes (data/packs.json shinyMosjePct). */
    roll(packId, opts) {
      const pk = Store.pack(packId), taken = {}, normal = Store.pool(pk), alts = Store.altPool(pk);
      /* The surprise of the Alt Art Booster (Gandalf, 29 Dec 2026: "some randomizer"): one of the normal slots is an extra Alt Art, always a foil. */
      const plain = pk.slots.filter((s) => !s.alt).length, extra = pk.extraAltPct && Store.rng() * 100 < pk.extraAltPct ? Math.floor(Store.rng() * plain) : -1;
      const rare = DECK.cards.filter((c) => c.foilOnly), share = rare.reduce((n, c) => n + Store.foilShare(c.id), 0);
      const cards = pk.slots.map((own, at) => {
        const slot = at === extra ? pk.slots.find((s) => s.alt) : own, pool = slot.alt ? alts : normal;
        const shiny = !!(slot.holo || slot.confetti);
        let r = Store.rng(), c = null;
        /* Foil-only cards (data/packs.json foilOnly): the top of the shiny slot's card roll. */
        if (shiny && share && !slot.alt) {
          if (r >= 1 - share) { let x = 1 - r; c = rare.find((y) => (x -= Store.foilShare(y.id)) <= 0) || rare[rare.length - 1]; }
          else r /= 1 - share;
        }
        if (!c) c = Store.pickWeighted(pk, pool.filter((x) => !taken[x.id]), r);
        let finish = 'normal';
        if (c.foilOnly) {
          const N = Store.foilOdds(c.id), f = Store.rng() * Store.foilShare(c.id);   // which version: each by its own 1 in N
          finish = 'holo';
          for (let x = f, i = 0, v = ['coderegen', 'dubbel', 'wavey', 'confetti', 'grinna', 'woozy', 'holo'].filter((k) => N[k]); i < v.length; i++) { finish = v[i]; if ((x -= 1 / N[v[i]]) < 0) break; }
        } else if (shiny) {
          const all = (P.waveyPct || 0) + (slot.confetti || 0) + (slot.grinna || 0) + (slot.woozy || 0) + (slot.holo || 0);
          const f = Store.rng() * (at === extra ? all : 100);   // the extra Alt Art: only the foil part of the roll
          // One version per card, the rarest first: Dubbel zien (P.dubbelPct), Wavey (P.waveyPct), Confetti, Grinna and Trippy (Alt Arts only), Holo.
          // A Dubbel zien hit swaps this slot's card for a random substance card: one roll per pack, since only this slot has versions.
          // An Alt Art is never a Dubbel zien (it would beat The Protector's price); it has Trippy and Grinna instead.
          const subs = slot.confetti && !slot.alt && !(opts && opts.noDubbel) ? pool.filter((x) => x.substance && x.art && !x.foilOnly && !taken[x.id]) : [];
          const z = subs.length ? P.dubbelPct || 0 : 0;
          const v = z + (slot.confetti ? P.waveyPct || 0 : 0), c1 = v + (slot.confetti || 0), g = c1 + (slot.grinna || 0), w = g + (slot.woozy || 0);
          finish = f < z ? 'dubbel' : f < v ? 'wavey' : f < c1 ? 'confetti' : f < g ? 'grinna' : f < w ? 'woozy' : f < w + (slot.holo || 0) ? 'holo' : 'normal';
          if (finish === 'dubbel') c = subs[Math.floor(f / z * subs.length)];
          else if (finish !== 'normal' && pk.shinyMosjePct !== undefined && !(opts && opts.noDubbel)) {
            // Duure (Gandalf, 15 Dec 2026): a shiny card is a Mosje this often; the same card roll then picks inside that group.
            const mosje = Store.rng() * 100 < pk.shinyMosjePct;
            c = Store.pickWeighted(pk, pool.filter((x) => !taken[x.id] && (x.kind === 'mosje') === mosje), r);
          }
        }
        taken[c.id] = true;
        return { id: c.id, finish };
      });
      // Easiest to pull first, so the best comes last; the shiny copy (Holo, Confetti, Wavey, Dubbel zien) is always last.
      const top = (c) => global.MosjesCopies.rank(c.id, c.finish);
      // An Alt Art comes after every normal card.
      const alt = (c) => (Store.card(c.id).altOf ? 1 : 0);
      return cards.map((c, i) => ({ c, i })).sort((a, b) => alt(a.c) - alt(b.c) || top(a.c) - top(b.c) || Store.weight(b.c.id) - Store.weight(a.c.id) ||
        a.i - b.i).map((x) => x.c);
    },
    /* Open one of your packs: it is removed, its cards go into your collection (saved right away). A full save: nothing. */
    open(packId) {
      const me = Save.me();
      if (!me || !(me.packs[packId] > 0) || !Store.room(Store.pack(packId))) return null;
      const rolled = Store.roll(packId), out = [];
      Save.changeMe((p) => {
        const O = global.MosjesPacksOpened;
        p.stats = Object.assign({}, p.stats, { packsOpened: O.of(p) + 1 });   // counted before its cards go in (js/app/packs-opened.js)
        p.packs[packId] -= 1;
        if (p.packs[packId] <= 0) delete p.packs[packId];
        rolled.forEach(({ id, finish }) => {
          const had = p.collection[id] || 0, mine = global.MosjesOwned.has(p, id);   // a slab counts: not NEW (7 Dec)
          const copy = global.MosjesCopies.add(p, id, finish, null, Store.pack(packId).bestOf, Store.tenPct(Store.pack(packId), id, finish));   // its condition (Duure: best of 2, a shiny Mosje a 10 half the time) is rolled with Math.random, apart from the pack roll
          out.push({ id, uid: copy.uid, kind: Store.card(id).kind, finish, scores: copy.scores, isNew: !mine, count: had + 1 });   // scores: the reveal shows its flaws (Gandalf 6 Dec)
        });
        global.MosjesLedger.event(p, 'open-pack', { pack: packId, free: packId === FREE_ID });
      });
      return { packId, cards: out };
    },

    /* Markup shared by both screens. */
    coins: (n) => '<span class="coins" aria-label="' + n + ' coins">' + global.MosjesCoin.icon('coin-s') + '<b>' + n + '</b><small>coins</small></span>',
    packFace(pk, extra) {
      // The Eclipse booster (js/eclipse/face.js). The Store tile tilts with the holo springs (MosjesHolo.wrap: k .035, d .38, ±10°/±12.5°).
      const face = global.MosjesEclipse.face(pk);
      return '<span class="pack' + (pk.free ? ' free' : '') + (extra ? ' ' + extra : '') + '" aria-hidden="true">' +
        (extra === 'big' ? face : global.MosjesHolo.wrap(face)) + '</span>';
    }
  };

  /* ---------- The Store screen ---------- */
  const BOOSTERS = P.packs.filter(Store.onShelf);   // Eclipse, Frosty, and Alt Art in the place of Duure (30 Dec 2026)
  /* One pack tile (Gandalf, 9 Dec 2026): just the pack, no title (the pack has its own name). Tapping the pack asks how many (js/app/buy-pop.js, the x5 deal is
     in there too: Gandalf, 14 Dec, "keep the pack UI clean"); its price tag is part of that button. The "Cards in this pack" list is hidden on purpose for now: Gandalf
     wants to hear whether players like being surprised (the old list is in git history, commit before this one). */
  function tile(pk, me) {
    const coin = global.MosjesCoin.icon('coin-s');
    return '<section class="booster" data-pack="' + esc(pk.id) + '">' +
      '<button class="packbtn' + (me.coins < pk.price ? ' poor' : '') + '" data-do="buy" aria-label="Buy ' + esc(pk.name) + ', ' + pk.price + ' coins each">' +
        '<span class="bshow">' + Store.packFace(pk) + '</span><span class="tag">' + coin + pk.price + '</span></button>' +
      '<p class="err" role="alert" hidden></p></section>';
  }

  function freeBox(me) {
    if (Store.freeReady(me)) {
      return '<section class="glass freebox ready"><div><b>Free Duure pack ready</b></div>' +
        '<button class="btn primary" data-do="claim">Claim</button></section>';
    }
    const nm = Store.nextFree(Store.now());
    const when = nm.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    return '<section class="glass freebox"><div><b>Free Duure pack claimed</b><small>Next free pack: ' + esc(when) + '</small></div></section>';
  }

  function mine(me) {
    const n = Store.unopened(me);
    if (!n) return '';
    return '<section class="glass mypacks"><div><b>' + n + ' unopened ' + (n === 1 ? 'pack' : 'packs') + '</b></div>' +
      '<button class="btn" data-do="open">Open</button></section>';
  }

  function render(el) {
    const me = Save.me();
    el.innerHTML = '<div class="shell-page store">' +
      global.MosjesHead.bar({ title: 'Shop', cls: 'shop-hd', coins: me.coins }) + global.MosjesCardRoom.warn('shop') +
      '<div class="shop-grid"><div class="shop-main"><div class="shop-packs">' + BOOSTERS.map((pk) => tile(pk, me)).join('') + '</div>' + global.MosjesBoxShop.html(me) + '</div>' +
      '<div class="shop-side">' + freeBox(me) + mine(me) + global.MosjesCardRoom.line() + (global.MosjesSleevesUI ? global.MosjesSleevesUI.door(me) : '') + (global.MosjesLooks ? global.MosjesLooks.door(me) : '') + (global.MosjesAutoOpen ? global.MosjesAutoOpen.door() : '') + global.MosjesHuntUI.door() +
      '</div></div></div>';
    const buy = (pk, n) => {
      const r = Store.buy(pk.id, n);
      if (r.error) {
        const err = el.querySelector('[data-pack="' + pk.id + '"] .err');
        err.textContent = r.error; err.hidden = false;
        return;
      }
      global.MosjesPacks.want(pk.id);
      // Phase 76 (D-12): coins fly off the counter, then the pack drops in on Packs (js/app/fx-travel.js). Off: plain Shell.go.
      global.MosjesTravelFx.buy(el, () => { history.pushState(null, '', '#packs'); Shell.showNow('packs'); }, () => Shell.go('packs'));
    };
    /* A booster box (js/app/box-shop.js): the Shop behind it shows the new coins and packs at once. */
    const boxed = (id) => (what, error) => {
      if (what === 'bought') return render(el);
      if (what === 'open') { global.MosjesPacks.want(id); return Shell.go('packs'); }
      if (what === 'error') { const err = el.querySelector('.shop-boxes .err'); err.textContent = error; err.hidden = false; }
    };
    el.onclick = (ev) => {
      const bx = ev.target.closest('[data-buybox]');
      if (bx) return global.MosjesBoxShop.tap(bx.dataset.buybox, boxed(bx.dataset.buybox));
      const btn = ev.target.closest('[data-do]');
      if (!btn) return;
      const act = btn.dataset.do, box = btn.closest('[data-pack]'), pk = box ? Store.pack(box.dataset.pack) : BOOSTERS[0];
      if (act === 'home') return Shell.go('dashboard');
      if (act === 'open') return Shell.go('packs');
      if (act === 'claim') { Store.claimFree(); global.MosjesPacks.want(DAILY_ID); return Shell.go('packs'); }
      if (act === 'buy') global.MosjesBuyPop.open(pk).then((n) => { if (n) buy(pk, n); });
    };
  }

  Shell.route('store', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave, window.MOSJES_PACKS, window.MOSJES_DECK);
