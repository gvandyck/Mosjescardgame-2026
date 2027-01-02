/* Bench v2: raw cards in the trade pop-up (js/app/trade-pop.js). Your loose copies are grouped per card and finish; each tap
   takes one more copy of that group (the deck's copies stay out), a tap on a full group puts them all back.
   MosjesTradeRaw.groups(p, cardId?, fits?) → [{ key, cardId, finish, spare: [uid], all }] · tile(g, ids) · tap(g, ids, room) → ids. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const W = () => global.MosjesSwap;
  function groups(p, only, fits) {
    const out = {}, D = global.MosjesDeck, E = global.MosjesEngine;
    Object.keys(p.copies || {}).forEach((cardId) => {
      if (!E.def(cardId) || cardId === 'the-protector' || (only && only !== cardId)) return;
      global.MosjesCopies.list(p, cardId).forEach((c) => {
        const f = c.finish || 'normal', k = cardId + '_' + f, g = out[k] || (out[k] = { key: k, cardId, finish: f, spare: [], all: 0 });
        g.all++;
        if (!(D && D.inDeck(p, c.uid))) g.spare.push(c.uid);
      });
    });
    const no = (g) => E.def(g.cardId).number || 999, fit = (g) => (fits && fits({ cardId: g.cardId, copy: { finish: g.finish } }) ? 0 : 1);
    return Object.values(out).sort((a, b) => fit(a) - fit(b) || no(a) - no(b) || global.MosjesCopies.FINISH_RANK[b.finish] - global.MosjesCopies.FINISH_RANK[a.finish]);
  }
  const pickOf = (g, uid) => W().rawPick(g.cardId, uid);
  const picked = (g, ids) => ids.filter((id) => g.spare.some((u) => id === pickOf(g, u)));
  function tile(g, ids) {
    const n = picked(g, ids).length, fin = U().FIN[g.finish], name = U().cardName(g.cardId), none = !g.spare.length;
    const say = none ? 'In your deck' : g.spare.length + ' spare' + (g.all > g.spare.length ? ' · ' + (g.all - g.spare.length) + ' in deck' : '');
    return '<button class="tp-it' + (n ? ' on' : '') + (none ? ' dim' : '') + '" data-raw="' + esc(g.key) + '" aria-pressed="' + !!n + '"' + (none ? ' aria-disabled="true"' : '') +
      ' aria-label="' + esc(name + ', raw' + (fin ? ', ' + fin : '') + ', ' + say + (n ? ', ' + n + ' picked' : '')) + '">' + global.MosjesSwapUI.slab({ cardId: g.cardId, copy: { finish: g.finish } }, 'var(--tp-w)') +
      (n ? '<b class="sw-count">' + (n > 1 ? '×' + n : '✓') + '</b>' : '') + '<b class="tp-n">' + esc(name) + '</b><small>' + esc((fin ? fin + ' · ' : '') + say) + '</small></button>';
  }
  function tap(g, ids, room) {
    const mine = picked(g, ids), next = g.spare.find((u) => mine.indexOf(pickOf(g, u)) < 0);
    if (next && room > 0) return ids.concat(pickOf(g, next));
    return mine.length ? ids.filter((id) => mine.indexOf(id) < 0) : null;   // null: no room
  }
  global.MosjesTradeRaw = { groups, tile, tap };
})(window, window.Shell);
