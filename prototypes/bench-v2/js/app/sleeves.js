/* Bench v2: play sleeves (Gandalf, 31 Dec 2026: "i wanna use The Protector but don't want it to go to 1.0"; "it should be easy
   to replace worn out sleeves ... and not burden their play speed"). A card in a sleeve takes no damage from a battle; the
   sleeve wears, and when it is worn out the next one from your box goes on by itself. Numbers: sinks-config.js `playSleeves`.
   Save: p.stats.sleeves (a free map in the database rules, like stats.banner) = {
     box    new sleeves you have
     part   [battles used, ...] sleeves that came off a card before they were worn out: they go on again first
     on     { copyUid: battles used }
     all    true = your deck is in sleeves, false = it isn't
     auto   true = buy a new pack by itself when the box is empty (only with enough coins)
     look   what they look like (js/app/sleeve-look.js) }
   Your whole deck or nothing (Gandalf, 31 Dec 2026: with half a deck in sleeves you would see which cards come next, that is
   cheating). So with too few sleeves for the whole deck no card wears one, until you buy more.
   Pure: p is a Save.changeMe copy; no DOM. */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.playSleeves;
  const int = (n) => Math.max(0, Math.floor(+n || 0));
  const map = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

  function read(p) {
    const s = map(p && p.stats && p.stats.sleeves);
    return { box: int(s.box), part: Array.isArray(s.part) ? s.part.map(int) : [], on: Object.assign({}, map(s.on)), all: s.all !== false, auto: s.auto === true, look: s.look || null };
  }
  const write = (p, s) => { p.stats = Object.assign({}, p.stats, { sleeves: s }); };
  const has = (p) => !!(p && p.stats && p.stats.sleeves);

  const owned = (p) => {
    const out = {};
    Object.keys(p.copies || {}).forEach((id) => p.copies[id].forEach((c) => { if (c.uid) out[c.uid] = { id, copy: c }; }));
    return out;
  };
  /* Your deck's copies that exist (not sold, not in a slab). */
  const inDeck = (p, own) => (Array.isArray(p.deck) ? p.deck : []).filter((u) => own[u]);
  /* A sleeve from the box (used ones first): battles used, or -1 when there is none. */
  function take(s) {
    if (s.part.length) return s.part.splice(s.part.indexOf(Math.max.apply(null, s.part)), 1)[0];
    if (!s.box) return -1;
    s.box -= 1;
    return 0;
  }
  const back = (s, used) => { if (used) s.part.push(used); else s.box += 1; };

  /* Take sleeves off cards that need none any more (out of the deck, sold, in a slab) and put them on the ones that do:
     on every card of the deck, or on none. → { want, short: how many sleeves are missing } */
  function fit(p, s) {
    const want = s.all ? inDeck(p, owned(p)) : [];
    const short = Math.max(0, want.length - s.box - s.part.length - Object.keys(s.on).length);
    Object.keys(s.on).forEach((u) => { if (short || want.indexOf(u) < 0) { back(s, int(s.on[u])); delete s.on[u]; } });
    if (!short) want.forEach((u) => { if (s.on[u] === undefined) s.on[u] = take(s); });
    return { want: want.length, short };
  }

  /* Change something and fit again. fn(s) may change all, auto, look. */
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
     A deck that started the battle in sleeves is safe until its end, also when the last spare one is used up in it.
     null: this player never had a sleeve. */
  function battle(p) {
    if (!has(p)) return null;
    const s = read(p), sum = { held: 0, replaced: 0, bare: 0, bought: 0 };
    const refill = () => { if (s.auto && (p.coins || 0) >= C().price && pay(p, s, 1)) sum.bought += C().count; };
    fit(p, s);
    const began = Object.assign({}, s.on);
    write(p, s);
    return {
      hit(uid) {
        if (began[uid] === undefined) { if (s.all) sum.bare += 1; return false; }
        sum.held += 1;
        if (s.on[uid] === undefined) return true;   // its sleeve wore out in this battle and there was no spare one
        s.on[uid] = int(s.on[uid]) + 1;
        if (s.on[uid] >= C().lasts) { delete s.on[uid]; if (!s.box && !s.part.length) refill(); const next = take(s); if (next >= 0) { s.on[uid] = next; sum.replaced += 1; } }
        return true;
      },
      sum() {
        let r = fit(p, s);
        if (r.short) { refill(); r = fit(p, s); }
        write(p, s);
        return Object.assign(sum, { left: s.box + s.part.length, short: r.short });
      }
    };
  }

  /* For the screens. top(p): the best card of your deck (foil-only, then foils, then the highest grade), { id, copy } or undefined. */
  function top(p) {
    const own = owned(p), K = G.MosjesCopies, rank = (x) => K.rank(x.id, x.copy.finish);
    return inDeck(p, own).map((u) => own[u]).sort((a, b) => rank(b) - rank(a) || K.gradeOfCopy(b.copy) - K.gradeOfCopy(a.copy))[0];
  }
  /* As it is now, with the deck you have now. sleeved: true = your whole deck is in sleeves. */
  function state(p) {
    const s = read(p), r = fit(p, s);
    return Object.assign(s, { left: s.box + s.part.length, want: r.want, short: r.short, sleeved: r.want > 0 && !r.short });
  }

  G.MosjesSleeves = { has, state, top, change, buy, battle };
})(typeof window !== 'undefined' ? window : globalThis);
