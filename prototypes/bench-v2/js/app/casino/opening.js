/* When the ObbyCasino opens (Gandalf, 27 Dec 2026: "Put a count down til 2115"). Until then Daggoe counts down on Home and
   #casino sends you Home. After that this file changes nothing. MosjesCasinoOpening: AT, left(now) in ms, text(ms) → "12:05". */
(function (G) {
  'use strict';
  const AT = Date.parse('2026-12-27T21:15:00+01:00');
  const two = (n) => String(n).padStart(2, '0');
  const O = G.MosjesCasinoOpening = {
    AT,
    left: (now) => Math.max(0, O.AT - (now === undefined ? Date.now() : now)),
    text(ms) { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + two(m) : m) + ':' + two(s % 60); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
