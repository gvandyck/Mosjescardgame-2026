/* Bench v2: the Weekend Trader on one device (?local), on the local market's clock (so the dev panel can jump to his weekend).
   Rules: js/app/ruil.js.
     ruilVisit() → { week, open, opensAt, closesAt, requests (empty while he is away), done: [slot] }
     ruilTrade(slot, slabIds) → { slab, given } | { error }
   What he took waits in the local market world (held) and goes on the shelf after `holdDays`, on a market catch-up. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const Local = global.LocalMarketService;
  const R = () => global.MosjesRuil;
  const P = () => global.MosjesMarketPrices;
  const ok = (v) => Promise.resolve(v);
  const sellOf = (s) => P().sellFor(W.slabPrice(s), s.grade, s.finish || 'normal');   // this very slab, its No. counted: what the screen adds up
  const cert = () => { if (W.cert) return W.cert(); W.load().cert += 1; return W.load().cert; };

  /* The slabs he has held long enough go on the shelf. */
  function release() {
    const st = W.load(), now = W.now(), due = (st.held || []).filter((h) => h.from <= now);
    if (!due.length) return;
    st.held = st.held.filter((h) => h.from > now);
    due.forEach((h) => h.slabs.forEach((s, i) => st.stock.push(Object.assign(R().shelved(s), { id: 'w-' + h.id + '-' + i, inAt: now }))));
    W.save();
  }
  const tick = W.tick;
  W.tick = function () { const st = tick.apply(this, arguments); release(); return st; };

  Local.ruilVisit = function () {
    W.tick();
    const h = R().hours(W.now());
    return ok(Object.assign(h, { requests: h.open ? R().visit(h.week).requests : [], done: R().done(Save.me(), h.week) }));
  };

  Local.ruilTrade = function (slot, slabIds) {
    W.tick();
    const now = W.now(), h = R().hours(now);
    if (!h.open) return ok({ error: 'Daggoe Van Obby is not in town.' });
    /* Cert and, for a 10, the "No." (the card's Wavey list, js/market/toppers.js): W.mint, like any slab of the local market. */
    const make = (spec) => {
      const s = Object.assign({ id: 's' + now.toString(36) + Math.random().toString(36).slice(2, 6), at: now }, spec);
      if (W.mint) return W.mint(s);
      s.cert = cert();
      return s;
    };
    let r = { error: 'Sign in first.' };
    let who = null;
    Save.changeMe((p) => { who = p.id; r = R().trade(p, { visit: R().visit(h.week), slot, ids: slabIds, sellOf, now, make, rng: W.rng }); });
    if (r.slab) {
      const st = W.load(), days = global.MosjesSinks.ruil.holdDays;
      st.held = (st.held || []).concat({ id: who + '_' + h.week + '_' + slot, from: now + days * global.MosjesMarketTime.DAY, slabs: r.given.map(R().shelved) });
    }
    W.save();
    return ok(r);
  };
})(window, window.MosjesSave);
