/* Bench v2: the look of the pop-up behind Settings › Battle › More. Look: css/screens/battle-panels.css.
   The settings, How to play, the log and the way out are in your menu since 25 Dec 2026 (js/app/me-menu.js).
   o = { line: html under the title, acts: html of the buttons } */
(function (UI) {
  'use strict';
  const X = '<button class="x-close" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  UI.menuPanel = (o) => '<header class="menu-head"><div><h2>This battle</h2><p>' + o.line + '</p></div>' + X + '</header><div class="row menu-acts">' + o.acts + '</div>';
})(window.UI);
