/* Bench v2: the slabs you can pick at the Weekend Trader's Sign a slab (Gandalf, 26 Dec 2026: "add sorting menu", and the signed
   ones easy to find, to give them a new name). The Vault's Sort row (js/app/coll-sort.js) and a Show row: All, Signed, Not signed.
   The choice stays until the game is reloaded; the Vault keeps its own.
   MosjesSignShelf: html(player, pickedId) = the whole panel, tap(button) → a selector for the chip to focus, or null (not ours). */
(function (global) {
  'use strict';
  const esc = (t) => global.Shell.esc(t);
  const CS = () => global.MosjesCollSort;
  const T = () => global.MosjesTrader;
  const st = { sort: 'new', turned: false, show: '' };
  const SHOW = [['', 'All', () => true], ['signed', 'Signed', (s) => !!s.signedBy], ['bare', 'Not signed', (s) => !s.signedBy]];

  /* A choice with nothing in it any more counts as All, so the panel is never empty. */
  const showNow = (slabs) => { const x = SHOW.find((o) => o[0] === st.show); return slabs.some(x[2]) ? x : SHOW[0]; };
  function showRow(slabs) {
    const now = showNow(slabs)[0], some = SHOW.map((o) => [o, slabs.filter(o[2]).length]);
    if (some.some((x) => !x[1])) return '';   // all signed, or none: nothing to choose
    return '<div class="coll-sort" role="group" aria-label="Show"><span>Show</span>' + some.map(([o, n]) => '<button class="chip' + (o[0] === now ? ' on' : '') + '" data-show="' + o[0] +
      '" aria-pressed="' + (o[0] === now) + '">' + o[1] + ' <small class="vf-n">' + n + '</small></button>').join('') + '</div>';
  }

  function one(x, on) {
    const who = global.MosjesAutograph.who(x), not = x.listing ? 'For sale' : who ? 'Signed ' + who : '';
    return '<button class="tr-pk' + (on ? ' on' : '') + (T().signable(x) ? '' : ' dim') + '" data-slab="' + esc(x.id) + '" aria-pressed="' + on + '" aria-label="' +
      esc(global.MosjesMarketUI.cardName(x.cardId) + ', grade ' + x.grade + (who ? ', signed ' + who : '') + (x.listing ? ', listed for players' : '')) + '">' +
      global.MosjesSlabs.slab(x, { width: 'var(--tr-pk)' }) + T().noTag(x) + (not ? '<span>' + esc(not) + '</span>' : '') + '</button>';
  }

  const html = (p, id) => '<section class="glass tr-panel tr-shelf">' +
    (p.slabs.length > 1 ? CS().bar(CS().SLAB_SORTS, st.sort, st.turned) + showRow(p.slabs) : '') +
    '<div class="tr-vault">' + CS().orderSlabs(p.slabs.filter(showNow(p.slabs)[2]), st.sort, st.turned).map((x) => one(x, x.id === id)).join('') + '</div></section>';

  function tap(b) {
    if (b.dataset.sort) { st.turned = CS().next(b.dataset.sort, st.sort, st.turned); st.sort = b.dataset.sort; return '[data-sort="' + st.sort + '"]'; }
    if (b.dataset.show != null) { st.show = b.dataset.show; return '[data-show="' + st.show + '"]'; }
    return null;
  }

  global.MosjesSignShelf = { html, tap };
})(window);
