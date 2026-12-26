/* Bench v2 Slab Market: "Look closer" before you buy or trade (Gandalf, 3 Dec: "click each card like we have in Collection").
   Tap a slab on the market (a Weekly Deal, a Market slab, a friend's listing, both sides of a Trade offer) and it opens big:
   the slab with its finish moving (holo tilt), the grade and the four scores of its grade report, who sells it and the price.
   The action button (Buy · X, Accept…) runs the same flow as the button on the screen behind. Esc, × or the backdrop close it.
   The price shows once: on the button, or (no button) on its own line.
   MosjesMarketLook.open(slab, { title, who, price, priceLabel, worth, note, action: { label, run }, extra: { label, run } }).
   extra = a second button beside the action (your own slab: its signature, while Daggoe Van Obby is in town).
   worth (Gandalf, 18 Dec: a player's slab shows its value): the Profile's number for it (MosjesWorth.slab); none when 0. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const S = () => global.MosjesSlabs;
  const PARTS = [['centering', 'Centering', 'picture in the middle'], ['corners', 'Corners', 'sharp, no dings'],
    ['surface', 'Surface', 'no scratches or creases'], ['print', 'Print', 'no specks or smudges']];
  let cur = null;

  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    if (c.back && c.back.isConnected) c.back.focus({ preventScroll: true });
  }
  function report(s) {
    const raw = s.scores || {}, g = Math.min(10, Math.max(0, +s.grade || 0));
    // a shared slab (a friend's showcase) is data from outside: show only numbers 0..10, never raw text
    const n = (k) => { const v = +raw[k]; return raw[k] != null && v >= 0 && v <= 10 ? v : g; };
    return PARTS.map(([k, name, what]) => '<div class="part' + (n(k) < 10 ? ' low' : '') + '"><b>' + n(k) + '</b><span>' + name + '</span><small>' +
      (n(k) < 10 ? global.MosjesCopies.flawWord(10 - n(k)) + ' · ' : '') + what + '</small></div>').join('');
  }
  function open(slab, o) {
    close();
    o = o || {};
    const s = U().asSlab(slab, o.title || 'Market'), d = global.MosjesEngine.def(s.cardId);
    const el = document.createElement('div');
    el.className = 'mk-look';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Look closer: ' + U().cardName(s.cardId));
    el.innerHTML = '<div class="slabs-page detail-page mk-look-in">' +
      '<button class="cz-close mk-look-x" data-look="close" aria-label="Close">×</button>' +
      '<div class="detail-cols"><div class="detail-stage ' + S().tier(s.grade) + '">' + S().slab(s, { width: 'var(--detail-w)', holo: true }) + '</div>' +
      '<div class="detail-side"><div class="detail-head"><p class="eyebrow">' + esc(o.title || 'On the Market') + (o.who ? ' · ' + esc(o.who) : '') + '</p>' +
      '<h2>' + esc(d.name) + (d.epithet ? ' <span>' + esc(d.epithet) + '</span>' : '') + '</h2>' +
      '<p class="sh-grade"><span class="num' + (s.grade === 10 ? ' slab-rainbow' : '') + '">' + esc(s.grade) + '</span>' + esc(S().labelOf(s.grade)) +
      (s.finish !== 'normal' ? ' · ' + esc(U().FIN[s.finish]) : '') + '</p>' + global.MosjesTopTier.tag(s.cardId) + '</div>' +
      (o.worth > 0 ? '<p class="mk-look-p mk-look-worth"><small>Worth</small>' + U().coins(o.worth) + '</p>' : '') +
      '<section class="glass report"><div class="rp-head"><h3>Grade report</h3></div>' +
      '<div class="parts">' + report(s) + '</div></section>' +
      (global.MosjesPopUI ? global.MosjesPopUI.box(s) : '') +   // how many exist, like PSA (js/app/pop-ui.js)
      (o.price != null && !o.action ? '<p class="mk-look-p">' + (o.priceLabel ? '<small>' + esc(o.priceLabel) + '</small>' : '') + U().coins(o.price) + '</p>' : '') +
      (o.note ? '<p class="mk-sub">' + o.note + '</p>' : '') +
      '<div class="detail-actions">' + (o.action ? '<button class="btn primary big" data-look="go">' + esc(o.action.label) + '</button>' : '') +
      (o.extra ? '<button class="btn big" data-look="extra">' + esc(o.extra.label) + '</button>' : '') +
      (global.MosjesCardZoom ? '<button class="btn big" data-look="zoom" aria-label="Zoom in on this slab">⤢ Zoom</button>' : '') +
      '<button class="btn big" data-look="close">Close</button></div></div></div></div>';
    // Esc with the super zoom open closes only the zoom (js/app/card-zoom.js)
    const key = (ev) => { if (ev.key === 'Escape' && !(global.MosjesCardZoom && global.MosjesCardZoom.isOpen())) { ev.preventDefault(); ev.stopPropagation(); close(); } };
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-look]');
      if (b && b.dataset.look === 'go') { const run = o.action.run; close(); run(); return; }
      if (b && b.dataset.look === 'extra') { const run = o.extra.run; close(); run(); return; }
      if (b && b.dataset.look === 'zoom') { global.MosjesCardZoom.open(S().slab(s, { width: 'min(88vw, calc(80vh / 1.5))', holo: true }), 'Slab, zoomed in'); return; }
      if ((b && b.dataset.look === 'close') || ev.target === el) close();
    });
    cur = { el, key, back: document.activeElement };
    document.body.appendChild(el);
    if (global.MosjesPopUI) global.MosjesPopUI.fill(el);
    global.addEventListener('keydown', key, true);
    el.querySelector('[data-look]').focus({ preventScroll: true });
  }

  global.addEventListener('hashchange', close);
  global.MosjesMarketLook = { open, close, isOpen: () => !!cur };
})(window, window.Shell);
