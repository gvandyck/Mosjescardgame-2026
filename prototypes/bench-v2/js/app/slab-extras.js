/* Bench v2: what a slab can carry besides its card (docs/coin-sinks, phases 2, 4 and 5). They stay with the slab when it is
   sold, bought or listed.
     s.studio   { case: 'frost'|'midnight'|'red'|'gold' }                                              Slab Studio
     s.signedBy 'obby' | 'player'  +  s.sign { x: 0..1, y: 0..1, r: -1..1, at, name (player only), ink: 'gold' (else silver) }    autograph
                placed by its owner since 26 Dec: s.sign { x, y, at, name, font, ink }, no r (js/app/sign-layout.js). Never more than
                6 keys: firestore.rules refuses a Vitrine page with more, so the size sits in the font: 'brush' or 'brush:150' (percent).
     s.ruil     { week, at }                                                                            a Traded Slab
     s.comets   1 | 0     only on a copy for the screen; the player's own list says which slabs wear the Comets boost (js/app/comets.js)
   A slab from the Market or a friend's profile is data from outside: screens read these through here, and still escape
   a signed name. Pure. MosjesSlabExtras: read(s), copy(from, to), isRuil(s),
   hand('brush:150') → { font, size } | null, packHand(font, size) → 'brush:150'. */
(function (global) {
  'use strict';
  const S = () => global.MosjesSinks;
  const num = (v, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : null);
  const nameOf = (n) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, 20) : '');
  const pick = (v, part) => (part.options.indexOf(v) > 0 ? v : part.options[0]);

  function hand(v) {
    const m = typeof v === 'string' && /^([a-z]+)(?::(\d{2,3}))?$/.exec(v), K = S().sign;
    if (!m || K.fonts.indexOf(m[1]) < 0) return null;
    const size = m[2] ? +m[2] : 100;
    return size >= K.sizes[0] && size <= K.sizes[1] ? { font: m[1], size } : null;
  }
  function packHand(font, size) {
    const K = S().sign, n = Math.max(K.sizes[0], Math.min(K.sizes[1], Math.round(+size) || 100));
    return n === 100 ? font : font + ':' + n;
  }

  /* Always the full shape, with the defaults filled in: { case, signedBy, sign, ruil, comets }. */
  function read(s) {
    const C = S().studio, st = (s && s.studio) || {}, g = (s && s.sign) || {};
    const by = s && s.signedBy, name = nameOf(g.name), K = S().sign;
    /* A name that says Obby never counts as an autograph (a made-up one in a saved game is left off): his is Daggoe's alone. */
    const fake = global.MosjesObbyName && global.MosjesObbyName.is(name);
    const signedBy = by === K.trader || (by === K.player && name && !fake) ? by : null;
    const x = num(g.x, 0, 1), y = num(g.y, 0, 1), r = num(g.r, -1, 1);
    const sign = signedBy ? { x: x == null ? 0.5 : x, y: y == null ? 0.5 : y, r: r == null ? 0 : r, at: +g.at || 0 } : null;
    if (signedBy === K.player) { sign.name = name; if (g.ink === 'gold') sign.ink = 'gold'; if (hand(g.font)) { sign.font = g.font; delete sign.r; } }
    return {
      case: pick(st.case, C.case), signedBy, sign,
      ruil: s && s.ruil ? { week: +s.ruil.week || 0, at: +s.ruil.at || 0 } : null,
      /* comets: one of YOUR slabs that wears them (js/app/comets.js keeps the list with the player), or a copy for the
         screen that says so itself (a shared showcase slab, a preview: comets 1 or 0). */
      comets: !!s && (s.comets === 1 || (s.comets !== 0 && !!global.MosjesComets && global.MosjesComets.has(s)))
    };
  }
  /* Put them on another object (a copy for the screen, the shared profile). Defaults are left out. Returns `to`. */
  function copy(from, to) {
    const x = read(from);
    if (x.case !== S().studio.case.options[0]) to.studio = { case: x.case };
    if (x.signedBy) { to.signedBy = x.signedBy; to.sign = x.sign; }
    if (x.ruil) to.ruil = x.ruil;
    if (x.comets) to.comets = 1;
    return to;
  }

  global.MosjesSlabExtras = { read, copy, hand, packHand, isRuil: (s) => !!(s && s.ruil) };
})(typeof window !== 'undefined' ? window : globalThis);
