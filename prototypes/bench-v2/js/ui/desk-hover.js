/* Bench v2 desktop battle: a calm hover on the fanned hand (Gandalf, 19 Dec: "too jittery").
   CSS :hover followed the moving card: a lift, a turn or a neighbour sliding away moved the card from under the mouse,
   the lift dropped, the card came back under the mouse, and so on. Here the card under the mouse is worked out from the
   fan's RESTING layout (UI.fanSlot), which never moves: each card owns the strip halfway to its neighbours, from the
   bottom edge up to its resting top; the lifted card also keeps its whole lifted shape. Switching to a neighbour needs
   HYST px past the halfway line. The lift itself is the .lift class (css/battle-desk.css), one shared transition. */
(function (UI) {
  'use strict';
  const app = document.getElementById('app');
  const HYST = 10, LIFT = 1.2174, RISE = 6;   // stage px; the lifted scale and how far above the edge it sits (battle-desk.css)
  let cur = null;   // uid of the lifted card, or null

  function zone(cx, cy) {
    const hand = app.querySelector('.dhand'), cards = hand ? Array.from(hand.querySelectorAll('.dcard')) : [];
    if (!cards.length) return null;
    const k = UI.deskScale(window.innerWidth, window.innerHeight), r = hand.getBoundingClientRect();
    const x = (cx - r.left) / k, up = (window.innerHeight - cy) / k;   // stage px from the fan's centre / above the bottom
    if (up < 0) return null;
    const n = cards.length, slots = cards.map((_, i) => UI.fanSlot(i, n));
    const W = cards[0].offsetWidth, H = cards[0].offsetHeight;
    const strip = (px) => { let i = 0; while (i < n - 1 && px >= (slots[i].x + slots[i + 1].x) / 2) i++; return i; };
    const c = cards.findIndex((el) => el.dataset.uid === cur);
    const inLift = c >= 0 && Math.abs(x - slots[c].x) <= W * LIFT / 2 && up <= H * LIFT + RISE;
    if (x < slots[0].x - W / 2 || x > slots[n - 1].x + W / 2) return inLift ? cur : null;
    let i = strip(x);
    if (c >= 0 && i !== c && strip(x - Math.sign(i - c) * HYST) === c) i = c;   // not far enough past the line yet
    if (up <= H - slots[i].drop || (i === c && up <= H * LIFT + RISE)) return cards[i].dataset.uid;
    return inLift ? cur : null;   // above the neighbour's top but still on the lifted card: keep it
  }

  /* Put .lift on the current card (after every render too: innerHTML drew new buttons). */
  UI.deskHoverApply = function () {
    app.querySelectorAll('.dcard.lift').forEach((el) => { if (el.dataset.uid !== cur) el.classList.remove('lift'); });
    const el = cur && app.querySelector('.dcard[data-uid="' + CSS.escape(cur) + '"]');
    if (el) el.classList.add('lift'); else if (cur) cur = null;
  };
  UI.deskHoverClear = function () { cur = null; UI.deskHoverApply(); };

  document.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch' || !app.classList.contains('desk') || (UI.deskDragging && UI.deskDragging())) return;
    const onApp = ev.target.closest && ev.target.closest('#app') && !ev.target.closest('.ddrawer, .dscrim');
    const next = onApp ? zone(ev.clientX, ev.clientY) : null;
    if (next === cur) return;
    cur = next;
    UI.deskHoverApply();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { if (cur) UI.deskHoverClear(); });
  window.addEventListener('blur', () => { if (cur) UI.deskHoverClear(); });
})(window.UI);
