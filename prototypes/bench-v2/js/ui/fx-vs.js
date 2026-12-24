/* Bench v2 (Phase 75, plan 75-06): battle start: the VS splash and the board deal-in (D-04, D-10).
   Detector (order 10) fires when the engine leaves 'setup' for 'main' (both Actives chosen). The splash shows the two
   Actives sliding in (them from the right on top, you from the left below), a VS crash with the red/blue glow flaring,
   then it fades at 70% of --dur-vs while the board deals in card by card. All timing is CSS (css/fx-vs.css); a tap skips.
   T-75-14: the splash tiles come from UI.tile (escaped), data-mos stripped, buttons tabindex -1, #fx is aria-hidden. */
(function (UI, E) {
  'use strict';

  UI.fxDetect(10, (prev, next) => {
    if (!(prev.phase === 'setup' && next.phase === 'main')) return [];
    const v = UI.st.viewer, o = E.other(v);
    const you = next.players[v].active, them = next.players[o].active;
    if (!you || !them) return [];
    const tile = (m, side) => UI.tile(next, m, { width: 'var(--aw)', active: true, them: side !== v });
    const who = (p, side) => (window.MosjesPics ? window.MosjesPics.who(p, next.players[p].name, side) : '');
    return [{ kind: 'vs', you: tile(you, v) + who(v, 'you'), them: who(o, 'them') + tile(them, o) }];
  });

  UI.fxPlayer('vs', (m, fx) => {
    const splash = fx.add('fx-vs',
      '<div class="fx-vs-glow"></div>' +
      '<div class="fx-vs-them">' + m.them + '</div>' +
      '<div class="fx-vs-you">' + m.you + '</div>' +
      '<span class="fx-vs-flash"></span><span class="fx-vs-burst"></span>' +
      '<span class="fx-vs-word">VS</span>' +
      '<span class="fx-vs-skip">Tap to skip</span>');
    splash.querySelectorAll('[data-mos]').forEach((el) => el.removeAttribute('data-mos'));
    splash.querySelectorAll('button, [tabindex]').forEach((el) => el.setAttribute('tabindex', '-1'));
    fx.block(true);
    if (fx.app) {
      fx.app.querySelectorAll('.tile:not(.empty), .dplacecard, .pile .pstk, .hand .handbtn').forEach((el, i) => {
        fx.vars(el, { '--delay': Math.round(Math.min(i, 12) * 55 * fx.k) + 'ms' });
        fx.cls(el, 'fx-deal');
      });
    }
    fx.after(fx.ms('vs'), fx.done);
  });
})(window.UI, window.MosjesEngine);
