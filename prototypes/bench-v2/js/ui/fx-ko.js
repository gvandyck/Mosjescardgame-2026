/* Bench v2 (Phase 75, plan 75-05): Knock Out: flash + shatter + fall, KNOCK OUT slam, big shake, KO buzz (D-03, D-13).
   Detector (order 40) finds new KO entries and builds a ghost tile from the state BEFORE the KO (the real tile is gone
   after the render), placed where the old tile was (cap.tiles). The ghost renders in #fx, outside .phone where --aw/--bw
   live, so it gets a concrete px width. Timing lives in css/fx-ko.css as fractions of --dur-ko; tap skips (fx.block).
   T-75-10: the ghost markup only comes from UI.tile (renderTile escapes); T-75-11: data-mos stripped, buttons tabindex -1. */
(function (UI, E) {
  'use strict';
  const ok = (r) => (r && r.width > 0 && r.height > 0 ? r : null); // a hidden board measures 0 x 0

  UI.fxDetect(40, (prev, next, action, actor, cap) => {
    const out = [];
    next.players.forEach((pl, p) => {
      pl.ko.slice(prev.players[p].ko.length).forEach((k) => {
        const f = E.findMos(prev, k.uid);
        if (!f) return;
        const rect = ok(cap.tiles[k.uid]);
        const width = (rect ? Math.round(rect.width) : (f.where === 'active' ? 132 : 96)) + 'px';
        const tile = (extra) => UI.tile(prev, f.mos, Object.assign({ width, active: f.where === 'active', them: f.p !== UI.st.viewer, tilt: UI.tilt(k.uid, f.where === 'active' ? 'active' : 'bench') }, extra));
        // html breaks with the HP bar empty; before stands on the board until then (fx-stand.js)
        out.push({ kind: 'ko', uid: k.uid, owner: f.p, where: f.where, before: tile(), html: tile({ damage: Math.max(E.maxHp(f.mos), f.mos.damage) }), rect });
      });
    });
    return out;
  });

  UI.fxPlayer('ko', (m, fx) => {
    const dur = fx.ms('ko');
    const rect = m.rect || ok(fx.slot(m.owner, m.where));
    if (!rect) { fx.done(); return; }
    const shard = (n) => '<div class="fx-shard s' + n + '">' + m.html + '</div>';
    const ghost = fx.add('fx-ghost', shard(1) + shard(2) + shard(3) + '<div class="fx-flash"></div>', rect);
    ghost.querySelectorAll('[data-mos]').forEach((el) => el.removeAttribute('data-mos'));
    ghost.querySelectorAll('button').forEach((el) => el.setAttribute('tabindex', '-1'));
    fx.text('fx-koslam', 'KNOCK OUT');
    fx.vars(fx.app, { '--fx-delay': Math.round(dur * .45) + 'ms' });
    fx.cls(fx.app, 'fx-shake-big');
    fx.block(true);
    fx.after(dur * .45, () => fx.buzz([90, 50, 180]));
    fx.after(dur, fx.done);
  });
})(window.UI, window.MosjesEngine);
