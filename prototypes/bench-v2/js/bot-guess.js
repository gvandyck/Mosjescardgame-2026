/* Bench v2 bot: what a player can't see, guessed (1 Jan 2027). The bot never looks at the other hand, at their deck list or at the order
   of a deck: MosjesBot.world(state, p, seed) → a copy of the board with a made-up hand and deck for them and p's own deck shuffled. */
(function (B, E) {
  'use strict';
  /* n cards they could hold or draw: Energy of the types seen, Mosjes of those types, and other cards that fit. */
  function guess(s, q, n, r) {
    const pl = s.players[q], seen = E.mosjesOf(pl).map((m) => m.id).concat(pl.discard.map((c) => c.id), s.players[1 - q].ko.map((c) => c.id));
    const mos = seen.filter((id) => E.defs[id].kind === 'mosje'), types = mos.map((id) => E.defs[id].type);
    const friends = mos.map((id) => E.friend({ id }));
    const all = E.deck.cards, fits = all.filter((c) => c.kind !== 'mosje' && c.energy !== 'basic' && (!c.onlyFriend || c.onlyFriend.some((f) => friends.indexOf(f) >= 0)) && (!c.onlyType || types.indexOf(c.onlyType) >= 0));
    const ms = all.filter((c) => c.kind === 'mosje' && (!types.length || types.indexOf(c.type) >= 0));
    const pick = (l) => l[Math.floor(E.rand(r) * l.length)], out = [];
    for (let i = 0; i < n; i++) {
      const x = E.rand(r);
      out.push({ uid: 'w' + i, id: x < 0.42 ? 'energy-' + (types.length ? pick(types) : pick(ms).type).toLowerCase() : x < 0.6 ? pick(ms).id : pick(fits).id });
    }
    if (!pl.active && !pl.bench.length && n) out[0].id = pick(ms).id;
    return out;
  }
  /* This board with everything p can't see made up: their hand and deck, the order of p's own deck (except cards p is looking at now),
     and the dice to come. */
  B.world = function (s, p, seed) {
    const w = E.clone(s), q = E.other(p), me = w.players[p], op = w.players[q], f = w.flow || {}, head = w.queue[0] || {};
    w.log = []; w.rng = E.seedFrom(seed);
    const keep = f.top || (head.from === 'deck' && head.show) || [], known = me.deck.filter((c) => keep.indexOf(c.uid) >= 0);
    const rest = me.deck.filter((c) => keep.indexOf(c.uid) < 0).sort((a, b) => (a.uid < b.uid ? -1 : 1));
    me.deck = known.concat(E.shuffle(w, rest));
    const g = guess(w, q, op.hand.length + op.deck.length, w);
    op.hand = g.splice(0, op.hand.length); op.deck = g;
    return w;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
