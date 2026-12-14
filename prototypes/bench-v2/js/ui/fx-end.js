/* Bench v2 (Phase 75, plan 75-06): game over: the victory blast and the defeat slam (D-07, D-10, D-13).
   UI.tick (app.js, 'over' branch) calls UI.fxOver(s) once per game after UI.onGameOver filled UI.st.reward; when the
   queued moment ends the runner calls UI.tick again and the existing end sheet (UI.showEnd) opens. A tap skips.
   Victory: Obby-head confetti in the foil rainbow (approved D-07 exception), a giant VICTORY, coins counting up, any free packs, a buzz.
   Defeat: the screen dims and DEFEAT slams down with a big shake, no buzz. Timing lives in css/fx-end.css (--dur-win).
   T-75-13: every text goes in through textContent (player names come from the save); coins are coerced with Number(). */
(function (UI) {
  'use strict';

  UI.fxOver = function (s) {
    if (UI.animMode() === 'off' || s.winner === null || s.winner === undefined) return false;
    const mode = UI.st.mode;
    const mine = mode === 'bot' || mode === 'live' || !!UI.st.auto;   // vs Bot, a friend match and Auto battle: your own win or loss
    const win = mine ? s.winner === UI.st.viewer : true; // hot seat and Bot vs Bot celebrate the winner
    const reward = UI.st.reward;
    const coins = Number(reward && reward.coins) || 0;
    const packs = Number(reward && reward.packs) || 0;
    UI.fxRun([{ kind: win ? 'win' : 'lose', name: s.players[s.winner].name, coins, packs, showName: !mine }]);
    return true;
  };

  const child = (parent, cls, text) => {
    const el = document.createElement('div');
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  };

  UI.fxPlayer('win', (m, fx) => {
    const dur = fx.ms('win');
    const el = fx.add('fx-victory', '');
    for (let i = 0; i < 24; i++) {
      const c = document.createElement('i');
      c.className = 'fx-confetto';
      fx.vars(c, {
        '--x': (Math.random() * 100).toFixed(1) + '%',
        '--r': Math.round(Math.random() * 1080 - 540) + 'deg',
        '--s': (0.6 + Math.random() * 0.8).toFixed(2),
        '--d': Math.round(Math.random() * 600 * fx.k) + 'ms'
      });
      el.appendChild(c);
    }
    const box = child(el, 'fx-endbox');
    child(box, 'fx-word', 'VICTORY');
    if (m.showName) child(box, 'fx-sub', m.name + ' wins');
    if (m.coins > 0) {
      const coins = child(box, 'fx-coins', '+0 coins');
      const show = (n) => { coins.textContent = '+' + n + ' coins'; };
      if (UI.fxHolding) show(m.coins);
      else {
        const t0 = performance.now(), a = dur * .35, b = dur * .75;
        const step = (now) => {
          if (!coins.isConnected) return;
          const f = Math.min(1, Math.max(0, (now - t0 - a) / Math.max(1, b - a)));
          show(Math.round(m.coins * f));
          if (f < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }
    if (m.packs > 0) child(box, 'fx-packs', '+' + m.packs + (m.packs === 1 ? ' free pack' : ' free packs'));
    fx.block(true);
    fx.after(dur * .3, () => fx.buzz([60, 40, 60, 40, 220]));
    fx.after(dur, fx.done);
  });

  UI.fxPlayer('lose', (m, fx) => {
    const dur = fx.ms('win');
    const el = fx.add('fx-defeat', '');
    child(el, 'fx-dim');
    const box = child(el, 'fx-endbox');
    child(box, 'fx-word', 'DEFEAT');
    fx.vars(fx.app, { '--fx-delay': Math.round(dur * .25) + 'ms' });
    fx.cls(fx.app, 'fx-shake-big');
    fx.block(true);
    fx.after(dur, fx.done);
  });
})(window.UI);
