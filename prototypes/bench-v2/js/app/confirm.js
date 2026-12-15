/* Bench v2: the one confirm dialog (the pattern of the starter-deck "Pick … ?" box, made shared for the Slab Market, 2 Dec).
   MosjesConfirm.open({ title, html, ok, cancel, danger, safe, onOpen(el) }) → Promise<true|false>. Esc, Cancel or the backdrop = false.
   safe: the red, focused button is the "no" one (for things you can't get back).
   Built once, used by every "are you sure" in the market: buy, quick sell, list, trade, cancel. */
(function (global, Shell) {
  'use strict';
  let cur = null;
  function close(v) {
    if (!cur) return;
    const c = cur; cur = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    if (c.back && c.back.isConnected) c.back.focus({ preventScroll: true });
    c.done(v);
  }
  function open(o) {
    close(false);
    return new Promise((done) => {
      const el = document.createElement('div');
      el.className = 'st-sure mk-confirm';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title);
      el.innerHTML = '<section class="glass"><h3>' + Shell.esc(o.title) + '</h3>' + (o.html || '') +
        '<div class="row"><button class="btn big' + (o.safe ? ' primary' : '') + '" data-c="no">' + Shell.esc(o.cancel || 'Cancel') + '</button>' +
        '<button class="btn big' + (o.safe ? '' : ' primary') + (o.danger ? ' danger' : '') + '" data-c="yes">' + Shell.esc(o.ok || 'OK') + '</button></div></section>';
      const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(false); } };
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-c]');
        if (b) close(b.dataset.c === 'yes'); else if (ev.target === el) close(false);
      });
      cur = { el, done, key, back: document.activeElement };
      document.body.appendChild(el);
      if (o.onOpen) o.onOpen(el);
      global.addEventListener('keydown', key, true);
      el.querySelector(o.safe ? '[data-c=no]' : '[data-c=yes]').focus({ preventScroll: true });
    });
  }
  global.addEventListener('hashchange', () => close(false));
  global.MosjesConfirm = { open, close, isOpen: () => !!cur };
})(window, window.Shell);
