/* Bench v2 desktop battle: the log as a drawer from the right, closed by default (BATTLE-FACE-OFF.md).
   Opened by the LOG tab on the screen edge, the Log button, or the LAST TURN chip (at that turn). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;
  const CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const DAMAGE = /damage|Knock/i;

  UI.deskLogOpen = function (turn) { UI.st.logOpen = true; UI.st.logFilter = UI.st.logFilter || 'all'; UI.st.logJump = turn >= 0 ? turn : null; UI.render(); };
  UI.deskLogClose = function () { UI.st.logOpen = false; UI.render(); };
  UI.deskLogFilter = function (f) { UI.st.logFilter = f; UI.render(); };

  function lines(s) {
    const v = UI.st.viewer, f = UI.st.logFilter || 'all';
    const keep = (l) => (f === 'dmg' ? DAMAGE.test(l.text) : f === 'them' ? l.p !== v : true);
    const turns = [], head = {};
    /* "Turn 6: Bot" becomes the turn's header, not a line. */
    s.log.forEach((l) => { const m = l.big && l.text.match(/^Turn \d+: (.+)$/); if (m) head[l.t] = m[1]; });
    s.log.filter((l) => keep(l) && !/^Turn \d+: /.test(l.text)).forEach((l) => { const last = turns[turns.length - 1]; if (last && last.t === l.t) last.list.push(l); else turns.push({ t: l.t, list: [l] }); });
    if (!turns.length) return '<p class="dlog-none">Nothing here yet</p>';
    return turns.reverse().map((g) => '<section data-turn="' + g.t + '"><p class="dlog-h">Turn ' + g.t + (head[g.t] ? ' · ' + esc(head[g.t]) : '') + '</p>' + g.list.slice().reverse().map((l) =>
      '<div class="' + (l.p === v ? 'me' : 'them') + (l.big ? ' big' : '') + '">' + esc(l.text) + '</div>').join('') + '</section>').join('');
  }

  UI.deskLog = function (s) {
    const tab = '<button class="dlogtab glass" data-do="logOpen" aria-label="Open the log">Log</button>';
    if (!UI.st.logOpen) return tab;
    const opp = s.players[E.other(UI.st.viewer)];
    return tab + '<div class="dscrim" data-do="logClose"></div><aside class="ddrawer glass" role="dialog" aria-label="Log">' +
      '<header><b>Log</b>' + UI.logCopyBtn() + '<button class="iconbtn" data-do="logClose" aria-label="Close the log">' + CLOSE + '</button></header>' +
      UI.seg('logFilter', [['all', 'All'], ['dmg', 'Damage'], ['them', opp.name + ' only']], UI.st.logFilter || 'all') +
      '<div class="dlog log">' + lines(s) + '</div></aside>';
  };

  /* After a render: keep the drawer where it was, or jump to the asked turn. */
  UI.deskLogPlace = function (app, keepTop) {
    const box = app.querySelector('.ddrawer .dlog');
    if (!box) return;
    const t = UI.st.logJump;
    UI.st.logJump = null;
    const head = t !== null && t !== undefined ? box.querySelector('[data-turn="' + t + '"]') : null;
    box.scrollTop = head ? head.offsetTop :   /* .dlog is position: relative */ keepTop || 0;
  };
})(window.UI, window.MosjesEngine);
