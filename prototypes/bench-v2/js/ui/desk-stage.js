/* Bench v2 desktop battle, "A + fanned hand" (docs/proto-bench-v2/BATTLE-FACE-OFF.md): screens 1100 px and wider.
   Everything is drawn on a 1920x1080 stage, scaled with one factor k = min(width / 1920, height / 1080); the stage grows to
   fill other shapes. The phone layout (js/ui/board.js) is untouched below 1100 px. */
(function (UI, E) {
  'use strict';
  const MQ = window.matchMedia('(min-width: 1100px)');
  UI.isDesk = () => MQ.matches;
  MQ.addEventListener('change', () => { if (UI.st && UI.st.g) UI.render(); });

  UI.deskScale = (w, h) => Math.min(w / 1920, h / 1080);
  UI.deskFit = function () {
    const stage = document.querySelector('#app.desk > .stage');
    if (!stage) return;
    const w = window.innerWidth, h = window.innerHeight, k = UI.deskScale(w, h);
    stage.style.width = (w / k) + 'px'; stage.style.height = (h / k) + 'px'; stage.style.transform = 'scale(' + k + ')';
  };
  window.addEventListener('resize', () => { UI.deskFit(); UI.deskFitLast(document.getElementById('app')); });

  function placeSlot(s) {
    const B = UI.board, card = s.place
      ? '<button class="dplacecard" data-do="inspectPlace" aria-label="Place: ' + UI.esc(E.def(s.place).name) + '">' + UI.card(s.place, 'var(--bw)') + '</button>'
      : '<div class="tile empty" style="--tw:var(--bw)">No Place</div>';
    return '<div class="dplace">' + card + '<p class="dlabel">Place<small>Shared</small>' + B.lastingNotes(s) + '</p></div>';
  }

  function board(s) {
    const B = UI.board, v = UI.st.viewer, opp = E.other(v);
    /* The playmats you and they wear (Looks shop), dimmed under each side's row: css/pics.css draws .zone[data-mat]. */
    const mat = (side, p) => { const a = window.MosjesPics.mat(p); return a ? '<div class="zone ' + side + ' dmat" aria-hidden="true"' + a + '></div>' : ''; };
    return '<section class="dboard" aria-label="Board">' + mat('them', opp) + mat('you', v) +
      '<div class="dbench them" aria-label="Their Bench">' + B.benchRow(s, opp) + '</div>' +
      '<div class="dact them" aria-label="Their Active">' + B.activeRow(s, opp) + '</div>' + placeSlot(s) +
      '<div class="dvs" aria-hidden="true"><i></i><span>VS</span><i></i></div>' +
      '<div class="dbench you" aria-label="Your Bench">' + B.benchRow(s, v) + '</div>' +
      '<div class="dact you" aria-label="Your Active">' + B.activeRow(s, v) + '</div>' +
      '<div class="dside">' + UI.deskAttacks(s) + '</div></section>';
  }

  UI.renderDesk = function () {
    const s = UI.st.g, app = document.getElementById('app');
    const box = app.querySelector('.ddrawer .dlog'), keep = box ? box.scrollTop : 0;
    app.classList.add('desk');
    app.innerHTML = '<div class="stage">' + UI.deskTop(s) + board(s) + UI.deskCorners(s) + UI.deskHand(s) + UI.deskLog(s) + '</div>';
    const sel = UI.deskSel(s), pl = s.players[UI.st.viewer];
    if (sel && sel !== pl.active) { const el = app.querySelector('[data-mos="' + sel.uid + '"]'); if (el) el.classList.add('sel'); }
    UI.deskFit();
    UI.deskLogPlace(app, keep);
    UI.deskFitLast(app);
    UI.deskHoverApply();
    UI.deskDragRender();
  };
})(window.UI, window.MosjesEngine);
