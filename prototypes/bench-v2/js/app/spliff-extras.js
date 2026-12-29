/* Bench v2: what a small spliff gives besides Instant gradings (Gandalf, 29 Dec 2026: the 1337 bundle): free signatures or
   Duure packs. They live in the player's own save, which only the player can write, so the PayPal check
   (tools/paypal/spliffs.cjs) can't add them itself: it writes them on spliffs/{orderId} once the payment is real.
   The save remembers the payment (stats.spliffs { orderId: time paid }) in every browser; when the check is done, the extras
   and the forgetting of that payment are ONE change of the save, so a payment never gives twice.
   MosjesSpliffExtras: remember(orderId) · collect() → the presents given now · read(orderId) → the order's document or null. */
(function (global, Save) {
  'use strict';
  const KINDS = ['signs', 'duure'];
  const waiting = () => { const p = Save.me(); return Object.keys((p && p.stats && p.stats.spliffs) || {}); };
  function remember(orderId) {
    Save.changeMe((p) => { p.stats = Object.assign({}, p.stats, { spliffs: Object.assign({}, p.stats && p.stats.spliffs, { [orderId]: Date.now() }) }); });
  }
  async function read(orderId) {
    const A = Save.mode === 'cloud' && Save.cloud && Save.cloud.api();
    if (!A) return null;
    const d = await A.fs.getDoc(A.fs.doc(A.db, 'spliffs/' + orderId));
    return d.exists() ? d.data() : null;
  }
  function settle(orderId, order) {
    const given = [];
    Save.changeMe((p) => {
      const open = Object.assign({}, p.stats && p.stats.spliffs);
      if (!(orderId in open)) return;   // another tab was first
      delete open[orderId];
      p.stats = Object.assign({}, p.stats, { spliffs: open });
      if (order.result !== 'paid') return;
      KINDS.forEach((k) => {
        const n = Math.max(0, order[k] | 0);
        if (!n) return;
        if (k === 'signs') p.stats.freeSigns = (p.stats.freeSigns | 0) + n;
        else p.packs = Object.assign({}, p.packs, { [k]: ((p.packs && p.packs[k]) | 0) + n });
        given.push({ [k]: n });
      });
    });
    return given;
  }
  let busy = false;
  async function collect() {
    if (busy) return [];
    busy = true;
    let given = [];
    try {
      for (const id of waiting()) {
        let order = null;
        try { order = await global.MosjesSpliffExtras.read(id); } catch (e) { console.warn('[spliff]', e); }
        if (order && order.done) given = given.concat(settle(id, order));
      }
    } finally { busy = false; }
    if (given.length) global.MosjesGiftPop.show(given.map((g) => Object.assign({ from: 'Thank you for the spliff' }, g)));
    return given;
  }
  /* Once after the game opens: a payment may have been checked while you were away. Costs nothing without one. */
  let looked = false;
  function look() {
    if (looked || !Save.current() || !global.document.body.dataset.route) return;
    if (!waiting().length || (global.MosjesConfirm && global.MosjesConfirm.isOpen())) return;
    if (['dashboard', 'slabs', 'collection', 'profile'].indexOf(global.Shell.current()) < 0) return;
    looked = true;
    collect();
  }
  global.addEventListener('hashchange', () => setTimeout(look, 600));
  global.addEventListener('load', () => setTimeout(look, 1200));
  global.MosjesSpliffExtras = { remember, collect, read, waiting };
})(window, window.MosjesSave);
