/* Bench v2 (Phase 75, plan 75-04): turn change: full-width sweep (D-05).
   'YOUR TURN' (blue) or 'THEIR TURN' (red); in Bot vs Bot the player's name in their side's colour. Taps are swallowed for --dur-turn-block,
   then the queue moves on while the band finishes leaving on its own.
   T-75-08: the label (it can hold a player name) goes in through fx.text (textContent), never innerHTML. */
(function (UI) {
  'use strict';

  UI.fxDetect(50, (prev, next) => {
    if (next.phase !== 'main' || (prev.phase === 'main' && prev.turn === next.turn)) return [];
    const watch = UI.st.mode === 'watch';
    let label;
    if (watch) label = String(next.players[next.current].name || '').toUpperCase() + '’S TURN';
    else label = next.current === UI.st.viewer ? 'YOUR TURN' : 'THEIR TURN';
    return [{ kind: 'turn', p: next.current, label, mine: next.current === UI.st.viewer }];
  });

  UI.fxPlayer('turn', (m, fx) => {
    const el = fx.text('fx-sweep ' + (m.mine ? 'mine' : 'them'), m.label);
    el.style.setProperty('--n', String(m.label.length));   // font size fits the label to the screen (css/fx-turn.css)
    fx.block(true);
    fx.after(fx.ms('turn-block'), () => {
      fx.block(false);
      fx.cls(el, 'fx-pass');
      fx.linger(el, fx.ms('turn') - fx.ms('turn-block'));
      fx.done();
    });
  });
})(window.UI);
