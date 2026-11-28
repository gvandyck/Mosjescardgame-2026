/* Bench v2 engine: shared helpers (state lookup, RNG, log).
   Classic script: everything hangs off globalThis.MosjesEngine so it runs
   in the browser with no build step and in Node (tests) through vm. */
(function (E) {
  'use strict';

  /* Seeded RNG (mulberry32). The RNG state lives in the game state, so a seed replays the same game. */
  E.rand = function (s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  E.die = (s) => 1 + Math.floor(E.rand(s) * 6);
  E.shuffle = function (s, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(E.rand(s) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  E.seedFrom = function (text) {
    let h = 2166136261;
    for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h | 0;
  };

  /* Card definitions by id (set by setDeck). */
  E.defs = {};
  E.setDeck = function (deck) {
    E.deck = deck;
    E.defs = {};
    deck.cards.forEach((c) => { E.defs[c.id] = c; });
  };
  E.def = (instOrId) => E.defs[typeof instOrId === 'string' ? instOrId : instOrId.id];

  E.other = (p) => 1 - p;
  E.clone = (s) => JSON.parse(JSON.stringify(s));
  E.mosjesOf = (pl) => (pl.active ? [pl.active] : []).concat(pl.bench);
  E.energyCount = (pl) => E.mosjesOf(pl).reduce((n, m) => n + m.energy.length, 0);

  /* Find a Mosje in play by uid: { p, mos, where: 'active' | 'bench', index } */
  E.findMos = function (s, uid) {
    for (let p = 0; p < 2; p++) {
      const pl = s.players[p];
      if (pl.active && pl.active.uid === uid) return { p, mos: pl.active, where: 'active', index: 0 };
      const i = pl.bench.findIndex((m) => m.uid === uid);
      if (i >= 0) return { p, mos: pl.bench[i], where: 'bench', index: i };
    }
    return null;
  };
  E.handCard = (pl, uid) => pl.hand.find((c) => c.uid === uid);
  E.takeFromHand = function (pl, uid) {
    const i = pl.hand.findIndex((c) => c.uid === uid);
    if (i < 0) throw new Error('Card not in hand: ' + uid);
    return pl.hand.splice(i, 1)[0];
  };

  /* Display name: "Jeffrey" for Mosjes, card name otherwise. */
  E.nm = (inst) => E.def(inst).name;
  E.full = (inst) => { const d = E.def(inst); return d.epithet ? d.name + ', ' + d.epithet : d.name; };

  /* Log entry: tagged with turn and player so the UI can build a recap of a turn. */
  E.log = function (s, text, opts) {
    s.log.push({ n: s.log.length, t: s.turn, p: opts && opts.p !== undefined ? opts.p : s.current, text, big: !!(opts && opts.big) });
  };

  E.draw = function (s, p, n) {
    const pl = s.players[p];
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      if (!pl.deck.length) { E.log(s, pl.name + "'s deck is empty: no draw.", { p }); break; }
      pl.hand.push(pl.deck.shift());
      drawn++;
    }
    return drawn;
  };

  /* Type triangle: Physical > Digital > Creative > Physical */
  E.BEATS = { Physical: 'Digital', Digital: 'Creative', Creative: 'Physical' };
  E.beats = (a, b) => E.BEATS[a] === b;
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
