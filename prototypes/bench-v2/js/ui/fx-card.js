/* Bench v2 (Phase 75, plan 75-04): card played / Energy attached: fly + slam + burst (D-06).
   A Mosje on de Bank or a Place (a card first placed) also raises a little dust: fx-gust.js (24 Dec).
   Detector (order 20) diffs prev/next before the render; the player builds on the new DOM after it, so the moment survives
   the innerHTML re-render. Timing lives in css/fx-card.css (delays as fractions of --dur-card); JS only ends the moment.
   T-75-09: --ring is only ever one of the fixed var(--t-*) strings below, built from the static card data. */
(function (UI, E) {
  'use strict';
  const TYPES = ['physical', 'digital', 'creative'];

  function colorOf(def) {
    if (!def) return 'var(--t-special)';
    if (def.kind === 'mosje' || (def.kind === 'energy' && def.energy === 'basic')) {
      const t = String(def.type || '').toLowerCase();
      return TYPES.indexOf(t) >= 0 ? 'var(--t-' + t + ')' : 'var(--t-special)';
    }
    if (def.kind === 'energy') return 'var(--t-special)';
    if (def.kind === 'piecie' || def.kind === 'snelle' || def.kind === 'place') return 'var(--t-' + def.kind + ')';
    return 'var(--t-special)';
  }

  const eCount = (s, uid) => { const f = uid ? E.findMos(s, uid) : null; return f ? f.mos.energy.length : 0; };

  UI.fxDetect(20, (prev, next, action, actor, cap) => {
    const t = action.type;
    const respond = t === 'respond' && action.use === true;
    /* A Place from the deck (Gandoe, The Cloude Wizard): it flies out of the deck onto the Place slot. */
    const put = E.placeOf(next, actor), was = E.placeOf(prev, actor);
    if (t === 'choose' && put && (!was || was.uid !== put.uid)) {
      return [{ kind: 'card', cardId: E.faceId(put), from: cap.piles.deck[actor] || null, target: { place: true, owner: actor }, pills: 0, gust: true, color: colorOf(E.def(put.id)) }];
    }
    if (t !== 'bench' && t !== 'place' && t !== 'attach' && t !== 'play' && !respond) return [];
    let cardId = null;
    if (respond) { const r = E.reactInfo(prev); cardId = r && r.card ? E.faceId(r.card) : null; } else {
      const c = E.handCard(prev.players[actor], action.uid);
      cardId = c ? E.faceId(c) : null;
    }
    if (!cardId) return [];
    let target = null;
    if (t === 'bench') target = { uid: action.uid };
    else if (t === 'attach') target = { uid: action.target };
    else if (t === 'place') target = { place: true, owner: actor };   // it lands on the side of the player who played it
    else if (t === 'play' && action.target) target = { uid: action.target };
    else { const a = next.players[actor] && next.players[actor].active; target = a ? { uid: a.uid } : null; }
    if (!target) return [];
    const from = cap.hand[action.uid] || (actor !== cap.viewer ? cap.avatarThem : null) || null;
    const pills = target.uid ? Math.max(0, eCount(next, target.uid) - eCount(prev, target.uid)) : 0;
    return [{ kind: 'card', cardId, from, target, pills, gust: t === 'bench' || t === 'place', color: colorOf(E.def(cardId)) }];
  });

  UI.fxPlayer('card', (m, fx) => {
    const el = m.target.place ? (fx.app && fx.app.querySelector('[data-place="' + m.target.owner + '"] .dplacecard')) : fx.tile(m.target.uid);
    if (!el) { fx.done(); return; }
    const tr = UI.flatRect(el);   // the slot without the card's tilt; the flying card turns into that tilt as it lands
    const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    if (m.from) {
      const w = m.from.width >= 40 ? m.from.width : tr.width;
      const h = w * 7 / 5;
      const fxc = m.from.left + m.from.width / 2, fyc = m.from.top + m.from.height / 2;
      const r = { left: fxc - w / 2, top: fyc - h / 2, width: w, height: h };
      const fly = fx.add('fx-flycard', UI.card(m.cardId, Math.round(w) + 'px'), r);
      fx.vars(fly, { '--dx': Math.round(tx - fxc) + 'px', '--dy': Math.round(ty - fyc) + 'px', '--s': (tr.width / w).toFixed(3), '--rz': el.style.rotate || '0deg' });
    }
    const d = Math.max(tr.width, tr.height);
    fx.cls(el, 'fx-slam');
    if (m.gust) UI.fxGust(fx, tr);   // a card first placed: dust and no colour ring (fx-gust.js; Gandalf, 24 Dec)
    else fx.vars(fx.add('fx-ring', '', { left: tx - d / 2, top: ty - d / 2, width: d, height: d }), { '--ring': m.color });
    if (m.pills > 0) {
      const segs = Array.prototype.slice.call(el.querySelectorAll('.ebar .seg i'));
      segs.slice(-m.pills).forEach((i) => fx.cls(i, 'fx-pill'));
    }
    fx.after(fx.ms('card'), fx.done);
  });
})(window.UI, window.MosjesEngine);
