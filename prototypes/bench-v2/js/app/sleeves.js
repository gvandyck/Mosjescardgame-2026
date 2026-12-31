/* Bench v2: play sleeves (Gandalf, 31 Dec 2026: "i wanna use The Protector but don't want it to go to 1.0"; "it should be easy
   to replace worn out sleeves ... and not burden their play speed"). A card in a sleeve takes no damage from a battle; the
   sleeve wears, and when it is worn out the next one from your box goes on by itself. Numbers: sinks-config.js `playSleeves`.
   Save: p.stats.sleeves (a free map in the database rules, like stats.banner) = {
     box    new sleeves you have
     part   [battles used, ...] sleeves that came off a card before they were worn out: they go on again first
     on     { copyUid: battles used }
     all    true = every card in your deck, false = only the cards in `pick`
     pick   { copyUid: 1 }
     auto   true = buy a new pack by itself when the box is empty (only with enough coins)
     look   what they look like (js/app/sleeve-look.js) }
   Too few sleeves: the best cards get them (foil-only, then foils, then the highest grade).
   Pure: p is a Save.changeMe copy; no DOM. */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.playSleeves;
  const int = (n) => Math.max(0, Math.floor(+n || 0));
  const map = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

  function read(p) {
    const s = map(p && p.stats && p.stats.sleeves);
    return { box: int(s.box), part: Array.isArray(s.part) ? s.part.map(int) : [], on: Object.assign({}, map(s.on)), all: s.all !== false,
      pick: Object.assign({}, map(s.pick)), auto: s.auto === true, look: s.look || null };
  }
  const write = (p, s) => { p.stats = Object.assign({}, p.stats, { sleeves: s }); };
  const has = (p) => !!(p && p.stats && p.stats.sleeves);

  const owned = (p) => {
    const out = {};
    Object.keys(p.copies || {}).forEach((id) => p.copies[id].forEach((c) => { if (c.uid) out[c.uid] = { id, copy: c }; }));
    return out;
  };
  const basic = (id) => (G.MOSJES_DECK.cards.find((c) => c.id === id) || {}).energy === 'basic';   // everyone has plenty: last in line
  /* The deck cards that should be in a sleeve, the best one first. */
  function wanted(p, s, own) {
    const K = G.MosjesCopies, grade = (u) => K.gradeOfCopy(own[u].copy), rank = (u) => (basic(own[u].id) ? -1 : K.rank(own[u].id, own[u].copy.finish));
    return (Array.isArray(p.deck) ? p.deck : []).filter((u) => own[u] && (s.all || s.pick[u])).sort((a, b) => rank(b) - rank(a) || grade(b) - grade(a));
  }
  /* A sleeve from the box (used ones first): battles used, or -1 when there is none. */
  function take(s) {
    if (s.part.length) return s.part.splice(s.part.indexOf(Math.max.apply(null, s.part)), 1)[0];
    if (!s.box) return -1;
    s.box -= 1;
    return 0;
  }
  const back = (s, used) => { if (used) s.part.push(used); else s.box += 1; };

  /* Take sleeves off cards that need none any more (out of the deck, sold, in a slab), put them on the ones that do. */
  function fit(p, s) {
    const want = wanted(p, s, owned(p));
    Object.keys(s.on).forEach((u) => { if (want.indexOf(u) < 0) { back(s, int(s.on[u])); delete s.on[u]; } });
    want.forEach((u, i) => {
      if (s.on[u] !== undefined) return;
      let used = take(s);
      if (used < 0) {   // none left: the worst sleeved card gives its sleeve to a better one
        const worse = want.slice(i + 1).reverse().find((x) => s.on[x] !== undefined);
        if (!worse) return;
        used = int(s.on[worse]); delete s.on[worse];
      }
      s.on[u] = used;
    });
    return { want: want.length, bare: want.filter((u) => s.on[u] === undefined).length };
  }

  /* Change something and fit again. fn(s) may change all, pick, auto, look. */
  function change(p, fn) { const s = read(p); fn(s); const r = fit(p, s); write(p, s); return r; }

  /* Buy n packs. { ok, cost } or { error }. */
  function pay(p, s, n) {
    const cost = n * C().price;
    if (!G.MosjesLedger.change(p, -cost, 'sink:sleeve')) return false;
    s.box += n * C().count;
    return true;
  }
  function buy(p, n) {
    n = int(n);
    if (n < 1 || n > C().maxPacks) return { error: 'You can buy 1 to ' + C().maxPacks + ' packs at a time.' };
    const s = read(p), cost = n * C().price;
    if (!pay(p, s, n)) return { error: 'You need ' + (cost - (p.coins || 0)) + ' more coins.' };
    fit(p, s); write(p, s);
    return { ok: true, cost };
  }

  /* One finished battle, for wear.js: hit(uid) for every card that was played → true when its sleeve took the hit.
     null: this player never had a sleeve. */
  function battle(p) {
    if (!has(p)) return null;
    const s = read(p), sum = { held: 0, replaced: 0, bare: 0, bought: 0 };
    const refill = () => { if (s.auto && !s.box && !s.part.length && (p.coins || 0) >= C().price && pay(p, s, 1)) sum.bought += C().count; };
    if (fit(p, s).bare) { refill(); fit(p, s); }
    write(p, s);
    return {
      hit(uid) {
        if (s.on[uid] === undefined) { if (s.all || s.pick[uid]) sum.bare += 1; return false; }
        sum.held += 1;
        s.on[uid] = int(s.on[uid]) + 1;
        if (s.on[uid] >= C().lasts) { delete s.on[uid]; refill(); const next = take(s); if (next >= 0) { s.on[uid] = next; sum.replaced += 1; } }
        return true;
      },
      sum() { const r = fit(p, s); write(p, s); return Object.assign(sum, { left: s.box + s.part.length, short: r.bare }); }
    };
  }

  /* For the screens. best(p): your deck's copies in the order in which they get sleeves, [{ id, copy }]. */
  const best = (p) => { const own = owned(p); return wanted(p, { all: true, pick: {} }, own).map((u) => own[u]); };
  function state(p) {
    const s = read(p), w = wanted(p, s, owned(p)), on = w.filter((u) => s.on[u] !== undefined).length;
    return Object.assign(s, { left: s.box + s.part.length, want: w.length, sleeved: on, bare: w.length - on });
  }

  G.MosjesSleeves = { has, state, best, change, buy, battle };
})(typeof window !== 'undefined' ? window : globalThis);
