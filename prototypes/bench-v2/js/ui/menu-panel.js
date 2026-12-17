/* Bench v2: the look of the in-battle Menu, shared by every game (Vs bot, Auto battle, friend match). Look: css/screens/battle-menu.css.
   o = { line: html under the title, speed: show the Speed row, quiet: html of the quiet group, leave: html of the last group } */
(function (UI) {
  'use strict';
  const X = '<button class="x-close" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const set = (label, seg) => '<div class="menu-set"><label class="fld">' + label + '</label>' + seg + '</div>';

  UI.menuPanel = (o) =>
    '<header class="menu-head"><div><h2>Menu</h2><p>' + o.line + '</p></div>' + X + '</header>' +
    '<div class="menu-sets">' +
      set('Pop-ups', UI.seg('popups', UI.POPUP_NAMES, UI.popWait())) +
      set('Animations', UI.seg('anim', UI.ANIM_NAMES, UI.animSetting())) +
      (UI.reducedMotion() ? '<p class="hint">Your device asks for reduced motion, so animations stay off.</p>' : '') +
      (o.speed ? set('Speed', UI.seg('speed', UI.SPEED_NAMES, UI.st.speed)) : '') +
    '</div>' +
    '<div class="row"><button class="btn" data-do="log">Log</button><button class="btn" data-do="rules">How to play</button></div>' +
    (o.quiet ? '<div class="menu-quiet">' + o.quiet + '</div>' : '') +
    (o.leave ? '<div class="row menu-leave">' + o.leave + '</div>' : '');
})(window.UI);
