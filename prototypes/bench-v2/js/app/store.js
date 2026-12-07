/* Bench v2 app shell: #store, screen 5 (Store) + the pack logic Pack opening (packs.js) uses.
   Numbers come from data/packs.json (window.MOSJES_PACKS); cards from data/deck.json (window.MOSJES_DECK).
   window.MosjesStore: rarityOf, pack, buy, claimFree, freeReady, open (roll + save), plus the pack face markup. */
(function (global, Shell, Save, P, DECK) {
  'use strict';
  const esc = Shell.esc;
  const RAR = {};
  P.rarities.forEach((r) => { RAR[r.id] = r; });
  const FREE_ID = P.packs.find((p) => p.free).id;

  const Store = global.MosjesStore = {
    data: P,
    FREE_ID,
    rng: Math.random,              // tests may swap this for a fixed roll
    now: () => new Date(),         // tests may swap this to try another week
    rarity: (id) => RAR[id],
    rarityOf: (cardId) => RAR[P.rarity[cardId]],
    pack: (id) => P.packs.find((p) => p.id === id),
    card: (id) => DECK.cards.find((c) => c.id === id),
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
      Save.changeMe((p) => { p.coins -= cost; p.packs[packId] = (p.packs[packId] || 0) + n; });
      return { ok: true, cost };
    },
    /* Claim today's free pack: it goes to your unopened packs. */
    claimFree() {
      const me = Save.me();
      if (!me || !Store.freeReady(me)) return { error: 'You already have today’s free pack.' };
      Save.changeMe((p) => { p.packs[FREE_ID] = (p.packs[FREE_ID] || 0) + 1; p.daily.packClaimed = Store.day(Store.now()); });
      return { ok: true };
    },

    /* A card's drop weight inside its rarity (Gandalf, 6 Dec 2026): js/market/card-values.js, or config.dropWeightOverride.
       A higher weight is pulled more often; 1 for every card when the values aren't loaded (then all are equal, as before). */
    weight(id) {
      const o = global.MosjesMarketConfig && global.MosjesMarketConfig.dropWeightOverride, V = global.MosjesCardValues;
      return (o && o[id]) || (V && V[id] && V[id].weight) || 1;
    },
    /* Pick one card of a pool by weight; r is a roll in [0, 1). */
    pickWeighted(pool, r) {
      let x = r * pool.reduce((s, c) => s + Store.weight(c.id), 0);
      for (const c of pool) { x -= Store.weight(c.id); if (x < 0) return c; }
      return pool[pool.length - 1];
    },
    /* How many copies of a card one pack gives on average (0.02 = about 1 in 50 packs). */
    chance(packId, id) {
      const pk = Store.pack(packId), t = P.rarity[id];
      if (!pk || !t) return 0;
      const sum = DECK.cards.filter((c) => P.rarity[c.id] === t).reduce((s, c) => s + Store.weight(c.id), 0);
      return pk.slots.reduce((s, sl) => s + (sl.odds[t] || 0) / 100 * Store.weight(id) / sum, 0);
    },

    /* Roll one pack: one card per slot, lowest rarity first, no card twice in one pack.
       Returns [{ id, finish }]: a slot's "holo" / "confetti" (%) is the chance its card comes out in that finish,
       whatever its rarity (only the last slot has them: BUILD-DECISIONS.md). One roll per slot, Confetti first. */
    roll(packId) {
      const pk = Store.pack(packId), taken = {};
      const cards = pk.slots.map((slot) => {
        let x = Store.rng() * 100, rar = null;
        for (const k of Object.keys(slot.odds)) { x -= slot.odds[k]; if (x < 0) { rar = k; break; } }
        if (!rar) rar = Object.keys(slot.odds).pop();
        let pool = DECK.cards.filter((c) => P.rarity[c.id] === rar && !taken[c.id]);
        if (!pool.length) pool = DECK.cards.filter((c) => P.rarity[c.id] === rar);
        let c = Store.pickWeighted(pool, Store.rng());   // stronger cards come out less often (js/market/card-values.js)
        let finish = 'normal';
        if (slot.holo || slot.confetti) {
          const f = Store.rng() * 100;
          // One finish per card, the rarest first: Vissa (P.vissaPct, not listed in the drop rates), Confetti, Holo.
          const v = slot.confetti ? P.vissaPct || 0 : 0, c1 = v + (slot.confetti || 0);
          finish = f < v ? 'vissa' : f < c1 ? 'confetti' : f < c1 + (slot.holo || 0) ? 'holo' : 'normal';
        }
        // A Confetti or Vissa can be ANY card of the deck, a Common too (Gandalf, 6 Dec 2026): it re-picks from the whole pool by drop weight.
        if (finish === 'confetti' || finish === 'vissa') {
          const all = DECK.cards.filter((x) => !taken[x.id]);
          if (all.length) c = Store.pickWeighted(all, Store.rng());
        }
        taken[c.id] = true;
        return { id: c.id, finish };
      });
      // Lowest rarity first; a foil goes after a normal card of the same rarity; a Confetti copy is the best card, always last.
      const F = global.MosjesCopies.FINISH_RANK, top = (c) => ({ confetti: 1, vissa: 2 }[c.finish] || 0);
      return cards.map((c, i) => ({ c, i })).sort((a, b) => top(a.c) - top(b.c) || Store.rarityOf(a.c.id).rank - Store.rarityOf(b.c.id).rank ||
        F[a.c.finish] - F[b.c.finish] || a.i - b.i).map((x) => x.c);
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
          const had = p.collection[id] || 0;
          const copy = global.MosjesCopies.add(p, id, finish);   // its condition is rolled with Math.random, apart from the pack roll
          out.push({ id, uid: copy.uid, rarity: P.rarity[id], finish, scores: copy.scores, isNew: had === 0, count: had + 1 });   // scores: the reveal shows its flaws (Gandalf 6 Dec)
        });
      });
      return { packId, cards: out };
    },

    /* Markup shared by both screens. */
    coins: (n) => '<span class="coins" aria-label="' + n + ' coins"><i class="coin" aria-hidden="true"></i><b>' + n + '</b><small>coins</small></span>',
    rarityTag: (id) => { const r = RAR[id]; return '<span class="rtag r-' + r.id + '">' + r.symbol + ' ' + esc(r.name) + '</span>'; },
    packFace(pk, extra) {
      // The Eclipse booster (js/eclipse/face.js). The Store tile tilts with the holo springs (MosjesHolo.wrap: k .035, d .38, ±10°/±12.5°).
      const face = global.MosjesEclipse.face(pk);
      return '<span class="pack' + (pk.free ? ' free' : '') + (extra ? ' ' + extra : '') + '" aria-hidden="true">' +
        (extra === 'big' ? face : global.MosjesHolo.wrap(face)) + '</span>';
    }
  };

  /* ---------- The Store screen ---------- */
  const BOOSTER = P.packs.find((p) => !p.free);
  const pct = (n) => n + '%';

  const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
  function oddsRows(pk) {
    // Per rarity: how many cards of it a pack always has, plus the chance in each mixed slot ("50% 4th card").
    // Then the finishes: the chance a slot's card comes out Holo or Confetti (any card can).
    const n = pk.slots.length, sure = {}, chance = {};
    const slotName = (i) => (i === n - 1 ? 'last' : ORD[i]);
    pk.slots.forEach((s, i) => {
      const keys = Object.keys(s.odds);
      if (keys.length === 1) sure[keys[0]] = (sure[keys[0]] || 0) + 1;
      else keys.forEach((k) => { (chance[k] = chance[k] || []).push({ p: s.odds[k], at: slotName(i) }); });
    });
    const row = (cls, tag, w, label) => '<li><span class="rtag ' + cls + '">' + tag + '</span>' +
      '<span class="obar"><i class="' + cls + '" style="width:' + w + '%"></i></span><span class="val">' + label + '</span></li>';
    const rows = P.rarities.filter((r) => sure[r.id] || chance[r.id]).map((r) => {
      const bits = [];
      if (sure[r.id]) bits.push(sure[r.id] + (sure[r.id] === 1 ? ' card' : ' cards'));
      (chance[r.id] || []).forEach((c) => bits.push(pct(c.p) + ' ' + c.at + ' card'));
      const w = sure[r.id] ? 100 : Math.max.apply(null, chance[r.id].map((c) => c.p));
      return row('r-' + r.id, r.symbol + ' ' + esc(r.name), w, bits.join(' + '));
    });
    pk.slots.forEach((s, i) => { if (s.holo) rows.push(row('r-holo', '✦ Holo', s.holo, pct(s.holo) + ' ' + slotName(i) + ' card')); });
    pk.slots.forEach((s, i) => { if (s.confetti) rows.push(row('r-confetti', '✦ Confetti', Math.max(2, s.confetti), pct(s.confetti) + ' ' + slotName(i) + ' card')); });
    return rows.join('');
  }

  /* A card's chance per pack: "2.3%" (one decimal under 10%), never "0%". */
  const chancePct = (p) => { const n = p * 100; return (n >= 10 ? Math.round(n) : Math.max(0.1, Math.round(n * 10) / 10)) + '%'; };
  function inside(pk) {
    const rars = {};
    pk.slots.forEach((s) => Object.keys(s.odds).forEach((k) => { rars[k] = true; }));
    return P.rarities.filter((r) => rars[r.id]).map((r) => {
      // Per card: the chance a pack has it, rarest first (stronger cards are harder to pull).
      const list = DECK.cards.filter((c) => P.rarity[c.id] === r.id).map((c) => ({ c, p: Store.chance(pk.id, c.id) })).sort((a, b) => a.p - b.p);
      const names = list.map((x) => '<span class="chip">' + esc(x.c.name) + ' <small>' + chancePct(x.p) + '</small></span>').join('');
      return '<div class="inrow"><span class="rtag r-' + r.id + '">' + r.symbol + ' ' + esc(r.name) + '</span><div class="chips">' + names + '</div></div>';
    }).join('');
  }

  function freeBox(me) {
    const fp = Store.pack(FREE_ID);
    if (Store.freeReady(me)) {
      return '<section class="glass freebox ready"><div><b>Free pack ready</b><small>' + fp.slots.length + ' cards · a new one every ' + ((global.MosjesMarketConfig || {}).cycle === 'week' ? 'Monday' : 'day') + '</small></div>' +
        '<button class="btn primary" data-do="claim">Claim</button></section>';
    }
    const nm = Store.nextFree(Store.now());
    const when = nm.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    return '<section class="glass freebox"><div><b>Free pack claimed</b><small>Next free pack: ' + esc(when) + '</small></div></section>';
  }

  function mine(me) {
    const n = Store.unopened(me);
    if (!n) return '';
    return '<section class="glass mypacks"><div><b>' + n + ' unopened ' + (n === 1 ? 'pack' : 'packs') + '</b><small>Open them now or later</small></div>' +
      '<button class="btn primary" data-do="open">Open</button></section>';
  }

  function render(el) {
    const me = Save.me(), pk = BOOSTER, b = pk.bundle;
    el.innerHTML = '<div class="shell-page store">' +
      global.MosjesHead.bar({ title: 'Shop', cls: 'shop-hd', coins: me.coins }) +
      
      '<div class="shop-grid">' +
      '<section class="glass booster">' +
        '<div class="bshow">' + Store.packFace(pk) + '</div>' +
        '<div class="binfo"><p class="eyebrow">Booster</p><h3>' + esc(pk.name) + '</h3><p class="blurb">' + esc(pk.blurb) + '.</p>' +
        '<p class="what">' + pk.slots.length + ' cards · 1 Rare or better at the end</p>' +
        '<div class="buy"><button class="btn buy1" data-do="buy1"' + (me.coins < pk.price ? ' disabled' : '') + '>Buy 1 · <i class="coin" aria-hidden="true"></i>' + pk.price + '</button>' +
        '<button class="btn buy5" data-do="buy5"' + (me.coins < b.price ? ' disabled' : '') + '>Buy ' + b.count + ' · <i class="coin" aria-hidden="true"></i>' + b.price +
        '<small>save ' + (pk.price * b.count - b.price) + '</small></button></div>' +
        '<p class="err" role="alert" hidden></p></div>' +
      '</section>' +
      '<div class="shop-side">' + freeBox(me) + mine(me) +
        '<section class="glass odds"><h3>Drop rates</h3><ul>' + oddsRows(pk) + '</ul>' +
        '</section>' +
        '<details class="glass inside"><summary><h3>Cards in this pack</h3><span class="btn small"><span class="see">See all ' + DECK.cards.length + ' cards</span><span class="hide">Hide</span></span></summary>' + inside(pk) + '</details>' +
      '</div></div></div>';
    el.onclick = (ev) => {
      const btn = ev.target.closest('[data-do]');
      if (!btn) return;
      const act = btn.dataset.do, err = el.querySelector('.err');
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
