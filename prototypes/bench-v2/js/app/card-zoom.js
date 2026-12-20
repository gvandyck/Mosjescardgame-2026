/* Bench v2: super zoom on a card (Gandalf, 6 Dec 2026: "i need a super zoom on the cards preview").
   MosjesCardZoom.open(cardHtml): the card fills the screen; a tap magnifies it 2.5x at that spot, moving the pointer
   or finger pans, another tap zooms back out. ✕, Esc or a tap on the dark backdrop closes it.
   It sits on <body>, above the Collection viewer, and swallows Esc and the arrow keys while it is open. Styles: css/card-zoom.css. */
(function (global) {
  'use strict';
  const ZOOM = 2.5;
  let layer = null;

  function aim(stage, x, y) {
    const r = stage.getBoundingClientRect();
    const px = Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)), py = Math.min(100, Math.max(0, ((y - r.top) / r.height) * 100));
    stage.style.transformOrigin = px + '% ' + py + '%';
  }
  function onKey(ev) {
    if (!layer) return;
    if (ev.key === 'Escape' || ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopImmediatePropagation(); }
    if (ev.key === 'Escape') close();
  }
  function close() {
    if (!layer) return;
    global.removeEventListener('keydown', onKey, true);
    layer.remove();
    layer = null;
  }
  /* act (optional): { label, run } adds one button under the card; it closes the zoom and then runs (the Card index's note). */
  function open(cardHtml, label, act) {
    close();
    layer = document.createElement('div');
    layer.className = 'czoom';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', label || 'Card, zoomed in');
    layer.innerHTML = '<button class="x-close x-pin czoom-x" aria-label="Close zoom"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<div class="czoom-stage" style="--zk:' + ZOOM + '">' + cardHtml + '</div>' +
      (act ? '<button class="btn czoom-act">' + act.label + '</button>' : '');
    document.body.appendChild(layer);
    const stage = layer.querySelector('.czoom-stage');
    layer.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (act && ev.target.closest('.czoom-act')) { close(); act.run(); return; }
      if (ev.target.closest('.czoom-x') || !ev.target.closest('.czoom-stage')) { close(); return; }
      aim(stage, ev.clientX, ev.clientY);
      stage.classList.toggle('in');
    });
    layer.addEventListener('pointermove', (ev) => { if (stage.classList.contains('in')) aim(stage, ev.clientX, ev.clientY); });
    layer.addEventListener('touchmove', (ev) => {
      if (!stage.classList.contains('in') || ev.touches.length !== 1) return;
      ev.preventDefault();
      aim(stage, ev.touches[0].clientX, ev.touches[0].clientY);
    }, { passive: false });
    global.addEventListener('keydown', onKey, true);
    layer.querySelector('.czoom-x').focus({ preventScroll: true });
  }

  global.MosjesCardZoom = { open, close, isOpen: () => !!layer };
})(window);
