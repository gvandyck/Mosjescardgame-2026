/* Bench v2 (Phase 75, plan 75-05): attack: lunge + screen shake + damage number + HP drain + hit buzz (D-02, D-13).
   Detector (order 30) diffs damage on every Mosje in prev vs next (a Mosje gone into a new KO entry counts as down to 0 HP).
   'attack' / 'respond' (a Snelle reaction that resolves the pending attack) get the lunge; any other damage plays 'hit'.
   Timing lives in css/fx-hit.css as fractions of --dur-hit (impact at 50%); JS only sets vectors and ends the moment. */
(function (UI, E) {
  'use strict';
  const ok = (r) => (r && r.width > 0 && r.height > 0 ? r : null); // a hidden board measures 0 x 0

  UI.fxDetect(30, (prev, next, action, actor, cap) => {
    const hits = [];
    const newKo = {};
    next.players.forEach((pl, p) => pl.ko.slice(prev.players[p].ko.length).forEach((k) => { newKo[k.uid] = true; }));
    prev.players.forEach((pl) => E.mosjesOf(pl).forEach((m) => {
      const hp = E.maxHp(m);   // tools count too (Dumbbells)
      const f = E.findMos(next, m.uid);
      const nextDamage = f ? f.mos.damage : (newKo[m.uid] ? Math.max(hp, m.damage) : m.damage);
      if (nextDamage <= m.damage) return;
      hits.push({ uid: m.uid, dmg: nextDamage - m.damage, fromHp: Math.max(0, hp - m.damage), toHp: f ? Math.max(0, E.hpLeft(f.mos)) : Math.max(0, hp - nextDamage),
        fromPct: UI.hpPct(m), toPct: f ? UI.hpPct(f.mos) : Math.max(0, hp - nextDamage) / hp * 100 });
    }));
    if (!hits.length) return [];
    if (action.type === 'attack' || action.type === 'respond' || action.type === 'double') {
      const a = prev.players[prev.current].active;
      const from = a && a.uid;
      return [{ kind: 'attack', from, hits, fromRect: from ? ok(cap.tiles[from]) : null, rects: hits.map((h) => ok(cap.tiles[h.uid])) }];
    }
    return [{ kind: 'hit', hits, rects: hits.map((h) => ok(cap.tiles[h.uid])) }];
  });

  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  function countDown(el, from, to, delay, dur) {
    if (!el || UI.fxHolding || from === to) return;
    let t0 = null;
    const gen = UI.fxGen;
    const step = (t) => {
      if (!el.isConnected) return;
      if (UI.fxHolding || gen !== UI.fxGen) { el.textContent = String(to); return; }
      if (t0 === null) t0 = t + delay;
      const k = Math.min(1, Math.max(0, (t - t0) / dur));
      el.textContent = String(Math.round(from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = String(from);
    requestAnimationFrame(step);
  }

  function play(m, fx) {
    const dur = fx.ms('hit');
    const first = m.hits[0];
    const defTile = fx.tile(first.uid);
    const f = UI.st && UI.st.g ? E.findMos(UI.st.g, first.uid) : null;
    const target = ok(defTile && fx.rect(defTile)) || m.rects[0] || (f ? ok(fx.slot(f.p, 'active')) : null);
    const attacker = m.kind === 'attack' ? fx.tile(m.from) : null;
    if (attacker && target) {
      const a = centre(fx.rect(attacker)), b = centre(target);
      fx.vars(attacker, { '--lx': Math.round((b.x - a.x) * .55) + 'px', '--ly': Math.round((b.y - a.y) * .55) + 'px' });
      fx.cls(attacker, 'fx-lunge');
    }
    fx.vars(fx.app, { '--fx-delay': Math.round(dur * .5) + 'ms' });
    fx.cls(fx.app, 'fx-shake');
    m.hits.forEach((hit, i) => {
      const tile = fx.tile(hit.uid) || fx.standing(hit.uid);   // Knocked Out: the old tile, still standing (fx-stand.js)
      const r = ok(tile && fx.rect(tile)) || m.rects[i] || (i === 0 ? target : null);
      if (!r) return;
      const num = fx.text('fx-dmg', String(hit.dmg), r);
      const c = centre(r);
      const dmgc = tile && tile.querySelector('.dmgc');
      const to = dmgc ? centre(fx.rect(dmgc)) : { x: r.left + r.width, y: r.top };
      fx.vars(num, { '--tx': Math.round(to.x - c.x) + 'px', '--ty': Math.round(to.y - c.y) + 'px' });
      if (!tile) return;
      const bar = tile.querySelector('.hpbar > span');
      if (bar) {
        if (hit.toPct > 0) fx.vars(bar, { '--hp-from': (hit.fromPct / hit.toPct).toFixed(3), '--hp-to': 1 });
        else fx.vars(bar, { '--hp-from': 1, '--hp-to': 0 });   // the standing tile still has its old width
        fx.cls(bar, 'fx-drain');
      }
      if (dmgc) fx.cls(dmgc, 'fx-settle');
      countDown(tile.querySelector('.hpline > span'), hit.fromHp, hit.toHp, dur * .5, dur * .5);
    });
    fx.after(dur * .5, () => fx.buzz([45]));
    fx.after(dur, fx.done);
  }

  UI.fxPlayer('attack', play);
  UI.fxPlayer('hit', play);
})(window.UI, window.MosjesEngine);
