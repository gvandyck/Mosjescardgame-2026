/* Bench v2: Slab Studio (docs/coin-sinks/PLAN.md phase 2). Pay to change the case colour of one slab.
   A coin sink: it does not change what the slab sells for. Numbers: js/app/sinks-config.js `studio`.
   order = { case: 'clear'|'frost'|'midnight'|'red' }
   MosjesStudio.plan(p, slabId, order)  → { case, price } | { error }     (pure, for the preview)
   MosjesStudio.apply(p, slabId, order) → { price, slab } | { error }     (in a change of the player)
   MosjesStudio.buy(slabId, order)      → the same, for the logged-in player.
   Coins go through MosjesLedger.change(p, -price, 'sink:studio'). */
(function (global) {
  'use strict';
  const C = () => global.MosjesSinks.studio.case;
  const X = () => global.MosjesSlabExtras;
  const locked = (p, level) => !!(level && global.MosjesLevel && global.MosjesLevel.of(p) < level);
  const find = (p, id) => ((p && p.slabs) || []).find((s) => s.id === id) || null;

  function plan(p, slabId, order) {
    const s = find(p, slabId), c = C(), value = order && order.case;
    if (!s) return { error: 'That slab is not in your vault.' };
    if (s.listing) return { error: 'This slab is listed for players. Cancel the listing first.' };
    if (value == null) return { error: 'Nothing to change.' };
    if (c.options.indexOf(value) < 0) return { error: 'That is not one of the choices.' };
    if (value === X().read(s).case) return { error: 'This slab already has ' + c.names[value] + '.' };
    if (locked(p, c.level)) return { error: 'Case colours open at level ' + c.level + '.' };
    return { case: value, price: c.price };
  }

  function apply(p, slabId, order) {
    const r = plan(p, slabId, order);
    if (r.error) return r;
    if (!global.MosjesLedger.change(p, -r.price, 'sink:studio', { slab: slabId })) return { error: 'You need ' + r.price + ' coins.' };
    const s = find(p, slabId);
    if (r.case !== C().options[0]) s.studio = { case: r.case }; else delete s.studio;
    delete s.undo;   // you worked on it: a buy of this slab is final (undoing would put the old slab back on the shelf)
    return { price: r.price, slab: s };
  }

  function buy(slabId, order) {
    let r = { error: 'Sign in first.' };
    global.MosjesSave.changeMe((p) => { r = apply(p, slabId, order); });
    return r;
  }

  global.MosjesStudio = { plan, apply, buy };
})(typeof window !== 'undefined' ? window : globalThis);
