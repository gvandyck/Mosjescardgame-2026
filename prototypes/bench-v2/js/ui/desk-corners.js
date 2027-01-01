/* Bench v2 desktop battle: the bottom corners. Left: whose turn and what's still allowed, your KO count and hand size.
   Right: End turn (Auto battle: Skip to the result; after the game: Result). BATTLE-FACE-OFF.md. */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  function turnLine(s) {
    const st = UI.st, v = st.viewer, line = (cls, main, sub) => '<div class="dturn ' + cls + '"><b><i aria-hidden="true"></i>' + esc(main) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
    if (st.pick) return '<div class="dturn pick" role="status"><b><i aria-hidden="true"></i>' + esc(st.pick.prompt) + '</b><button class="btn" data-do="cancelPick">Cancel</button></div>';
    if (s.phase === 'over' || st.ended) return line('you', 'Game over', '');
    if (s.phase === 'setup') return line('you', 'Setup', 'Choosing Actives');
    const actor = E.actor(s), name = s.players[actor].name + '’s turn';
    const side = actor === v ? 'you' : 'them';   // blue is you, red is them, also when the bot plays your side
    if (st.auto) return line(side, name, 'Turn ' + s.turn + ' of ' + s.turnLimit * 2 + ' · Auto battle');
    if (UI.watching()) return line(side, name, 'Turn ' + s.turn + ' · Bot vs Bot');
    if (s.current === v && actor === v) {
      const pl = s.players[v], bits = ['Turn ' + s.turn];
      if (E.mosjesOf(pl).some((m) => !m.energyAttached)) bits.push('Attach Energy');
      if (E.retreatInfo(s, v).circuit) bits.push('Switch'); else if (!pl.retreated && pl.bench.length) bits.push('Retreat');
      if (s.turn > 1) bits.push('Attack');
      return line('you', 'Your turn', bits.join(' · '));
    }
    if (actor === v) return line('you', 'Your answer', s.players[s.current].name + '’s turn');
    return line('them', name, 'Turn ' + s.turn);
  }

  /* One main button at a time (19 Dec): while an attack can still be used, the attack is the white button and End turn is second. */
  const canAttack = (s, v) => { try { return E.attackInfo(s, v).some((x) => x.ok); } catch (e) { return false; } };

  UI.deskCorners = function (s) {
    const v = UI.st.viewer, me = s.players[v];
    const myTurn = E.inMain(s, v) && !UI.st.pick && !UI.watching();
    const left = '<footer class="bar bottom dbl">' + turnLine(s) + '<div class="dme">' + window.MosjesPics.seat(v, me.name, 'av-bar you') +
      UI.deskKo(me.ko.length, 'Your') + '<small>Hand ' + me.hand.length + '</small></div></footer>';
    const right = UI.endBackBtn('btn primary dend') || (UI.st.auto ? '<button class="btn primary dend" data-do="skip">Skip to the result</button>'
      : '<button class="btn ' + (myTurn && canAttack(s, v) ? '' : 'primary ') + 'dend" data-do="endTurn"' + (myTurn ? '' : ' disabled') + '>End turn</button>');
    return left + right;
  };
})(window.UI, window.MosjesEngine);
