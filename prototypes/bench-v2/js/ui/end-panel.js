/* Bench v2: the look of the Game over pop-up, shared by every game (screens.js and, for a friend match, live-game.js).
   The result big, then what you got as big numbers, then the rest as quiet lines. Look: css/screens/battle-panels.css.
   o = { eyebrow, title, why, facts, buttons: html;
         got: null or { tiles: [[number, what]], xp, level (MosjesLevel), notes: [html], none: nothing counted, wear: list } } */
(function (UI) {
  'use strict';
  const tile = (n, what, cls) => '<div class="end-tile ' + (cls || '') + '"><b>' + UI.esc(n) + '</b> <small>' + UI.esc(what) + '</small></div>';

  /* Cards of yours that got a little damaged this game (js/app/wear.js). No list: this game can't wear them. */
  function wear(list) {
    if (!list) return '';
    if (!list.length) return '<p class="wear-note">Your cards came through this game without a scratch.</p>';
    return '<p class="wear-note"><b>Wear:</b> ' + list.map((x) => UI.esc(window.MosjesMarketUI.cardName(x.id)) + ' (' + x.part + ' ' + x.from + ' → ' + x.to + ')').join(', ') + '</p>';
  }

  UI.endPanel = function (o) {
    const g = o.got || {}, L = window.MosjesLevelUI, notes = g.notes || [];
    const tiles = (g.tiles || []).map((t) => tile(t[0], t[1])).concat(
      (g.xp || []).filter((x) => x.xp > 0).map((x) => tile('+' + UI.num(x.xp), 'XP' + (x.why ? ' ' + x.why : ''), 'lvl-pop')));
    const got = (tiles.length ? '<div class="end-tiles">' + tiles.join('') + '</div>' : '') +
      (g.level && L ? L.line(g.level) : '') + notes.map((t) => '<p>' + t + '</p>').join('');
    return '<header class="end-head"><p class="eyebrow">' + o.eyebrow + '</p><h2>' + o.title + '</h2><p>' + o.why + '</p></header>' +
      (got ? '<div class="reward' + (g.none ? ' none' : '') + '">' + got + '</div>' : '') +
      '<div class="end-facts"><p>' + o.facts + '</p>' + wear(g.wear) + '</div>' +
      '<div class="row">' + o.buttons + '</div>';
  };
})(window.UI);
