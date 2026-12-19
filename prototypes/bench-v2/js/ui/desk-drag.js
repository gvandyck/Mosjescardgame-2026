/* Bench v2 desktop battle: drag a Mosje from the hand onto de Bank (Gandalf, 19 Dec). Mouse, pen and touch.
   Press a Mosje in the hand and move a few px: a copy follows the pointer, the empty de Bank slots it may go to get the
   pulsing mint ring (.tile.target), and letting go on one plays it exactly as the pop-up's Play does (UI.flow.playHand:
   same rules, log and animation; the card flies from where you let go). Anywhere else it glides back to the hand.
   In setup, while you pick your Active, the empty Active spot takes it too (the same chooseActive as the sheet).
   A plain click still opens the pop-up; Energy, tools and Piecies only have the pop-up. Esc cancels a drag. */
(function (UI, E) {
  'use strict';
  const app = document.getElementById('app');
  const MOVE = 6;
  let d = null, swallowUntil = 0;   // d: { uid, el, id, x0, y0, on, ghost, slots }

  UI.deskDragging = () => !!(d && d.on);

  /* Where this card may go now: [{ el, play }] (empty slots on your side). */
  function slots(uid) {
    const s = UI.st.g, v = UI.st.viewer, pl = s.players[v], c = E.handCard(pl, uid);
    if (!c || E.def(c).kind !== 'mosje' || UI.st.pick || UI.watching()) return [];
    const q = s.queue && s.queue[0];
    if (q && q.type === 'chooseActive' && q.player === v) {
      return Array.from(app.querySelectorAll('.dact.you .tile.empty')).map((el) => ({ el, play: () => { UI.closeSheet(); UI.dispatch({ type: 'chooseActive', uid }); } }));
    }
    if (!E.inMain(s, v)) return [];
    const info = E.playInfo(s, v, c);
    if (!info.ok || info.kind !== 'bench') return [];
    return Array.from(app.querySelectorAll('.dbench.you .tile.empty')).map((el) => ({ el, play: () => UI.flow.playHand(uid) }));
  }
  const mark = (on) => d.slots.forEach((t) => t.el.classList.toggle('target', on));
  const under = (x, y) => d.slots.find((t) => { const r = t.el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });

  function begin(ev) {
    const s = UI.st.g, c = E.handCard(s.players[UI.st.viewer], d.uid);
    d.slots = slots(d.uid);
    d.on = true;
    UI.deskHoverClear();
    const k = UI.deskScale(window.innerWidth, window.innerHeight);
    d.ghost = document.createElement('div');
    d.ghost.className = 'ddrag';
    d.ghost.dataset.uid = d.uid;   // js/ui/fx-api.js: the play's flight starts here
    d.ghost.style.setProperty('--k', k);
    d.ghost.innerHTML = UI.card(c, 'var(--hw)');
    app.appendChild(d.ghost);
    d.el.classList.add('dragsrc');
    app.classList.add('dragging');
    mark(true);
    follow(ev);
  }
  function follow(ev) {
    d.ghost.style.left = ev.clientX + 'px';
    d.ghost.style.top = ev.clientY + 'px';
    const t = under(ev.clientX, ev.clientY);
    d.slots.forEach((s) => s.el.classList.toggle('over', s === t));
  }
  function end(drop, ev) {
    const cur = d; d = null;
    app.classList.remove('dragging');
    if (!cur.on) return;
    swallowUntil = Date.now() + 400;   // the click that follows a drag must not open the pop-up
    cur.slots.forEach((t) => t.el.classList.remove('target', 'over'));
    const t = drop && ev ? cur.slots.find((s) => { const r = s.el.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }) : null;
    if (t) { t.play(); if (cur.ghost.isConnected) cur.ghost.remove(); return; }
    /* Back to the hand: glide to where the card sits (instant with Animations off / reduced motion). */
    const src = app.querySelector('.dcard[data-uid="' + CSS.escape(cur.uid) + '"]') || cur.el;
    const r = src.getBoundingClientRect();
    const calm = document.documentElement.dataset.anim === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const done = () => { cur.ghost.remove(); src.classList.remove('dragsrc'); };
    if (calm || !r.width) { done(); return; }
    const g = cur.ghost.getBoundingClientRect();
    cur.ghost.classList.add('back');
    cur.ghost.style.translate = (r.left + r.width / 2 - (g.left + g.width / 2)) + 'px ' + (r.top + r.height / 2 - (g.top + g.height / 2)) + 'px';
    setTimeout(done, 220);
  }

  app.addEventListener('pointerdown', (ev) => {
    if (!app.classList.contains('desk') || ev.button !== 0 || d) return;
    const el = ev.target.closest && ev.target.closest('.dcard');
    if (!el || UI.st.pick) return;
    d = { uid: el.dataset.uid, el, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false, slots: [] };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!d || ev.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < MOVE) return;
      const c = E.handCard(UI.st.g.players[UI.st.viewer], d.uid);
      if (!c || E.def(c).kind !== 'mosje') { d = null; return; }   // only Mosjes drag; the rest keep the pop-up
      begin(ev);
    }
    ev.preventDefault();
    follow(ev);
  });
  document.addEventListener('pointerup', (ev) => { if (d && ev.pointerId === d.id) end(true, ev); });
  document.addEventListener('pointercancel', (ev) => { if (d && ev.pointerId === d.id) end(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && d && d.on) end(false); });
  app.addEventListener('click', (ev) => { if (Date.now() < swallowUntil) { swallowUntil = 0; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);

  /* A render during a drag drew new tiles: mark the slots again. */
  UI.deskDragRender = function () {
    if (!d || !d.on) return;
    d.slots = slots(d.uid);
    mark(true);
    const el = app.querySelector('.dcard[data-uid="' + CSS.escape(d.uid) + '"]');
    if (el) { el.classList.add('dragsrc'); d.el = el; }
    if (!d.ghost.isConnected) app.appendChild(d.ghost);
  };
})(window.UI, window.MosjesEngine);
