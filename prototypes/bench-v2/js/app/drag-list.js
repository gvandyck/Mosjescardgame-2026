/* Bench v2: a list you drag into order, with the mouse, a finger or the arrow keys (Gandalf, 25 Dec 2026: "drag-drop reorderable").
   The lifted item follows the hand, the others make room. Used by the showcase picker (js/app/case-ui.js). Styles: css/drag-list.css.
   MosjesDragList.attach(box, { onOrder(ids), onHover(ids), vars })
     box     = the list; each item has data-drag-id, its handle (a button) .dl-grip, its place number .dl-n (optional);
     an item with data-drag-gap is an empty place: you can't lift it, and a drop there leaves the others where they are;
     onOrder = the new order, only when it changed; onHover = the order it would get while you drag (optional);
     vars    = CSS variables of the list that the lifted copy needs too.
   A finger on something with touch-action: none lifts at once; elsewhere it holds for a moment, so the page still scrolls. */
(function (g) {
  'use strict';
  const MOVE = 5, SWIPE = 10, HOLD = 230, EDGE = 44;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.anim === 'off';
  const items = (box) => [...box.querySelectorAll('[data-drag-id]')];
  /* Item `from` goes to place `to`; the others make room as far as the first empty place on the way (none: its old place). */
  function move(ids, from, to, gaps) {
    const l = ids.slice(), step = from > to ? 1 : -1;
    let h = to;
    while (h !== from && !gaps.includes(ids[h])) h += step;
    l[from] = ids[h];
    l.splice(h, 1);
    l.splice(to, 0, ids[from]);
    return l;
  }
  const gapsOf = (box) => items(box).filter((e) => 'dragGap' in e.dataset).map((e) => e.dataset.dragId);
  let d = null;   // the drag that is going on

  function lift() {
    const r = d.el.getBoundingClientRect(), b = d.box.getBoundingClientRect(), list = items(d.box);
    d.on = true;
    d.ids = list.map((e) => e.dataset.dragId);
    d.gaps = gapsOf(d.box);
    d.from = d.to = list.indexOf(d.el);
    d.dx = d.sx - r.left; d.dy = d.sy - r.top;
    d.spots = list.map((e) => { const q = e.getBoundingClientRect(); return [q.left - b.left + q.width / 2, q.top - b.top + d.box.scrollTop + q.height / 2]; });
    d.w = r.width; d.h = r.height;
    const ghost = d.ghost = d.el.cloneNode(true);
    ghost.removeAttribute('data-drag-id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.classList.add('dl-ghost');
    ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    (d.o.vars || []).forEach((v) => ghost.style.setProperty(v, getComputedStyle(d.box).getPropertyValue(v)));
    document.body.append(ghost);   // on the page itself: a glass panel around the list would move a fixed item
    d.el.classList.add('dl-away');
    document.documentElement.classList.add('dl-on');
    follow();
    d.raf = requestAnimationFrame(edge);
  }

  function follow() {
    const x = d.x - d.dx, y = d.y - d.dy, b = d.box.getBoundingClientRect();
    d.ghost.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(1.05)';
    const cx = x + d.w / 2 - b.left, cy = y + d.h / 2 - b.top + d.box.scrollTop;
    let to = 0, best = Infinity;
    d.spots.forEach((s, i) => { const q = Math.hypot(s[0] - cx, s[1] - cy); if (q < best) { best = q; to = i; } });
    if (to !== d.to) { d.to = to; show(move(d.ids, d.from, to, d.gaps)); }
  }

  /* The others slide to their new places (CSS order: the list itself is only redrawn after the drop). */
  function show(ids) {
    const list = items(d.box), was = list.map((e) => e.getBoundingClientRect());
    list.forEach((e) => {
      const i = ids.indexOf(e.dataset.dragId), n = e.querySelector('.dl-n');
      e.style.order = i;
      if (n) n.textContent = i + 1;
    });
    const gn = d.ghost.querySelector('.dl-n');
    if (gn) gn.textContent = d.to + 1;
    if (d.o.onHover) d.o.onHover(ids);
    if (calm()) return;
    list.forEach((e, i) => {
      if (e === d.el) return;
      e.getAnimations().forEach((a) => a.cancel());
      const r = e.getBoundingClientRect(), x = was[i].left - r.left, y = was[i].top - r.top;
      if (x || y) e.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }

  /* A list that scrolls goes along when you drag to its end. */
  function edge() {
    if (!d || !d.on) return;
    if (!d.box.isConnected) { end(false); return; }
    const b = d.box.getBoundingClientRect(), was = d.box.scrollTop;
    if (d.box.scrollHeight > d.box.clientHeight + 1) {
      d.box.scrollTop += d.y < b.top + EDGE ? -7 : d.y > b.bottom - EDGE ? 7 : 0;
      if (d.box.scrollTop !== was) follow();
    }
    d.raf = requestAnimationFrame(edge);
  }

  function end(keep) {
    const x = d;
    if (!x) return;
    clearTimeout(x.timer); cancelAnimationFrame(x.raf);
    if (x.on && !keep && x.to !== x.from && x.box.isConnected) { x.to = x.from; show(x.ids); }
    d = null;
    listen(false);
    if (!x.on) return;
    // the click that ends a drag is not a tap
    const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, { capture: true }), 0);
    document.documentElement.classList.remove('dl-on');
    const r = x.el.getBoundingClientRect(), done = () => { x.ghost.remove(); x.el.classList.remove('dl-away'); };
    if (keep && x.to !== x.from) x.o.onOrder(move(x.ids, x.from, x.to, x.gaps));   // saved at once; the ghost only lands
    const now = items(x.box).find((e) => e.dataset.dragId === x.ids[x.from]);
    if (calm() || !now) { done(); return; }
    now.classList.add('dl-away');
    const a = x.ghost.animate([{ transform: x.ghost.style.transform }, { transform: 'translate(' + r.left + 'px,' + r.top + 'px)' }], { duration: 140, easing: 'ease-out', fill: 'forwards' });
    a.onfinish = a.oncancel = () => { done(); now.classList.remove('dl-away'); };
  }

  const onMove = (e) => {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (d.on) { follow(); return; }
    const far = Math.hypot(d.x - d.sx, d.y - d.sy);
    if (d.hold ? far > SWIPE : far > MOVE) { if (d.hold) end(false); else lift(); }
  };
  const onUp = (e) => { if (d && e.pointerId === d.id) end(true); };
  const onCancel = (e) => { if (d && e.pointerId === d.id) end(false); };
  const onTouch = (e) => { if (d && d.on) e.preventDefault(); };   // the page stays still under a lifted item
  const onKey = (e) => { if (e.key === 'Escape' && d && d.on) { e.stopPropagation(); e.preventDefault(); end(false); } };
  function listen(on) {
    const f = on ? addEventListener : removeEventListener;
    f('pointermove', onMove); f('pointerup', onUp); f('pointercancel', onCancel);
    f('touchmove', onTouch, { passive: false }); f('keydown', onKey, true);
  }

  function attach(box, o) {
    if (!box) return;
    box.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-drag-id]');
      if (d || !el || 'dragGap' in el.dataset || e.button !== 0) return;
      const touch = e.pointerType !== 'mouse';
      const free = [el, e.target.closest('.dl-grip')].some((x) => x && getComputedStyle(x).touchAction === 'none');
      d = { box, o, el, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, hold: touch && !free };
      if (d.hold) d.timer = setTimeout(() => { if (d && !d.on) lift(); }, HOLD);
      listen(true);
    });
    box.addEventListener('dragstart', (e) => e.preventDefault());
    box.addEventListener('contextmenu', (e) => { if (d) e.preventDefault(); });
    box.addEventListener('keydown', (e) => {
      const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key], grip = e.target.closest('.dl-grip');
      if (!step || !grip || d) return;
      e.preventDefault();
      const id = grip.closest('[data-drag-id]').dataset.dragId, ids = items(box).map((x) => x.dataset.dragId), from = ids.indexOf(id), to = from + step;
      if (to < 0 || to >= ids.length) return;
      o.onOrder(move(ids, from, to, gapsOf(box)));
      const el = items(box).find((x) => x.dataset.dragId === id);
      if (el) el.querySelector('.dl-grip').focus();
    });
  }

  g.MosjesDragList = { attach };
})(window);
