/* Bench v2: the look of the in-battle Menu, shared by every game (Vs bot, Auto battle, friend match). Look: css/screens/battle-panels.css.
   In sight: how fast the game goes, and the way out. Everything you rarely need sits behind "More" (Gandalf, 17 Dec).
   o = { line: html under the title, speed: show the Speed row, leave: html of the way out, more: html of extra buttons behind More } */
(function (UI) {
  'use strict';
  const X = '<button class="x-close" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const set = (label, seg) => '<div class="menu-set"><label class="fld">' + label + '</label>' + seg + '</div>';

  /* Choosing a setting draws the menu again: More stays as it was. */
  const moreOpen = () => !!document.querySelector('#layer .menu-more[open]');

  UI.menuPanel = (o) =>
    '<header class="menu-head"><div><h2>Menu</h2><p>' + o.line + '</p></div>' + X + '</header>' +
    '<div class="menu-sets">' +
      set('Pop-ups', UI.seg('popups', UI.POPUP_NAMES, UI.popWait())) +
      set('Animations', UI.seg('anim', UI.ANIM_NAMES, UI.animSetting())) +
      (UI.reducedMotion() ? '<p class="hint">Your device asks for reduced motion, so animations stay off.</p>' : '') +
      (o.speed ? set('Speed', UI.seg('speed', UI.SPEED_NAMES, UI.st.speed)) : '') +
    '</div>' +
    '<div class="row">' + o.leave + '</div>' +
    '<details class="menu-more"' + (moreOpen() ? ' open' : '') + '><summary>More</summary><div class="row">' +
      '<button class="btn" data-do="rules">How to play</button><button class="btn" data-do="log">Log</button>' + (o.more || '') + '</div></details>';
})(window.UI);
