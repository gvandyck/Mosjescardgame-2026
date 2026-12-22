/* Bench v2: the Comets boost (Gandalf, 22 Dec 2026): the gift for a spliff. One paid spliff = comets on ONE of your slabs
   at a time; two spliffs = two slabs. You put them on any slab and can move them whenever you like ("you can put it on
   ANY card, you can change it after ... 1 slab per spliff"). Nothing is used up.
   Which slabs wear them is kept with the player, not on the slab: p.slabVault.comets = [slab id, ...]. So a slab that is
   sold or swapped leaves as a normal slab and the comets are free for another one ("comets come off"); a slab that is
   listed for players does not show them while it is listed.
   How many slabs may wear them: js/app/comet-store.js. The look: js/app/comet-look.js. The screens: js/app/comets-ui.js.
   MosjesComets.got()             how many slabs may wear comets, null = not read yet
   MosjesComets.left()            how many of those are free, null = not read yet
   MosjesComets.load(again)       reads the count (once a session, unless again) → left
   MosjesComets.has(slab)         is this one of MY slabs that wears them now?
   MosjesComets.worn(p)           the player's slabs that wear them
   MosjesComets.why(slab)         why this slab can't take the comets, '' = it can
   MosjesComets.free(p)           the player's slabs that can take them
   MosjesComets.place(id, move)   → { slab } | { error }   move: with none free, they come off the slab that had them longest
   MosjesComets.remove(id)        → { slab } | { error } */
(function (global, Save) {
  'use strict';
  const St = () => global.MosjesCometStore;
  const LISTED = 'This slab is listed for players. Cancel the listing first.', GONE = 'That slab is not in your vault.';
  const FULL = 'Your comets are on another slab. Take them off there first.';
  const slabsOf = (p) => (p && p.slabs) || [];
  const find = (p, id) => slabsOf(p).find((s) => s.id === id) || null;
  const ids = (p) => { const l = p && p.slabVault && p.slabVault.comets; return Array.isArray(l) ? l : []; };
  /* In the order they were put on. A listed slab does not count: its comets are off while it is listed. */
  const worn = (p) => ids(p).map((id) => find(p, id)).filter((s) => s && !s.listing);
  const has = (s) => { const p = Save.me(); return !!(s && s.id && p && ids(p).indexOf(s.id) >= 0 && worn(p).some((x) => x.id === s.id)); };
  let got = null;

  const left = () => (got == null ? null : Math.max(0, got - worn(Save.me()).length));
  async function load(again) {
    if (got != null && !again) return left();
    const c = await St().read();
    if (c) got = c.got;
    return left();
  }
  const why = (s) => (s.listing ? LISTED : has(s) ? 'This slab already has comets.' : '');
  const free = (p) => slabsOf(p).filter((s) => !why(s));

  /* The list is written afresh: slabs that are gone or listed fall off it. */
  function keep(next) {
    Save.changeMe((p) => { p.slabVault = p.slabVault || {}; p.slabVault.comets = next(worn(p).map((s) => s.id)).slice(-12); });
  }

  async function place(slabId, move) {
    const s = find(Save.me(), slabId), no = s ? why(s) : GONE;
    if (no) return { error: no };
    const n = await load();
    if (!got) return { error: 'You have no Comets boost.' };
    if (!n && !move) return { error: FULL };
    keep((on) => on.slice(n ? 0 : on.length - got + 1).concat(slabId));
    return { slab: find(Save.me(), slabId) };
  }

  function remove(slabId) {
    const s = find(Save.me(), slabId);
    if (!s) return { error: GONE };
    if (!has(s)) return { error: 'This slab has no comets.' };
    keep((on) => on.filter((id) => id !== slabId));
    return { slab: find(Save.me(), slabId) };
  }

  global.MosjesComets = { left, got: () => got, load, has, worn, why, free, place, remove, reset: () => { got = null; } };
})(window, window.MosjesSave);
