/* Bench v2: the Collection's "Sell cards" pick mode (Gandalf, 6 Dec 2026). Logic: js/app/sell-pick.js.
   The Collection (js/app/collection.js) asks this file for its markup while pick mode is on and hands it the taps.
   Taps update the tile and the bar in place (no redraw), so the pick animations play. Looks: css/screens/sell-pick.css. */
(function (global) {
  'use strict';
  const Pick = () => global.MosjesSellPick;
  const Save = () => global.MosjesSave;
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let on = false, done = null;   // done: the "Sold …" line after a sale, shown once

  const toggle = () => '<span class="sell-btns"><button class="btn sell-go" data-do="sellmode">Sell cards</button>' +
    (global.MosjesSellBulk ? '<button class="btn sell-go" data-do="sellbulk">Sell bulk</button>' : '') + '</span>';
  const hint = () => (!on ? '' : '<p class="sell-hint">Cheapest cards come first. Tap a card to pick a copy to sell (the most worn one goes first; a better condition pays more); tap again for one more. Spare copies go first; after those, copies in your deck and your last copy (you get a warning).</p>');
  const cellCls = (p, id) => (Pick().count(id) ? ' picked' : '') + (Pick().sellable(p, id).length ? '' : ' no-sell');
  function slot(p, id) {
    const n = Pick().count(id), max = Pick().sellable(p, id).length, warn = n > Pick().spare(p, id);   // a deck copy or your last one
    return '<span class="pick-slot" data-slot="' + id + '">' + (n
      ? '<span class="pick-badge' + (warn ? ' warn' : '') + '"' + (warn ? ' title="Also a copy from your deck or your last one"' : '') + '><button class="pick-minus" data-unpick="' + id + '" aria-label="Put one back">−</button><b>' + n + '</b><small>/' + max + '</small></span>'
      : '<span class="pick-free">' + (max ? max + ' to sell' : 'None') + '</span>') + '</span>';
  }
  const bar = (p) => '<div class="sell-bar" role="region" aria-label="Sell cards">' + barIn(p) + '</div>';
  function barIn(p) {
    const t = Pick().total(p);
    return '<span class="sell-sum" aria-live="polite"><b>' + t.copies + '</b> cop' + (t.copies === 1 ? 'y' : 'ies') +
      ' · <b class="sell-coins">' + t.coins + '</b> coins</span><button class="btn" data-do="sellcancel">Cancel</button>' +
      '<button class="btn primary" data-do="sellnow"' + (t.copies ? '' : ' disabled') + '>Sell' + (t.copies ? ' · ' + t.coins : '') + '</button>';
  }
  /* Refresh one tile and the bar after a tap. */
  function refresh(el, id) {
    const p = Save().me(), cell = el.querySelector('.cell:has([data-card="' + id + '"])');
    if (cell) {
      cell.className = cell.className.replace(/ (picked|no-sell)/g, '') + cellCls(p, id);
      const s = cell.querySelector('.pick-slot');
      if (s) s.outerHTML = slot(p, id);
    }
    const b = el.querySelector('.sell-bar');
    if (b) b.innerHTML = barIn(p);   // the bar itself stays (no slide-in on every tap)
  }
  const bump = (node, cls) => { if (!node) return; node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  /* A tap while pick mode is on. Returns true when it was ours. redraw() draws the whole Collection again. */
  function handle(el, t, redraw) {
    const d = t.closest('[data-do]'), what = d && d.dataset.do;
    if (what === 'sellmode') { on = !on; Pick().clear(); done = null; redraw(); return true; }
    if (what === 'sellbulk') { bulk(el, redraw); return true; }
    if (!on) return false;
    if (what === 'sellcancel') { off(); redraw(); return true; }
    if (what === 'sellnow') { sell(el, redraw); return true; }
    const u = t.closest('[data-unpick]');
    if (u) { Pick().drop(u.dataset.unpick); refresh(el, u.dataset.unpick); return true; }
    const c = t.closest('[data-card]');
    if (!c) return false;
    const id = c.dataset.card, cell = c.closest('.cell');
    if (Pick().add(Save().me(), id)) { refresh(el, id); bump(el.querySelector('.cell:has([data-card="' + id + '"]) .pick-badge'), 'pop'); bump(el.querySelector('.sell-coins'), 'pop'); }
    else bump(cell, 'nope');   // nothing (more) to sell on this card
    return true;
  }
  const coinsEl = (el) => (global.MosjesTopBar ? global.MosjesTopBar.counter(el) : el.querySelector('.head-coins'));
  async function sell(el, redraw) {
    const t = Pick().total(Save().me());
    if (!t.copies) return;
    const w = Pick().warnings(Save().me()), name = (id) => { const d = global.MosjesEngine && global.MosjesEngine.def(id); return esc(d ? d.name : id); };
    const warn = (w.last.length ? '<p class="sell-warn"><b>⚠ Your last copy:</b> after this you have no ' + w.last.map(name).join(', ') + ' left.</p>' : '') +
      (w.deck.length ? '<p class="sell-warn"><b>⚠ In your deck:</b> ' + w.deck.map(name).join(', ') + ' leave' + (w.deck.length === 1 ? 's' : '') + ' your deck too.</p>' : '');
    const yes = await global.MosjesConfirm.open({ title: 'Sell ' + t.copies + ' cop' + (t.copies === 1 ? 'y' : 'ies') + '?', ok: 'Sell · ' + t.coins + ' coins',
      html: warn + '<p>The shop pays <b>' + t.coins + ' coins</b> right away. These copies are gone for good.</p>' });
    if (!yes) return;
    el.querySelectorAll('.cell.picked').forEach((c) => c.classList.add('selling'));
    const r = Pick().sellAll();
    const go = () => { done = r; on = false; redraw(); bump(coinsEl(el), 'pop'); };
    const still = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) go(); else setTimeout(go, 420);
  }
  /* "Sell bulk" (js/app/sell-bulk.js): its own yes/no step, then the same "Sold …" line. */
  async function bulk(el, redraw) {
    const r = await global.MosjesSellBulk.ask();
    if (!r || !el.querySelector('.shell-page.coll')) return;
    done = r;
    redraw();
    if (r.copies) bump(coinsEl(el), 'pop');
  }
  function off() { on = false; done = null; if (Pick()) Pick().clear(); }
  /* The "Sold …" line shows once, right after the sale. */
  function doneLine() {
    if (!done) return '';
    const h = '<p class="sell-done" role="status">' + (done.copies
      ? 'Sold <b>' + done.copies + '</b> cop' + (done.copies === 1 ? 'y' : 'ies') + ' for <b>' + done.coins + ' coins</b>.'
      : 'No spare cards to sell: you only have ' + global.MosjesSellBulk.KEEP + '.') + '</p>';
    done = null;
    return h;
  }

  global.MosjesSellPickUI = { isOn: () => on, toggle, hint, doneLine, cellCls, slot, bar, handle, off };
})(globalThis);
