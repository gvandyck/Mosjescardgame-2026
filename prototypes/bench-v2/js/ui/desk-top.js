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
  /* The chip uses a Mosje's short name ("Jeffrey", not "Jeffrey, The Maple…"); the log keeps the full one. */
  const shortName = (n) => n.replace(/, The .+$/, '');
  const shorten = (text) => { for (const [re, out] of SHORT) { const m = text.match(re); if (m) return out.replace('$1', shortName(m[1])); } return ''; };
  const more = (n) => '+' + n + ' more';

  function lastTurnChip(s, opp) {
    const t = UI.lastTurnOf(s, opp);
    const lines = UI.recapLines(s, opp);
    if (t < 0 || !lines.length) return '';
    const hit = lines.find((l) => / damage to |Knock/.test(l));
    const atk = lines.find((l) => / attacks with /.test(l));
    let main = hit ? esc(hit.replace(/\.$/, '')).replace(/= (\S+) damage/, '= <b class="dmg">$1</b> damage') : '';
    const atkName = atk ? atk.replace(/^.+ attacks with /, '').replace(/!$/, '') : '';
    if (atk && hit && !hit.startsWith(atkName)) main = esc(atkName) + ': ' + main;   // the damage maths usually starts with the attack's name already
    else if (atk && !hit) main = esc(atk.replace(/!$/, ''));
    const extras = lines.map(shorten).filter(Boolean);
    if (!main && !extras.length) main = esc(lines[lines.length - 1]);
    /* Every event is a whole piece; UI.deskFitLast drops pieces from the end (never cuts a word) and counts them in "+N more". */
    const items = extras.map((x) => '<span class="dlast-i">' + esc(x) + '</span>').join('');
    return '<button class="dlast" data-do="lastTurn" data-t="' + t + '" aria-label="Last turn: open the log at turn ' + t + '">' +
      '<span class="dlast-k">Last turn</span>' + (main ? '<span class="dlast-main">' + main + '</span>' : '') +
      (items ? '<span class="dlast-x">' + items + '<span class="dlast-more" hidden></span></span>' : '') + '</button>';
  }

  /* After the render: while the chip's text does not fit, hide the last event and show "+N more" instead. */
  UI.deskFitLast = function (app) {
    const chip = app && app.querySelector('.dlast');
    if (!chip) return;
    chip.classList.remove('wrap');
    const items = [...chip.querySelectorAll('.dlast-i')], tag = chip.querySelector('.dlast-more');
    const over = () => chip.scrollWidth > chip.clientWidth + 1 || chip.scrollHeight > chip.clientHeight + 1;
    items.forEach((i) => { i.hidden = false; });
    if (tag) tag.hidden = true;
    let hidden = 0;
    while (over() && hidden < items.length) {
      items[items.length - 1 - hidden].hidden = true; hidden++;
      tag.hidden = false; tag.textContent = more(hidden);
    }
    if (over()) chip.classList.add('wrap');   // only the attack line left and still too long: it wraps to a second line
  };

  UI.deskTop = function (s) {
    const v = UI.st.viewer, opp = E.other(v), them = s.players[opp];
    return '<header class="bar top dtop"><div class="dwho">' + window.MosjesPics.seat(opp, them.name, 'av-bar them') +
      '<div><b>' + esc(them.name) + '</b><small>Hand ' + them.hand.length + ' · Deck ' + them.deck.length + ' · Discard ' + them.discard.length + '</small></div>' +
      UI.deskKo(them.ko.length, 'Their') + '</div>' +
      '<div class="dtools">' + lastTurnChip(s, opp) +   // the log opens from the LOG tab on the right edge or the chip (19 Dec: one Log button, not two)
      '<button class="iconbtn" data-do="menu" aria-label="Menu">' + UI.board.MENU_ICON + '</button></div></header>';
  };
})(window.UI, window.MosjesEngine);
