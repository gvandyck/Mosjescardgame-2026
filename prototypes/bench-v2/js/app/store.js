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
    freeReady(p) {
      const last = p && p.daily && p.daily.packClaimed;
      return !last || last < Store.day(Store.monday(Store.now()));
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
    /* Claim this week's free pack: it goes to your unopened packs. */
    claimFree() {
      const me = Save.me();
      if (!me || !Store.freeReady(me)) return { error: 'You already have this week’s free pack.' };
      Save.changeMe((p) => { p.packs[FREE_ID] = (p.packs[FREE_ID] || 0) + 1; p.daily.packClaimed = Store.day(Store.now()); });
      return { ok: true };
    },

    /* Roll one pack: one card per slot, lowest rarity first, no card twice in one pack. */
    roll(packId) {
      const pk = Store.pack(packId), taken = {};
      const cards = pk.slots.map((slot) => {
        let x = Store.rng() * 100, rar = null;
        for (const k of Object.keys(slot.odds)) { x -= slot.odds[k]; if (x < 0) { rar = k; break; } }
        if (!rar) rar = Object.keys(slot.odds).pop();
        let pool = DECK.cards.filter((c) => P.rarity[c.id] === rar && !taken[c.id]);
        if (!pool.length) pool = DECK.cards.filter((c) => P.rarity[c.id] === rar);
        const c = pool[Math.min(pool.length - 1, Math.floor(Store.rng() * pool.length))];
        taken[c.id] = true;
        return c.id;
      });
      return cards.sort((a, b) => Store.rarityOf(a).rank - Store.rarityOf(b).rank);
    },
    /* Open one of your packs: it is removed, its cards go into your collection (saved right away). */
    open(packId) {
      const me = Save.me();
      if (!me || !(me.packs[packId] > 0)) return null;
      const ids = Store.roll(packId), out = [];
      Save.changeMe((p) => {
        p.packs[packId] -= 1;
        if (p.packs[packId] <= 0) delete p.packs[packId];
        ids.forEach((id) => {
          const had = p.collection[id] || 0;
          p.collection[id] = had + 1;
          out.push({ id, rarity: P.rarity[id], isNew: had === 0, count: had + 1 });
        });
      });
      return { packId, cards: out };
    },

    /* Markup shared by both screens. */
    coins: (n) => '<span class="coins" aria-label="' + n + ' coins"><i class="coin" aria-hidden="true"></i><b>' + n + '</b><small>coins</small></span>',
    rarityTag: (id) => { const r = RAR[id]; return '<span class="rtag r-' + r.id + '">' + r.symbol + ' ' + esc(r.name) + '</span>'; },
    packFace(pk, extra) {
      const art = Store.art(pk.art);
      return '<span class="pack' + (pk.free ? ' free' : '') + (extra ? ' ' + extra : '') + '" aria-hidden="true">' +
        (art ? '<img src="' + esc(art) + '" alt="" style="object-position:' + esc(pk.artPos || '50% 30%') + '">' : '') +
        '<span class="foil"></span><span class="tear">TEAR HERE</span>' +
        '<span class="pname"><b>MOSJES</b><small>' + esc(pk.name) + '</small><i>' + pk.slots.length + ' cards</i></span></span>';
    }
  };

  /* ---------- The Store screen ---------- */
  const BOOSTER = P.packs.find((p) => !p.free);
  const pct = (n) => n + '%';

  function oddsRows(pk) {
    // Per rarity: how many cards of it a pack always has, or the chance for the last card.
    const sure = {}, chance = {};
    pk.slots.forEach((s) => {
      const keys = Object.keys(s.odds);
      if (keys.length === 1) sure[keys[0]] = (sure[keys[0]] || 0) + 1;
      else keys.forEach((k) => { chance[k] = s.odds[k]; });
    });
    return P.rarities.filter((r) => sure[r.id] || chance[r.id]).map((r) => {
      const label = sure[r.id] ? sure[r.id] + (sure[r.id] === 1 ? ' card' : ' cards') : pct(chance[r.id]) + ' last card';
      const w = sure[r.id] ? 100 : chance[r.id];
      return '<li><span class="rtag r-' + r.id + '">' + r.symbol + ' ' + esc(r.name) + '</span>' +
        '<span class="obar"><i class="r-' + r.id + '" style="width:' + w + '%"></i></span><span class="val">' + label + '</span></li>';
    }).join('');
  }

  function inside(pk) {
    const rars = {};
    pk.slots.forEach((s) => Object.keys(s.odds).forEach((k) => { rars[k] = true; }));
    return P.rarities.filter((r) => rars[r.id]).map((r) => {
      const names = DECK.cards.filter((c) => P.rarity[c.id] === r.id).map((c) => '<span class="chip">' + esc(c.name) + '</span>').join('');
      return '<div class="inrow"><span class="rtag r-' + r.id + '">' + r.symbol + ' ' + esc(r.name) + '</span><div class="chips">' + names + '</div></div>';
    }).join('');
  }

  function freeBox(me) {
    const fp = Store.pack(FREE_ID);
    if (Store.freeReady(me)) {
      return '<section class="glass freebox ready"><div><b>Free pack ready</b><small>' + fp.slots.length + ' cards · a new one every Monday</small></div>' +
        '<button class="btn primary" data-do="claim">Claim</button></section>';
    }
    const nm = Store.nextMonday(Store.now());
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
      '<header class="shop-hd"><button class="btn ghost back" data-do="home" aria-label="Back to the dashboard">‹</button>' +
      '<h2>Shop</h2>' + Store.coins(me.coins) + '</header>' +
      '<p class="earn">Earn coins by winning battles.</p>' +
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
        '<p class="small">Cards come out lowest first, so the best card is always last. Extra copies stay in your collection.</p></section>' +
        '<section class="glass inside"><h3>Cards in this pack</h3>' + inside(pk) + '</section>' +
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
        Shell.go('packs');
      }
    };
  }

  Shell.route('store', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave, window.MOSJES_PACKS, window.MOSJES_DECK);
