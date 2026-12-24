/* Bench v2: a Knocked Out Mosje stays on the board until its own Knock Out moment (Gandalf, 24 Dec: the HP bar runs
   empty, then the card breaks). The real tile is gone after the render, so every moment before it (the card, the hit,
   another Knock Out) shows the old tile in #fx. Before the hit it has its old HP, after it an empty bar. */
(function (UI) {
  'use strict';
  const isHit = (m) => m.kind === 'attack' || m.kind === 'hit';

  /* Called by the runner (fx-queue.js) before each moment plays. */
  UI.fxStand = function (moment, fx) {
    const standing = {};
    fx.standing = (uid) => standing[uid] || null;
    const hitToCome = isHit(moment) || UI.fxQueue.some(isHit);
    UI.fxQueue.filter((m) => m.kind === 'ko' && m.rect).forEach((m) => {
      const el = fx.add('fx-stand', hitToCome ? m.before : m.html, m.rect);
      el.querySelectorAll('[data-mos]').forEach((b) => { b.removeAttribute('data-mos'); b.setAttribute('tabindex', '-1'); });
      standing[m.uid] = el.querySelector('.tile');
    });
  };
})(window.UI);
