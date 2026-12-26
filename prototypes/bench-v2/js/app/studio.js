/* Bench v2: Slab Studio (docs/coin-sinks/PLAN.md phase 2). Pay to change the case colour of one slab.
   A coin sink. Numbers: js/app/sinks-config.js `studio`. The screen: js/app/studio-ui.js.
   Every swap, also back to Clear, has a chance the card gets damaged: half a grade lower, and a 10 loses its "No."
   (Gandalf, 8 Dec). The number stays taken: the Market's list of numbers (js/market/toppers.js) is only added to, and it
   goes on the list of broken numbers, so the next number left is worth more (js/market/low-no.js).
   order = { case: 'clear'|'frost'|'midnight'|'red'|'gold' }
   MosjesStudio.price(case)             → coins for a swap to that case (gold = Spiegelgoud 2,000, the rest 500: sinks-config `prices`)
   MosjesStudio.risk(slab)              → { chance, from, to, no } | null  (what a swap could cost; no = the "No." or 0)
   MosjesStudio.plan(p, slabId, order)  → { case, price, risk } | { error }          (pure, for the preview)
   MosjesStudio.apply(p, slabId, order) → { price, slab, damaged } | { error }       (in a change of the player)
   MosjesStudio.buy(slabId, order)      → the same, for the logged-in player.        damaged = the risk that hit, or null
   MosjesStudio.rng                     the dice (tests set it).
   Coins go through MosjesLedger.change(p, -price, 'sink:studio'). */
(function (global) {
  'use strict';
  const C = () => global.MosjesSinks.studio.case;
  const X = () => global.MosjesSlabExtras;
  const locked = (p, level) => !!(level && global.MosjesLevel && global.MosjesLevel.of(p) < level);
  const find = (p, id) => ((p && p.slabs) || []).find((s) => s.id === id) || null;

  /* What a swap to this case costs: its own price (Spiegelgoud), else the normal one. */
  const price = (value) => { const c = C(), own = c.prices && c.prices[value]; return own > 0 ? own : c.price; };

  function risk(s) {
    const r = C().risk, from = +(s && s.grade) || 0, to = Math.max(1, from - r.step);
    return to < from ? { chance: r.chance, from, to, no: (s.topper && s.topper.no) || 0 } : null;
  }
  /* Half a grade lower, with a new mark to match: a swap can only hurt the corners or the surface. Every part is written as
     steps of ½ (v 3), where the grade is the lowest part (js/app/copies.js). No part ends up under the new grade. */
  function damage(s, to, rng) {
    const old = s.scores || {}, scores = { v: 3 };
    ['centering', 'corners', 'surface', 'print'].forEach((k) => { scores[k] = Math.max(to, +old[k] || +s.grade); });
    const best = Math.max(scores.corners, scores.surface), hit = ['corners', 'surface'].filter((k) => scores[k] === best);
    scores[hit[Math.min(hit.length - 1, Math.floor(rng() * hit.length))]] = to;
    s.scores = scores;
    s.grade = to;
    delete s.topper;
  }

  function plan(p, slabId, order) {
    const s = find(p, slabId), c = C(), value = order && order.case;
    if (!s) return { error: 'That slab is not in your vault.' };
    if (s.listing) return { error: 'This slab is listed for players. Cancel the listing first.' };
    if (value == null) return { error: 'Nothing to change.' };
    if (c.options.indexOf(value) < 0) return { error: 'That is not one of the choices.' };
    if (value === X().read(s).case) return { error: 'This slab already has ' + c.names[value] + '.' };
    if (locked(p, c.level)) return { error: 'Case colours open at level ' + c.level + '.' };
    return { case: value, price: price(value), risk: risk(s) };
  }

  function apply(p, slabId, order) {
    const r = plan(p, slabId, order);
    if (r.error) return r;
    if (!global.MosjesLedger.change(p, -r.price, 'sink:studio', { slab: slabId })) return { error: 'You need ' + r.price + ' coins.' };
    const s = find(p, slabId);
    if (r.case !== C().options[0]) s.studio = { case: r.case }; else delete s.studio;
    delete s.undo;   // you worked on it: a buy of this slab is final (undoing would put the old slab back on the shelf)
    const rng = global.MosjesStudio.rng, hurt = !!r.risk && rng() < r.risk.chance;
    if (hurt) damage(s, r.risk.to, rng);
    return { price: r.price, slab: s, damaged: hurt ? r.risk : null };
  }

  function buy(slabId, order) {
    let r = { error: 'Sign in first.' };
    global.MosjesSave.changeMe((p) => { r = apply(p, slabId, order); });
    const no = r.damaged && r.damaged.no, M = global.MarketService;
    if (no && M && M.breakNo) M.breakNo(Object.assign({}, r.slab, { finish: global.MosjesToppers.finishOf(r.slab) }), no);   // the next number takes its price (js/market/low-no.js)
    return r;
  }

  global.MosjesStudio = { price, risk, plan, apply, buy, rng: Math.random };
})(typeof window !== 'undefined' ? window : globalThis);
