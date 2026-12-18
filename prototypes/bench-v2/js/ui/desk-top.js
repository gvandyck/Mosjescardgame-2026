/* Bench v2 desktop battle: the opponent's line at the top, with the LAST TURN chip (BATTLE-FACE-OFF.md). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  /* KO track: three circles, filled red per Knock Out. */
  UI.deskKo = (n, who) => '<span class="dkos" role="img" aria-label="' + who + ' Knock Outs: ' + n + ' of 3">' +
    [0, 1, 2].map((i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span>';

  /* The opponent's most recent turn number, or -1. */
  UI.lastTurnOf = function (s, p) {
    let t = -1;
    s.log.forEach((l) => { if (l.big && l.p === p && /^Turn \d+:/.test(l.text)) t = l.t; });
    return t;
  };

  /* Short "extras" for the chip; lines that don't fit one of these stay in the log only. */
  const SHORT = [
    [/ puts (.+) on de Bank\.$/, '+ $1 to de Bank'], [/ attaches (.+) to .+\.$/, '+ $1'], [/ plays the Place (.+)\.$/, '+ $1'],
    [/ retreats .+ and moves (.+) up/, '+ $1 moved up'], [/ plays (.+)\.$/, '+ $1']
  ];
  const shorten = (text) => { for (const [re, out] of SHORT) { const m = text.match(re); if (m) return out.replace('$1', m[1]); } return ''; };

  function lastTurnChip(s, opp) {
    const t = UI.lastTurnOf(s, opp);
    const lines = UI.recapLines(s, opp);
    if (t < 0 || !lines.length) return '';
    const hit = lines.find((l) => / damage to |Knock/.test(l));
    const atk = lines.find((l) => / attacks with /.test(l));
    let main = hit ? esc(hit.replace(/\.$/, '')).replace(/= (\S+) damage/, '= <b class="dmg">$1</b> damage') : '';
    if (atk && hit) main = esc(atk.replace(/^.+ attacks with /, '').replace(/!$/, '')) + ': ' + main;
    else if (atk) main = esc(atk.replace(/!$/, ''));
    const extras = lines.map(shorten).filter(Boolean);
    const more = extras.length > 3 ? ' · +' + (extras.length - 3) + ' more' : '';
    const rest = extras.slice(0, 3).join(' · ') + more;
    if (!main && !rest) main = esc(lines[lines.length - 1]);
    return '<button class="dlast" data-do="lastTurn" data-t="' + t + '" aria-label="Last turn: open the log at turn ' + t + '">' +
      '<span class="dlast-k">Last turn</span><span class="dlast-main">' + main + '</span>' + (rest ? '<span class="dlast-x">' + esc(rest) + '</span>' : '') + '</button>';
  }

  UI.deskTop = function (s) {
    const v = UI.st.viewer, opp = E.other(v), them = s.players[opp];
    return '<header class="bar top dtop"><div class="dwho">' + window.MosjesPics.seat(opp, them.name, 'av-bar them') +
      '<div><b>' + esc(them.name) + '</b><small>Hand ' + them.hand.length + ' · Deck ' + them.deck.length + ' · Discard ' + them.discard.length + '</small></div>' +
      UI.deskKo(them.ko.length, 'Their') + '</div>' +
      '<div class="dtools">' + lastTurnChip(s, opp) + '<button class="btn" data-do="logOpen">Log</button>' +
      '<button class="iconbtn" data-do="menu" aria-label="Menu">' + UI.board.MENU_ICON + '</button></div></header>';
  };
})(window.UI, window.MosjesEngine);
