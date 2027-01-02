/* Bench v2 desktop battle: drag a card from the hand onto the board. Mouse, pen and touch (pointer events).
   Mosje: press it in the hand and move a few px: a copy follows the pointer, the empty de Bank slots it may go to get the
   pulsing blue ring (.tile.target), and letting go on one plays it exactly as the pop-up's Play does (UI.flow.playHand:
   same rules, log and animation; the card flies from where you let go). It lands on the spot you let go on: left, middle
   or right (Gandalf, 24 Dec; js/ui/bank-spots.js). Anywhere else it glides back to the hand.
   In setup, while you pick your Active, the empty Active spot takes it too (the same chooseActive as the sheet).
   Energy (Gandalf, 23 Dec): the same drag, but the targets are your Mosjes the Energy may attach to (the engine's
   playInfo 'attach' targets, the same list the tap path uses). Letting go on one attaches it (UI.dispatch 'attach').
   Anything else gets a short hint (toast) and the card glides back; nothing changes. Those targets get a soft glow (.tile.attach).
   A Place or a Piecie (Gandalf, 24 Dec: "drag any card onto the field and play it"): let go anywhere on the field and it
   is played, again as the pop-up's Play does, so a card that needs a Mosje or costs Energy asks for it and Cancel plays
   nothing. Your Place spot (a Place) or the Mosjes it may go on (a Piecie) light up; let go on such a Mosje and it is the
   target. A card that can't be played now says why and does not drag. Snelle keep their own question on the other turn.
   A plain click still opens the pop-up. Esc cancels a drag. */
(function (UI, E) {
  'use strict';
  const app = document.getElementById('app');
  const MOVE = 6;
  let d = null, swallowUntil = 0;   // d: { uid, kind, el, id, x0, y0, on, ghost, slots }

  UI.deskDragging = () => !!(d && d.on);

  /* Energy: your Mosjes it may attach to now, as [{ el, cls, play }]. Same engine check as the tap path (flows.js). */
  function attachSlots(uid, c) {
    const s = UI.st.g, v = UI.st.viewer;
    if (!E.inMain(s, v)) return [];
    const info = E.playInfo(s, v, c);
    if (!info.ok || info.kind !== 'attach') return [];
    return info.targets.map((t) => ({
      el: app.querySelector('.dact.you [data-mos="' + t + '"], .dbench.you [data-mos="' + t + '"]'),
      cls: 'attach',
      play: () => UI.dispatch({ type: 'attach', uid, target: t })
    })).filter((x) => x.el);
  }

  /* A Place or a Piecie that can be played now: the spots that light up, as [{ el, cls, play }]. */
  function fieldSlots(uid, c) {
    const s = UI.st.g, info = E.playInfo(s, UI.st.viewer, c);
    if (!info.ok) return [];
    /* Your Place spot: empty, or your own Place, which the new one replaces (2 Jan 2027). */
    if (info.kind === 'place') return Array.from(app.querySelectorAll('.dplace.you .tile.empty, .dplace.you .dplacecard')).map((el) => ({ el, cls: el.classList.contains('empty') ? 'target' : 'attach', play: () => UI.flow.playHand(uid) }));
    return (info.targets || []).map((t) => ({ el: app.querySelector('.dboard [data-mos="' + t + '"]'), cls: 'attach', play: () => UI.flow.playHand(uid, { target: t }) })).filter((x) => x.el);
  }
  /* Is this card played by letting go anywhere on the field? */
  function fieldCard(uid) {
    const s = UI.st.g, v = UI.st.viewer, c = E.handCard(s.players[v], uid), kind = c ? E.def(c).kind : null;
    return !!c && !UI.st.pick && !UI.watching() && (kind === 'place' || kind === 'piecie') && E.playInfo(s, v, c).ok;
  }
  /* The field: the table between the top bar and your hand, in px of the 1920 x 1080 stage (the hand starts at about 808). */
  const FIELD = [90, 800];
  function onField(x, y) {
    const stage = app.querySelector('.stage');
    if (!stage) return false;
    const r = stage.getBoundingClientRect(), k = UI.deskScale(window.innerWidth, window.innerHeight);
    return x >= r.left && x <= r.right && y >= r.top + FIELD[0] * k && y <= r.top + FIELD[1] * k;
  }

  /* Where this card may go now: [{ el, cls, play }]. Mosjes: empty slots on your side. Energy: see attachSlots. */
  function slots(uid) {
    const s = UI.st.g, v = UI.st.viewer, pl = s.players[v], c = E.handCard(pl, uid);
    if (!c || UI.st.pick || UI.watching()) return [];
    if (E.def(c).kind === 'energy') return attachSlots(uid, c);
    if (E.def(c).kind !== 'mosje') return fieldSlots(uid, c);
    const q = s.queue && s.queue[0];
    if (q && q.type === 'chooseActive' && q.player === v) {
      return Array.from(app.querySelectorAll('.dact.you .tile.empty')).map((el) => ({ el, cls: 'target', play: () => { UI.closeSheet(); UI.dispatch({ type: 'chooseActive', uid }); } }));
    }
    if (!E.inMain(s, v)) return [];
    const info = E.playInfo(s, v, c);
    if (!info.ok || info.kind !== 'bench') return [];
    /* Each free spot on de Bank is its own: the Mosje lands on the one you let go on */
    return Array.from(app.querySelectorAll('.dbench.you > *')).map((el, i) => ({ el, cls: 'target', play: () => UI.flow.playHand(uid, { spot: i }) }))
      .filter((t) => t.el.classList.contains('empty'));
  }
  const mark = (on) => d.slots.forEach((t) => t.el.classList.toggle(t.cls, on));
  const under = (x, y) => d.slots.find((t) => { const r = t.el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });

  function begin(ev) {
    const s = UI.st.g, c = E.handCard(s.players[UI.st.viewer], d.uid);
    d.slots = slots(d.uid);
    d.field = fieldCard(d.uid);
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
    d.ghost.classList.toggle('play', !!d.field && onField(ev.clientX, ev.clientY));   // letting go here plays it
  }

  /* Why an Energy drop did nothing: a short hint for the tile it was let go on. */
  function energyHint(cur, ev) {
    const s = UI.st.g, c = E.handCard(s.players[UI.st.viewer], cur.uid);
    const hit = document.elementFromPoint(ev.clientX, ev.clientY);
    const tile = hit && hit.closest ? hit.closest('[data-mos]') : null;
    if (tile && tile.closest('.dact.you, .dbench.you')) {
      const f = E.findMos(s, tile.dataset.mos);
      if (f && f.mos.energyAttached) return 'That Mosje already has Energy this turn';
      if (E.def(c).onlyFriend) return 'Attach only to ' + E.aFriend(E.def(c).onlyFriend[0]);
      return 'That Mosje can’t take this Energy';
    }
    return 'Drop Energy on one of your Mosjes';
  }

  function end(drop, ev) {
    const cur = d; d = null;
    app.classList.remove('dragging');
    if (!cur.on) return;
    swallowUntil = Date.now() + 400;   // the click that follows a drag must not open the pop-up
    cur.slots.forEach((t) => t.el.classList.remove('target', 'attach', 'over'));
    const t = drop && ev ? cur.slots.find((s) => { const r = s.el.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }) : null;
    const played = () => {   // the card is played, or the game now asks something first: either way it is no longer held
      if (cur.ghost.isConnected) cur.ghost.remove();
      const held = app.querySelector('.dcard[data-uid="' + CSS.escape(cur.uid) + '"]');
      if (held) held.classList.remove('dragsrc');
    };
    if (t) { t.play(); played(); return; }
    if (drop && ev && cur.field && onField(ev.clientX, ev.clientY)) { UI.flow.playHand(cur.uid); played(); return; }
    if (drop && ev && cur.kind === 'energy') UI.toast(energyHint(cur, ev));
    /* Back to the hand: glide to where the card sits (instant with Animations off / reduced motion). Transform only. */
    const src = app.querySelector('.dcard[data-uid="' + CSS.escape(cur.uid) + '"]') || cur.el;
    const r = src.getBoundingClientRect();
    const calm = document.documentElement.dataset.anim === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const done = () => { cur.ghost.remove(); src.classList.remove('dragsrc'); };
    if (calm || !r.width) { done(); return; }
    const g = cur.ghost.getBoundingClientRect();
    cur.ghost.classList.add('back');
    cur.ghost.style.setProperty('--dx', (r.left + r.width / 2 - (g.left + g.width / 2)) + 'px');
    cur.ghost.style.setProperty('--dy', (r.top + r.height / 2 - (g.top + g.height / 2)) + 'px');
    setTimeout(done, 220);
  }

  app.addEventListener('pointerdown', (ev) => {
    if (!app.classList.contains('desk') || ev.button !== 0 || d) return;
    const el = ev.target.closest && ev.target.closest('.dcard');
    if (!el || UI.st.pick) return;
    d = { uid: el.dataset.uid, kind: null, el, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false, slots: [] };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!d || ev.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < MOVE) return;
      const s = UI.st.g, c = E.handCard(s.players[UI.st.viewer], d.uid);
      const kind = c ? E.def(c).kind : null;
      if (kind === 'energy') {
        /* Energy with no legal Mosje (or not your main phase): say why, and the press does nothing more. */
        const info = E.playInfo(s, UI.st.viewer, c);
        if (!info.ok || info.kind !== 'attach') { UI.toast(info.reason || 'Energy can’t go on a Mosje now'); swallowUntil = Date.now() + 400; d = null; return; }
      } else if (kind !== 'mosje') {
        /* A Place, a Piecie, a Snelle: one that can't be played now says why, and the press does nothing more. */
        const info = c && !UI.watching() ? E.playInfo(s, UI.st.viewer, c) : null;
        if (!info || !info.ok) { if (info) UI.toast(info.reason); swallowUntil = Date.now() + 400; d = null; return; }
      }
      d.kind = kind;
      begin(ev);
    }
    ev.preventDefault();
    follow(ev);
  });
  document.addEventListener('pointerup', (ev) => { if (d && ev.pointerId === d.id) end(true, ev); });
  document.addEventListener('pointercancel', (ev) => { if (d && ev.pointerId === d.id) end(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && d && d.on) end(false); });
  /* A card picture is an <img>: the browser would start its own drag and cancel ours (pointercancel). Stop that. */
  app.addEventListener('dragstart', (ev) => { if (ev.target.closest && ev.target.closest('.dcard')) ev.preventDefault(); });
  app.addEventListener('click', (ev) => { if (Date.now() < swallowUntil) { swallowUntil = 0; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);

  /* A render during a drag drew new tiles: mark the slots again. */
  UI.deskDragRender = function () {
    if (!d || !d.on) return;
    d.slots = slots(d.uid);
    d.field = fieldCard(d.uid);
    mark(true);
    const el = app.querySelector('.dcard[data-uid="' + CSS.escape(d.uid) + '"]');
    if (el) { el.classList.add('dragsrc'); d.el = el; }
    if (!d.ghost.isConnected) app.appendChild(d.ghost);
  };
})(window.UI, window.MosjesEngine);
