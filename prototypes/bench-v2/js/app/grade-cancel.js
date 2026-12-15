/* Bench v2: take a card back from the grader before it is done (Gandalf, 15 Dec 2026: "also have a 'cancel grading' (no refund)").
   The same copy (uid, finish, condition, "got" date) is loose again, the slot is free, no coins change, and it does not count
   as graded. A card that is back already is never cancelled: you reveal it. Its grade is never told here.
   MosjesGradeCancel: take(p, id) = the move on one save (in a changeMe or a Market transaction), button(g), ask(id) → after a yes.
   Online the move is one transaction on the newest save (js/market/fire-grade.js), so two devices can never both do it. */
(function (global) {
  'use strict';
  const BACK = 'This card is back from grading already. Reveal its grade.';
  const GONE = 'This card is not at the grader any more.';

  function take(p, id) {
    const q = (p.slabVault && p.slabVault.grading) || [], i = q.findIndex((g) => g.id === id);
    if (i < 0) return { error: GONE };
    const g = q[i], s = g.slab;
    if (Date.now() >= global.MosjesSlabs.backAt(g)) return { error: BACK };
    q.splice(i, 1);
    /* g.copy = what a slab does not keep of a copy. Cards sent before 15 Dec don't have it: they get a new uid. */
    global.MosjesCopies.put(p, s.cardId, Object.assign({}, g.copy, { finish: s.finish || 'normal', scores: s.scores }));
    global.MosjesTrophyCount.cancelled(p);
    return { cardId: s.cardId };
  }

  const title = (id) => { const d = global.MosjesEngine.def(id); return d.epithet ? d.name + ' · ' + d.epithet : d.name; };
  const button = (g) => '<button class="btn link gr-cancel" data-cancel="' + global.Shell.esc(g.id) + '" aria-label="' +
    global.Shell.esc('Cancel grading of ' + title(g.slab.cardId)) + '">Cancel</button>';

  let busy = false;   // one at a time: a double tap does nothing
  /* Asks first. Resolves to { cardId, text }, { error } or null (kept at the grader). */
  async function ask(id) {
    const g = global.MosjesSlabs.grading().find((x) => x.id === id);
    if (busy) return null;
    if (!g) return { error: GONE };
    busy = true;
    try {
      const name = title(g.slab.cardId);
      const yes = await global.MosjesConfirm.open({ title: 'Cancel grading?', ok: 'Cancel grading', cancel: 'Keep grading', safe: true,
        html: '<p><b>' + global.Shell.esc(name) + '</b> comes back ungraded. ' +
          (g.fee > 0 ? 'The <b>' + g.fee + ' coins</b> you paid are not refunded.' : 'You get no coins back.') + '</p>' });
      if (!yes) return null;
      const r = await global.MarketService.cancelGrading(id);
      return r.error ? r : { cardId: r.cardId, text: name + ' is back in your collection.' };
    } finally { busy = false; }
  }

  global.MosjesGradeCancel = { take, button, ask };
})(window);
