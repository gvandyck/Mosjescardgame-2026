/* Bench v2 desktop battle: how the hand and the tiles answer (BATTLE-FACE-OFF.md).
   Hand: hover / keyboard focus / first tap lifts a card; a click / Enter / second tap opens its pop-up (Play is there).
   Your Mosje: a click (or Enter) selects it for the Attacks panel; a second click (Enter) on the selected one opens its pop-up.
   Their Mosje: a click opens its pop-up. Everywhere: right-click, the keyboard's menu key (Shift+F10) or a long-press opens
   the pop-up. Targeting is unchanged (a click picks). */
(function (UI, E) {
  'use strict';
  const app = document.getElementById('app');
  const LONG = 500;
  let pointer = 'mouse', press = null, start = null, swallowUntil = 0;   // swallowUntil: a long-press just inspected (ms timestamp)

  const inspect = (el) => (el.dataset.mos ? UI.inspectMos(el.dataset.mos) : UI.inspectHand(el.dataset.uid));
  const target = (ev) => (ev.target.closest ? ev.target.closest('#app.desk .dcard, #app.desk [data-mos]') : null);
  const dropLift = () => app.querySelectorAll('.dcard.lift').forEach((c) => c.classList.remove('lift'));

  /* A click (or the second tap) opens the card pop-up, where Play is, as on the phone (Gandalf, 18 Dec: B). */
  UI.deskHandClick = function (el, ev) {
    if (UI.st.pick) return;
    const touch = (ev && 'pointerType' in ev ? ev.pointerType : pointer) === 'touch';
    if (touch && !el.classList.contains('lift')) { dropLift(); el.classList.add('lift'); return; }
    UI.inspectHand(el.dataset.uid);
  };

  UI.deskTile = function (uid) {
    const s = UI.st.g, pl = s.players[UI.st.viewer], mine = E.mosjesOf(pl).some((m) => m.uid === uid);
    const sel = UI.deskSel(s);
    if (!mine || (sel && sel.uid === uid)) { UI.inspectMos(uid); return; }
    UI.st.sel = uid;
    UI.render();
  };

  const stop = () => { clearTimeout(press); press = null; };
  app.addEventListener('pointerdown', (ev) => {
    pointer = ev.pointerType || 'mouse';
    if (!app.classList.contains('desk')) return;
    const el = target(ev);
    if (!el || !el.classList.contains('dcard')) dropLift();
    if (pointer !== 'touch' || !el || UI.st.pick) return;
    start = { x: ev.clientX, y: ev.clientY };
    stop();
    press = setTimeout(() => { press = null; swallowUntil = Date.now() + 900; inspect(el); }, LONG);
  }, true);
  app.addEventListener('pointermove', (ev) => { if (press && start && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) stop(); }, true);
  app.addEventListener('pointerup', stop, true);
  app.addEventListener('pointercancel', stop, true);
  /* The click after a long-press must not also play or select. */
  app.addEventListener('click', (ev) => { if (Date.now() < swallowUntil) { swallowUntil = 0; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  app.addEventListener('contextmenu', (ev) => {
    const el = target(ev);
    if (!el || UI.st.pick) return;
    ev.preventDefault();
    if (Date.now() < swallowUntil) return;   // a phone's long-press: the timer already opened it
    stop();
    inspect(el);
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && UI.st.logOpen && app.classList.contains('desk') && !UI.st.sheetOpen) UI.deskLogClose(); });
})(window.UI, window.MosjesEngine);
