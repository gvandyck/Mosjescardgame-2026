/* Bench v2 app shell: #store, screen 5 (Store) + the pack logic Pack opening (packs.js) uses.
   Numbers come from data/packs.json (window.MOSJES_PACKS); cards from data/deck.json (window.MOSJES_DECK).
   window.MosjesStore: pack, buy, claimFree, freeReady, open (roll + save), plus the pack face markup. */
(function (global, Shell, Save, P, DECK) {
  'use strict';
  const esc = Shell.esc;
  const FREE_ID = P.packs.find((p) => p.free).id;

  const Store = global.MosjesStore = {
    data: P,
    FREE_ID,
    rng: Math.random,              // tests may swap this for a fixed roll
    now: () => new Date(),         // tests may swap this to try another week
    pack: (id) => P.packs.find((p) => p.id === id),
    card: (id) => DECK.cards.find((c) => c.id === id),
    /* The cards a pack can give (9 Dec 2026): its "cards" list, else every card. Foil-only cards keep their own rule (roll). */
    pool: (pk) => (pk && pk.cards ? DECK.cards.filter((c) => pk.cards.indexOf(c.id) >= 0) : DECK.cards.filter((c) => !c.foilOnly)),
    art: (path) => (path ? '../../' + path : null),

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

    /* Buy n packs (1 or the bundle). Returns { ok } or { error }. */
    buy(packId, n) {
      const pk = Store.pack(packId), me = Save.me();
      if (!pk || pk.free || !me) return { error: 'That pack isn’t for sale.' };
      const cost = n === 1 ? pk.price : (pk.bundle && pk.bundle.count === n ? pk.bundle.price : null);
      if (cost == null) return { error: 'You can buy 1 or ' + pk.bundle.count + ' packs.' };
      if (me.coins < cost) return { error: 'You need ' + (cost - me.coins) + ' more coins. Win games to earn coins.' };
      Save.changeMe((p) => { if (global.MosjesLedger.change(p, -cost, 'pack')) p.packs[packId] = (p.packs[packId] || 0) + n; });
      return { ok: true, cost };
    },
    /* Claim today's free pack: it goes to your unopened packs. */
    claimFree() {
      const me = Save.me();
      if (!me || !Store.freeReady(me)) return { error: 'You already have today’s free pack.' };
      Save.changeMe((p) => { p.packs[FREE_ID] = (p.packs[FREE_ID] || 0) + 1; p.daily.packClaimed = Store.day(Store.now()); });
      return { ok: true };
    },

    /* A card's pull weight (Gandalf, 7 Dec 2026: only strength decides it, stronger = rarer): js/market/card-values.js,
       or config.dropWeightOverride. A higher weight is pulled more often; 1 for every card when the values aren't loaded. */
    weight(id) {
      if ((Store.card(id) || {}).foilOnly) return 0.01;   // never drawn by weight (see roll); this only ranks it as the rarest
      const o = global.MosjesMarketConfig && global.MosjesMarketConfig.dropWeightOverride, V = global.MosjesCardValues;
      return (o && o[id]) || (V && V[id] && V[id].weight) || 1;
    },
    /* Pick one card of a pool by weight; r is a roll in [0, 1). */
    pickWeighted(pool, r) {
      let x = r * pool.reduce((s, c) => s + Store.weight(c.id), 0);
      for (const c of pool) { x -= Store.weight(c.id); if (x < 0) return c; }
      return pool[pool.length - 1];
    },
    /* The chance one pack holds a card (0.02 = about 1 in 50 packs). A card sits in a pack at most once, so it is not simply
       slots × share: Rosén's approximation, chance = 1 − e^(−weight × t) with the chances adding up to the number of slots
       (the same sum as tools/make-card-values.cjs). */
    chance(packId, id) {
      const pk = Store.pack(packId);
      if (!pk || !Store.card(id)) return 0;
      if (Store.card(id).foilOnly) return pk.slots.some((s) => s.holo || s.confetti) ? Store.foilShare() : 0;
      if (pk.cards && pk.cards.indexOf(id) < 0) return 0;
      const w = Store.pool(pk).map((c) => Store.weight(c.id)), n = pk.slots.length, sum = (t) => w.reduce((s, x) => s + 1 - Math.exp(-x * t), 0);
      let a = 0, b = 1;
      while (sum(b) < n && b < 1e12) b *= 2;
      for (let i = 0; i < 60; i++) { const t = (a + b) / 2; if (sum(t) < n) a = t; else b = t; }
      return 1 - Math.exp(-Store.weight(id) * a);
    },

    /* The chance a shiny slot holds one given foil-only card, in whatever version. */
    foilShare: () => Object.values(P.foilOnly.oneIn).reduce((s, n) => s + 1 / n, 0),

    /* Roll one pack: one card per slot, any card of the deck, no card twice in one pack.
       Returns [{ id, finish }]: a slot's "holo" / "confetti" (%) is the chance its card comes out in that version, whatever
       the card (only the last slot has them: BUILD-DECISIONS.md). One roll per slot for the card, one for the version. */
    /* Dubbel zien (Gandalf, 7 Dec) is only for substance cards, and only once they have art (there is nothing to double without). */
    dubbelCards: () => DECK.cards.filter((c) => c.substance && c.art && !c.foilOnly),
    /* opts.noDubbel: a trader's booster (js/market/npcs.js). Only a player's own pack gives a Dubbel zien. */
    roll(packId, opts) {
      const pk = Store.pack(packId), taken = {}, pool = Store.pool(pk);
      const rare = DECK.cards.filter((c) => c.foilOnly), share = rare.length * Store.foilShare();
      const cards = pk.slots.map((slot) => {
        const shiny = !!(slot.holo || slot.confetti);
        let r = Store.rng(), c = null;
        /* Foil-only cards (data/packs.json foilOnly): the top of the shiny slot's card roll. */
        if (shiny && share) {
          if (r >= 1 - share) c = rare[Math.min(rare.length - 1, Math.floor((r - (1 - share)) / share * rare.length))];
          else r /= 1 - share;
        }
        if (!c) c = Store.pickWeighted(pool.filter((x) => !taken[x.id]), r);
        let finish = 'normal';
        if (c.foilOnly) {
          const N = P.foilOnly.oneIn, f = Store.rng() * Store.foilShare();   // which version: each by its own 1 in N
          finish = f < 1 / N.wavey ? 'wavey' : f < 1 / N.wavey + 1 / N.confetti ? 'confetti' : 'holo';
        } else if (shiny) {
          const f = Store.rng() * 100;
          // One version per card, the rarest first: Dubbel zien (P.dubbelPct), Wavey (P.waveyPct), Confetti, Holo.
          // A Dubbel zien hit swaps this slot's card for a random substance card: one roll per pack, since only this slot has versions.
          const subs = slot.confetti && !(opts && opts.noDubbel) ? Store.dubbelCards().filter((x) => !taken[x.id] && pool.indexOf(x) >= 0) : [];
          const z = subs.length ? P.dubbelPct || 0 : 0;
          const v = z + (slot.confetti ? P.waveyPct || 0 : 0), c1 = v + (slot.confetti || 0);
          finish = f < z ? 'dubbel' : f < v ? 'wavey' : f < c1 ? 'confetti' : f < c1 + (slot.holo || 0) ? 'holo' : 'normal';
          if (finish === 'dubbel') c = subs[Math.floor(f / z * subs.length)];
        }
        taken[c.id] = true;
        return { id: c.id, finish };
      });
      // Easiest to pull first, so the best comes last; the shiny copy (Holo, Confetti, Wavey, Dubbel zien) is always last.
      const top = (c) => global.MosjesCopies.rank(c.id, c.finish);
      return cards.map((c, i) => ({ c, i })).sort((a, b) => top(a.c) - top(b.c) || Store.weight(b.c.id) - Store.weight(a.c.id) ||
        a.i - b.i).map((x) => x.c);
    },
    /* Open one of your packs: it is removed, its cards go into your collection (saved right away). */
    open(packId) {
      const me = Save.me();
      if (!me || !(me.packs[packId] > 0)) return null;
      const rolled = Store.roll(packId), out = [];
      Save.changeMe((p) => {
        const O = global.MosjesPacksOpened;
        p.stats = Object.assign({}, p.stats, { packsOpened: O.of(p) + 1 });   // counted before its cards go in (js/app/packs-opened.js)
        p.packs[packId] -= 1;
        if (p.packs[packId] <= 0) delete p.packs[packId];
        rolled.forEach(({ id, finish }) => {
          const had = p.collection[id] || 0, mine = global.MosjesOwned.has(p, id);   // a slab counts: not NEW (7 Dec)
          const copy = global.MosjesCopies.add(p, id, finish, null, Store.pack(packId).bestOf);   // its condition (Duure: best of 2) is rolled with Math.random, apart from the pack roll
          out.push({ id, uid: copy.uid, kind: Store.card(id).kind, finish, scores: copy.scores, isNew: !mine, count: had + 1 });   // scores: the reveal shows its flaws (Gandalf 6 Dec)
        });
        global.MosjesLedger.event(p, 'open-pack', { pack: packId, free: packId === FREE_ID });
      });
      return { packId, cards: out };
    },

    /* Markup shared by both screens. */
    coins: (n) => '<span class="coins" aria-label="' + n + ' coins"><i class="coin" aria-hidden="true"></i><b>' + n + '</b><small>coins</small></span>',
    packFace(pk, extra) {
      // The Eclipse booster (js/eclipse/face.js). The Store tile tilts with the holo springs (MosjesHolo.wrap: k .035, d .38, ±10°/±12.5°).
      const face = global.MosjesEclipse.face(pk);
      return '<span class="pack' + (pk.free ? ' free' : '') + (extra ? ' ' + extra : '') + '" aria-hidden="true">' +
        (extra === 'big' ? face : global.MosjesHolo.wrap(face)) + '</span>';
    }
  };

  /* ---------- The Store screen ---------- */
  const BOOSTERS = P.packs.filter((p) => !p.free);   // Eclipse, Frosty, Duure (9 Dec 2026)
  /* The cards a pack can hold, in card-number order. No chances anywhere in the Shop
     (Gandalf, 7 Dec: "remove chances of droprates, makes it more exciting"). */
  const inPack = (pk) => Store.pool(pk).slice().sort((a, b) => a.number - b.number);
  function inside(pk) {
    return '<div class="inrow"><div class="chips">' + inPack(pk).map((c) => '<span class="chip">' + esc(c.name) + '</span>').join('') + '</div></div>';
  }
  /* One pack tile: face, price, Buy 1 (and the bundle, if it has one), and its own card list. */
  function tile(pk, me) {
    const b = pk.bundle, list = inPack(pk);
    return '<section class="glass booster" data-pack="' + esc(pk.id) + '">' +
      '<div class="bshow">' + Store.packFace(pk) + '</div>' +
      '<div class="binfo"><p class="eyebrow">Booster</p><h3>' + esc(pk.name) + '</h3>' +
      '<p class="what">' + pk.slots.length + ' cards</p>' +
      '<div class="buy"><button class="btn buy1' + (Store.freeReady(me) ? '' : ' primary') + '" data-do="buy1"' + (me.coins < pk.price ? ' disabled' : '') + '>Buy 1 · <i class="coin" aria-hidden="true"></i>' + pk.price + '</button>' +
      (b ? '<button class="btn buy5" data-do="buy5"' + (me.coins < b.price ? ' disabled' : '') + '>Buy ' + b.count + ' · <i class="coin" aria-hidden="true"></i>' + b.price +
        '<small>save ' + (pk.price * b.count - b.price) + '</small></button>' : '') + '</div>' +
      '<p class="err" role="alert" hidden></p>' +
      '<details class="inside"><summary><h3>Cards in this pack</h3><span class="btn small"><span class="see">See all ' + list.length + ' cards</span><span class="hide">Hide</span></span></summary>' + inside(pk) + '</details>' +
      '</div></section>';
  }

  function freeBox(me) {
    const fp = Store.pack(FREE_ID);
    if (Store.freeReady(me)) {
      return '<section class="glass freebox ready"><div><b>Free pack ready</b><small>' + fp.slots.length + ' cards</small></div>' +
        '<button class="btn primary" data-do="claim">Claim</button></section>';
    }
    const nm = Store.nextFree(Store.now());
    const when = nm.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    return '<section class="glass freebox"><div><b>Free pack claimed</b><small>Next free pack: ' + esc(when) + '</small></div></section>';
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
      global.MosjesHead.bar({ title: 'Shop', cls: 'shop-hd', coins: me.coins }) +
      '<div class="shop-grid"><div class="shop-packs">' + BOOSTERS.map((pk) => tile(pk, me)).join('') + '</div>' +
      '<div class="shop-side">' + freeBox(me) + mine(me) + (global.MosjesLooks ? global.MosjesLooks.door(me) : '') +
      '</div></div></div>';
    el.onclick = (ev) => {
      const btn = ev.target.closest('[data-do]');
      if (!btn) return;
      const act = btn.dataset.do, box = btn.closest('[data-pack]'), pk = box ? Store.pack(box.dataset.pack) : BOOSTERS[0];
      const err = (box || el).querySelector('.err'), b = pk.bundle;
      if (act === 'home') return Shell.go('dashboard');
      if (act === 'open') return Shell.go('packs');
      if (act === 'claim') { Store.claimFree(); global.MosjesPacks.want(FREE_ID); return Shell.go('packs'); }
      if (act === 'buy1' || act === 'buy5') {
        const r = Store.buy(pk.id, act === 'buy1' ? 1 : b.count);
        if (r.error) { err.textContent = r.error; err.hidden = false; return; }
        global.MosjesPacks.want(pk.id);
        // Phase 76 (D-12): coins fly off the counter, then the pack drops in on Packs (js/app/fx-travel.js). Off: plain Shell.go.
        global.MosjesTravelFx.buy(el, () => { history.pushState(null, '', '#packs'); Shell.showNow('packs'); }, () => Shell.go('packs'));
      }
    };
  }

  Shell.route('store', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave, window.MOSJES_PACKS, window.MOSJES_DECK);
