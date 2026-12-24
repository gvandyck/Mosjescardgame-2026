/* Bench v2: a heal makes the HP bar grow back (Gandalf, 24 Dec). The moment ends at once: the bar grows by itself
   (css/fx-hit.css), so a heal never slows the battle. Runs first (order 5), so the bar never shows its new width early. */
(function (UI, E) {
  'use strict';

  UI.fxDetect(5, (prev, next) => {
    const heals = [];
    prev.players.forEach((pl) => E.mosjesOf(pl).forEach((m) => {
      const f = E.findMos(next, m.uid);
      if (f && UI.hpPct(f.mos) > UI.hpPct(m)) heals.push({ uid: m.uid, from: UI.hpPct(m) / UI.hpPct(f.mos) });
    }));
    return heals.length ? [{ kind: 'heal', heals }] : [];
  });

  UI.fxPlayer('heal', (m, fx) => {
    m.heals.forEach((h) => {
      const tile = fx.tile(h.uid), bar = tile && tile.querySelector('.hpbar > span');
      if (!bar) return;
      fx.vars(bar, { '--hp-from': h.from.toFixed(3) });
      bar.classList.add('fx-grow');   // not fx.cls: it must outlive this moment
    });
    fx.done();
  });
})(window.UI, window.MosjesEngine);
