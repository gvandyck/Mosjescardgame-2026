/* Bench v2: which foils stop the admin's auto opener (Gandalf, 25 Dec 2026: "select on what foil the auto packer stops, the admin one").
   Any mix of Holo, Confetti, Wavey and Fuzzy, or none; Confetti, Wavey and Fuzzy until he picks. Kept on this device only, like the
   Auto speed. A foil-only card (The Protector, about 1 in 20,000 packs) always stops it. The buttons: js/app/auto-open.js.
   The players' Auto button on #packs does not read this: it keeps MosjesAutoRun.rare. */
(function (G) {
  'use strict';
  const LIST = ['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel'];
  const START = ['woozy', 'grinna', 'confetti', 'wavey', 'dubbel'];
  const KEY = 'mosjes.bench.autoFoils';
  let picked = read();

  function read() {
    try {
      const saved = JSON.parse(G.localStorage.getItem(KEY));
      return Array.isArray(saved) ? LIST.filter((f) => saved.includes(f)) : START;
    } catch (e) { return START; }
  }
  const has = (f) => picked.includes(f);
  function toggle(f) {
    picked = LIST.filter((x) => (x === f ? !has(x) : has(x)));
    try { G.localStorage.setItem(KEY, JSON.stringify(picked)); } catch (e) { /* private mode: this visit only */ }
  }
  const stops = (c) => has(c.finish) || (c.finish !== 'normal' && !!G.MosjesStore.card(c.id).foilOnly);

  G.MosjesAutoFoils = { LIST, has, toggle, stops };
})(window);
