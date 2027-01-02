/* Bench v2: the Game over pop-up, shared by every game (screens.js and, for a friend match, live-game.js).
   A reward moment (Gandalf, 19 Dec: "this can use some UX love too"): the result big with the winning Mosje's art (a blue
   glow when you win, calm when you lose), what you got as big tiles, the XP bar filling up, a small stats row, worn cards
   as chips. Look: css/screens/battle-panels.css. The XP fill is CSS only and follows the Animations setting.
   o = { eyebrow, title, why (html), mood: 'win' | 'loss' | '', art: { src, pos } of the winning Mosje's picture, stats: [[label, value]], buttons: html,
         got: null or { tiles: [[number, what, sub]], xp: [{ xp, why }], level (MosjesLevel.info), notes: [html], none, wear: list } } */
(function (UI) {
  'use strict';
  const esc = UI.esc, SHOWN = 3;
  const tile = (t, cls) => '<div class="end-tile ' + (cls || '') + '"><b>' + esc(t[0]) + '</b> <small>' + esc(t[1]) + '</small>' +
    (t[2] ? ' <span class="end-sub">' + esc(t[2]) + '</span>' : '') + '</div>';

  /* The level bar: what it means, and this game's XP filling in (from → to, parts of 1). */
  function xpBar(gains, v) {
    const L = window.MosjesLevelUI, got = (gains || []).reduce((n, x) => n + Math.max(0, x.xp || 0), 0), up = got > v.into;
    const part = (n) => Math.max(0, Math.min(1, n / v.need)).toFixed(3);
    return '<div class="end-xp' + (up ? ' up' : '') + '" style="--from:' + (up ? 0 : part(v.into - got)) + ';--to:' + part(v.into) + '">' +
      (L ? L.ring(v.level, 40) : '') + '<div class="end-xp-in"><p>' + (up ? '<b class="end-up">Level up!</b> ' : '') +
      '<b>Level ' + v.level + '</b> · ' + UI.num(v.into) + ' / ' + UI.num(v.need) + ' XP</p><span class="lvl-bar"><i></i></span></div></div>';
  }

  /* Cards of yours that got a little damaged this game (js/app/wear.js). No list: this game can't wear them. */
  function chip(x) {
    const d = window.MosjesEngine.def(x.id), art = d && UI.art(d);
    return '<li>' + (art ? '<img src="' + esc(art) + '" alt="" loading="lazy" style="object-position:' + esc(d.artPos || '50% 30%') + '">' : '<i class="no-art"></i>') +
      '<span><b>' + esc(window.MosjesMarketUI.cardName(x.id)) + '</b><small><i aria-hidden="true">↓</i> ' + esc(x.part) + ' ' + esc(x.from) + ' → ' + esc(x.to) + '</small></span></li>';
  }
  function wear(list) {
    if (!list) return '';
    const sl = list.sleeves && window.MosjesSleevesUI ? window.MosjesSleevesUI.end(list.sleeves) : '';   // play sleeves, 31 Dec 2026
    if (!list.length) return sl || '<p class="wear-note">Your cards came through this game without a scratch.</p>';
    const rest = list.slice(SHOWN);
    return '<div class="wear-note"><p class="end-label">Wear</p><ul class="wear-chips">' + list.slice(0, SHOWN).map(chip).join('') + '</ul>' +
      (rest.length ? '<details class="wear-more"><summary>+' + rest.length + ' more</summary><ul class="wear-chips">' + rest.map(chip).join('') + '</ul></details>' : '') + '</div>' + sl;
  }

  const stats = (list) => '<dl class="end-stats">' + list.map(([k, v]) => '<div><dt>' + esc(k) + '</dt> <dd>' + esc(v) + '</dd></div>').join(' ') + '</dl>';

  UI.endPanel = function (o) {
    const g = o.got || {}, notes = g.notes || [];
    const tiles = (g.tiles || []).map((t) => tile(t, t[0] === '+0' ? 'zero' : '')).concat(
      (g.xp || []).filter((x) => x.xp > 0).map((x) => tile(['+' + UI.num(x.xp), 'XP' + (x.why ? ' ' + x.why : '')], 'lvl-pop')));
    const got = (tiles.length ? '<div class="end-tiles">' + tiles.join('') + '</div>' : '') +
      (g.level ? xpBar(g.xp, g.level) : '') + notes.map((t) => '<p>' + t + '</p>').join('');
    return '<header class="end-head"><div class="end-title"><p class="eyebrow">' + o.eyebrow + '</p><h2>' + o.title + '</h2><p>' + o.why + '</p></div>' +
      (o.art ? '<img class="end-art" src="' + esc(o.art.src) + '" alt="" style="object-position:' + esc(o.art.pos) + '">' : '') + '</header>' +
      (got ? '<div class="reward' + (g.none ? ' none' : '') + '">' + got + '</div>' : '') +
      (o.stats && o.stats.length ? stats(o.stats) : '') + wear(g.wear) +
      '<div class="row">' + o.buttons + '</div>';
  };

  /* Opens it. Gandalf, 1 Jan 2027: a click next to it, Esc or Battle log puts it away, so you can look at the board and the
     log; the board's Result button (UI.endBack) brings the same one back. It is kept as it was: nothing is counted twice. */
  UI.openEnd = function (o, handlers) {
    UI.st.endView = { html: UI.endPanel(Object.assign({}, o, { buttons: o.buttons + '<button class="btn" data-do="log">Battle log</button>' })), handlers, mood: o.mood };
    UI.endBack();
  };
  UI.endBack = function () {
    const v = UI.st.endView, away = () => { UI.closeSheet(); UI.render(); };
    UI.openSheet(v.html, Object.assign({ close: away, log: () => { away(); UI.openLog(); } }, v.handlers), { center: true, cls: 'end ' + v.mood, kind: 'end' });
    UI.leaveCard = away;   // Esc
  };
  /* On the board once the game has ended ('' while it is still going): in the place of End turn on desktop, and in the
     Game over bar on a phone, which stays in view however far the board is scrolled. */
  UI.endBackBtn = (cls) => (UI.st.ended && UI.st.endView ? '<button class="' + cls + '" data-do="result">Result</button>' : '');

  /* For the callers: the mood class and the winning Mosje's art. seat = the player looking (null: nobody's own game). */
  UI.endLook = function (s, seat) {
    const w = s.phase === 'over' ? s.winner : null;
    if (w !== 0 && w !== 1) return { mood: '', art: null };
    const top = s.players[w].active, d = top && window.MosjesEngine.def(top);
    return { mood: seat === null || seat === undefined || w === seat ? 'win' : 'loss', art: d && UI.art(d) ? { src: UI.art(d), pos: d.artPos || '50% 30%' } : null };
  };
})(window.UI);
