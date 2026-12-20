/* Bench v2 Market board, the Filters sheet (Gandalf, 20 Dec 2026, direction B): a bottom sheet on a phone, a centred
   dialog on a desktop. For sale as · Works for · Finish for sale · Slab grade for sale · Price shown on tiles.
   The button counts live: "Show N cards". Reset puts the sheet back; nothing changes until you press Show.
   MosjesMarketSheet.open(all, apply): all = MosjesMarketFilters.rows(...); apply(draft) when Show is pressed.
   While it is open the board does not redraw itself (market.js live(), tick()). */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const F = () => global.MosjesMarketFilters;
  const GROUPS = [['sale', 'For sale as'], ['works', 'Works for'], ['finish', 'Finish for sale'], ['grade', 'Slab grade for sale'], ['show', 'Price shown on tiles']];
  let cur = null;

  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    if (c.back && c.back.isConnected) c.back.focus({ preventScroll: true });
  }
  function paint() {
    const { el, draft, all } = cur, o = Object.assign({}, F().st, draft);
    const count = F().shown(all, o).length;
    el.querySelector('.mk-fs-groups').innerHTML = GROUPS.map(([k, l]) => '<div class="mk-fs-g" role="group" aria-label="' + esc(l) + '"><span>' + esc(l) + '</span><div>' +
      F().OPTS[k].map(([v, t]) => '<button class="chip" data-opt="' + k + '|' + esc(v) + '" aria-pressed="' + (String(draft[k]) === String(v)) + '">' + esc(t) + '</button>').join('') + '</div></div>').join('');
    el.querySelector('[data-fs=show]').textContent = 'Show ' + count + (count === 1 ? ' card' : ' cards');
  }
  function open(all, apply) {
    close();
    const st = F().st, draft = {};
    Object.keys(F().SHEET).forEach((k) => { draft[k] = st[k]; });
    const el = document.createElement('div');
    el.className = 'mk-fsheet';
    el.innerHTML = '<div class="mk-fs-in" role="dialog" aria-modal="true" aria-labelledby="mk-fs-h"><i class="mk-fs-grab" aria-hidden="true"></i>' +
      '<div class="mk-fs-hd"><h2 id="mk-fs-h">Filters</h2><button class="btn small" data-fs="reset">Reset</button><button class="x-close" data-fs="close" aria-label="Close">×</button></div>' +
      '<div class="mk-fs-groups"></div><button class="btn primary big" data-fs="show"></button></div>';
    const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } };
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-opt],[data-fs]');
      if (!b) { if (ev.target === el) close(); return; }
      if (b.dataset.opt) { const i = b.dataset.opt.indexOf('|'), k = b.dataset.opt.slice(0, i), v = b.dataset.opt.slice(i + 1); draft[k] = k === 'show' ? +v : v; paint(); el.querySelector('[data-opt="' + k + '|' + v + '"]').focus(); return; }
      if (b.dataset.fs === 'reset') { Object.assign(draft, F().SHEET); paint(); return; }
      if (b.dataset.fs === 'close') return close();
      if (b.dataset.fs === 'show') { const d = Object.assign({}, draft); close(); apply(d); }
    });
    cur = { el, key, draft, all, back: document.activeElement };
    document.body.appendChild(el);
    paint();
    global.addEventListener('keydown', key, true);
    el.querySelector('[data-fs=reset]').focus({ preventScroll: true });
  }

  global.addEventListener('hashchange', close);
  global.MosjesMarketSheet = { open, close, isOpen: () => !!cur };
})(window, window.Shell);
