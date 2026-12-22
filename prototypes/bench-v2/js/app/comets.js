/* Bench v2: the Comets boost (Gandalf, 22 Dec 2026): the gift for a spliff. One paid spliff = one boost; the player puts it
   on ONE of their slabs, whenever they like. It lies on top of the slab's own foil and stays with the slab when it is sold,
   listed or swapped (s.comets = 1, read and copied by js/app/slab-extras.js). After that the owner can only take it off,
   and that is final: the boost does not come back and can't go on another slab.
   The count: js/app/comet-store.js. The look: js/app/comet-look.js. The screens: js/app/comets-ui.js.
   MosjesComets.left()          boosts still to place, null = not read yet
   MosjesComets.load(again)     reads the count (once a session, unless again) → left
   MosjesComets.got()           boosts ever received, as last read
   MosjesComets.why(slab)       why this slab can't take the comets, '' = it can
   MosjesComets.free(p)         the player's slabs that can take them
   MosjesComets.place(slabId)   → { slab } | { error }   uses one boost, then marks the slab
   MosjesComets.remove(slabId)  → { slab } | { error }   final */
(function (global, Save) {
  'use strict';
  const St = () => global.MosjesCometStore, X = () => global.MosjesSlabExtras;
  const LISTED = 'This slab is listed for players. Cancel the listing first.', GONE = 'That slab is not in your vault.';
  const find = (p, id) => ((p && p.slabs) || []).find((s) => s.id === id) || null;
  let left = null, got = 0;

  async function load(again) {
    if (left != null && !again) return left;
    const c = await St().read();
    if (c) { left = c.got - c.used; got = c.got; }
    return left;
  }
  const why = (s) => (s.listing ? LISTED : X().read(s).comets ? 'This slab already has comets.' : '');
  const free = (p) => ((p && p.slabs) || []).filter((s) => !why(s));

  /* The slab, changed in the player's save. A buy of this slab is final from here (like a case swap: js/app/studio.js). */
  function mark(slabId, on) {
    let out = null;
    Save.changeMe((p) => {
      const s = find(p, slabId);
      if (!s) return;
      if (on) s.comets = 1; else delete s.comets;
      delete s.undo;
      out = s;
    });
    return out;
  }

  async function place(slabId) {
    const s = find(Save.me(), slabId), no = s ? why(s) : GONE;
    if (no) return { error: no };
    const r = await St().use();
    if (r.error) return r;
    if (left != null) left = Math.max(0, left - 1);
    return { slab: mark(slabId, true) };
  }

  function remove(slabId) {
    const s = find(Save.me(), slabId);
    if (!s) return { error: GONE };
    if (s.listing) return { error: LISTED };
    if (!X().read(s).comets) return { error: 'This slab has no comets.' };
    return { slab: mark(slabId, false) };
  }

  global.MosjesComets = { left: () => left, got: () => got, load, why, free, place, remove, reset: () => { left = null; got = 0; } };
})(window, window.MosjesSave);
