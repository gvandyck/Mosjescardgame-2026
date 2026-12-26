/* Bench v2: paid signing at the Weekend Trader on one device (?local). Only while he is in town; the weekend's count lives
   in the local market world (all players on this device together). Rules: js/app/signing.js.
     signInfo(slabId) → { open, left, free, perWeek, price, prices, blocked }   signSlab(slabId, 'silver'|'gold', look) → { price, slab, left } | { error }
     unsignSlab(slabId, was) → { slab } | { error }: free */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const Local = global.LocalMarketService;
  const G = () => global.MosjesSigning;
  const R = () => global.MosjesRuil;
  const ok = (v) => Promise.resolve(v);
  const week = (no) => {
    const st = W.load();
    return st.signs && st.signs.week === no ? st.signs : { week: no, n: 0 };
  };

  Local.signInfo = function (slabId) {
    W.tick();
    const p = Save.me(), s = ((p && p.slabs) || []).find((x) => x.id === slabId) || null, h = R().hours(W.now());
    return ok({ open: h.open, left: G().left(week(h.week).n), free: G().free(p), perWeek: global.MosjesSinks.sign.perWeek, price: G().price(), prices: global.MosjesSinks.sign.prices, blocked: G().blocked(p, s) });
  };

  Local.signSlab = function (slabId, ink, look) {
    W.tick();
    const h = R().hours(W.now()), signs = week(h.week);
    if (!h.open) return ok({ error: 'Daggoe Van Obby is not in town.' });
    const free = G().free(Save.me()) > 0;
    if (!free && !G().left(signs.n)) return ok({ error: 'No signatures left this weekend.' });
    let r = { error: 'Sign in first.' };
    Save.changeMe((p) => { r = G().apply(p, slabId, W.rng, W.now(), ink, look); });
    if (r.error) return ok(r);
    if (!free) signs.n += 1;
    W.load().signs = signs;
    W.save();
    return ok(Object.assign({ left: G().left(signs.n) }, r));
  };

  Local.unsignSlab = function (slabId, was) {
    let r = { error: 'Sign in first.' };
    Save.changeMe((p) => { r = G().remove(p, slabId, was); });
    return ok(r);
  };
})(window, window.MosjesSave);
