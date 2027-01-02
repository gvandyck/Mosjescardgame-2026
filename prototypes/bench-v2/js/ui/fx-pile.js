/* Bench v2 battle: cards fly to their owner's Welloe pile and out of the deck (Gandalf, 24 Dec 2026).
   A card that is played, discarded, paid with or destroyed flies to its owner's Welloe pile, and the pile's number
   changes when it lands (js/ui/pile-hold.js). A drawn card comes out of the deck. Several at once leave about 60 ms
   apart, about 0.6 s in total at most.
   The detectors diff where every card was and is. The flights never hold the game up: the moment starts them and ends
   at once, so the bot and the next moment go on while they fly (one pace at every battle Speed). Three times to start:
   'pre' (a Place that leaves, before the new one lands), 'mid' (after a played card landed), 'ko' (after the Knock Out
   moment: the cards that were on that Mosje). Animations off or reduced motion: nothing flies, the numbers just change.
   Look and timing: css/fx-pile.css (transform and opacity only). */
(function (UI, E) {
  'use strict';

  /* Where every card is: uid -> { zone, p, mos }. zone: hand | deck | wel | on (attached to a Mosje) | mos | place | flow */
  function where(s) {
    const at = {};
    s.players.forEach((pl, p) => {
      pl.hand.forEach((c) => { at[c.uid] = { zone: 'hand', p }; });
      pl.deck.forEach((c) => { at[c.uid] = { zone: 'deck', p }; });
      pl.discard.forEach((c) => { at[c.uid] = { zone: 'wel', p }; });
      E.mosjesOf(pl).forEach((m) => {
        at[m.uid] = { zone: 'mos', p, mos: m.uid };
        m.energy.concat(m.tools, m.subs || []).forEach((c) => { at[c.uid] = { zone: 'on', p, mos: m.uid }; });
      });
    });
    [0, 1].forEach((p) => { const c = E.placeOf(s, p); if (c) at[c.uid] = { zone: 'place', p }; });
    if (s.flow && s.flow.card) at[s.flow.card.uid] = { zone: 'flow', p: s.flow.p };
    return at;
  }

  /* Where a card that goes to a Welloe pile leaves from. */
  function leaves(c, a, ctx) {
    const { next, action, actor, cap, ko } = ctx, active = (p) => next.players[p].active && next.players[p].active.uid;
    if (a.zone === 'place') return { phase: 'pre', from: cap.places[a.p] };
    if (a.zone === 'on' || a.zone === 'mos') return { phase: ko[a.mos] ? 'ko' : 'mid', from: cap.tiles[a.mos], small: true };
    if (a.zone === 'flow') return { phase: 'mid', tile: active(a.p), small: true };
    if (a.zone === 'deck' || a.zone === 'wel') return { phase: 'mid', from: cap.piles[a.zone][a.p] };
    if (a.zone !== 'hand') return null;
    /* A card played from the hand first flew to a Mosje (fx-card.js): it goes on from there. */
    if (action.type === 'play' && action.uid === c.uid) return { phase: 'mid', tile: action.target || active(actor), small: true };
    return cap.hand[c.uid] ? { phase: 'mid', from: cap.hand[c.uid] } : { phase: 'mid', from: a.p !== cap.viewer ? cap.avatarThem : null, small: true };
  }

  function flightsOf(prev, next, action, actor, cap) {
    const was = where(prev), now = where(next), ko = {}, out = [];
    next.players.forEach((pl, p) => pl.ko.slice(prev.players[p].ko.length).forEach((k) => { ko[k.uid] = true; }));
    const ctx = { next, action, actor, cap, ko };
    next.players.forEach((pl, p) => {
      /* into this player's Welloe pile */
      pl.discard.forEach((c) => {
        const a = was[c.uid];
        if (!a || (a.zone === 'wel' && a.p === p)) return;
        const l = leaves(c, a, ctx);
        if (l && (l.from || l.tile)) out.push(Object.assign({ card: c, to: 'wel', p, face: true }, l));
      });
      /* into this player's hand: drawn from a deck, or taken back from a Welloe pile */
      pl.hand.forEach((c) => {
        const a = was[c.uid];
        if (!a || (a.zone !== 'deck' && a.zone !== 'wel')) return;
        const from = cap.piles[a.zone][a.p], mine = p === cap.viewer;
        /* the draw that starts your turn is its own moment, after YOUR TURN (js/ui/fx-draw.js) */
        if (from && a.zone === 'deck' && UI.startsTurn(prev, next, p)) out.push({ card: c, to: 'hand', p, phase: 'start' });
        else if (from) out.push({ card: c, to: mine ? 'hand' : 'them', p, face: mine || a.zone === 'wel', phase: 'mid', from });
      });
    });
    /* out of a Welloe pile onto a Mosje (Basic Energy from the pile) */
    Object.keys(now).forEach((uid) => {
      const a = was[uid], b = now[uid];
      if (a && a.zone === 'wel' && b.zone === 'on' && cap.piles.wel[a.p]) out.push({ card: { uid, id: findId(next, b.mos, uid) }, to: 'tile', tile2: b.mos, p: b.p, face: true, phase: 'mid', from: cap.piles.wel[a.p] });
    });
    return out;
  }
  function findId(s, mosUid, uid) {
    const f = E.findMos(s, mosUid), c = f && f.mos.energy.concat(f.mos.tools, f.mos.subs || []).find((x) => x.uid === uid);
    return c ? c.id : null;
  }

  /* One plan per action, shared by the three detectors. A card that will land on a pile or in your hand is held back
     until it lands (the detectors run before the board is drawn). */
  let last = null;
  function plan(prev, next, action, actor, cap) {
    if (last && last.prev === prev && last.next === next) return last.flights;
    let flights = [];
    try { flights = flightsOf(prev, next, action, actor, cap).filter((f) => f.card.id); } catch (e) { console.warn('fx: the pile flights failed: ' + (e && e.message)); flights = []; }
    flights.forEach((f) => { if (f.to === 'wel' || f.to === 'hand') UI.pileHold(f.card.uid); });
    last = { prev, next, flights };
    return flights;
  }
  const part = (phase, kind = 'pile') => (prev, next, action, actor, cap) => {
    const flights = plan(prev, next, action, actor, cap).filter((f) => f.phase === phase);
    return flights.length ? [{ kind, flights }] : [];
  };
  UI.fxDetect(15, part('pre'));
  UI.fxDetect(25, part('mid'));
  UI.fxDetect(45, part('ko'));
  UI.fxDetect(55, part('start', 'draw'));

  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const back = (p) => { const sl = UI.sleeveBack(p); return '<i class="bk' + (sl ? ' ' + sl.cls + '" style="' + sl.style : '') + '"></i>'; };

  /* Start one flight on the new board. Returns false when it has nowhere to start or to land. */
  function launch(f, i, fx, dur, gap) {
    const q = (sel) => (fx.app ? fx.app.querySelector(sel) : null);
    const src = f.from || (f.tile ? UI.flatRect(fx.tile(f.tile)) || fx.rect(fx.standing && fx.standing(f.tile)) : null);
    let dest = null, rz = '0deg', fade = f.to === 'them' || f.to === 'tile';
    if (f.to === 'wel') { dest = fx.rect(q('[data-pile="wel"][data-p="' + f.p + '"]')); rz = '1.5deg'; }
    else if (f.to === 'tile') dest = UI.flatRect(fx.tile(f.tile2));
    else if (f.to === 'them') dest = fx.rect(q('.bar.top .foefan i:last-child') || q('.bar.top .av'));
    else {
      const el = q('.hand [data-uid="' + CSS.escape(f.card.uid) + '"]');
      if (el) {
        const c = centre(el.getBoundingClientRect()), w = el.offsetWidth * (UI.isDesk() ? UI.deskScale(window.innerWidth, window.innerHeight) : 1);
        dest = { left: c.x - w / 2, top: c.y - w * .7, width: w, height: w * 1.4 };
        rz = el.style.getPropertyValue('--r') || '0deg';
      }
    }
    if (!src || !dest || !src.width || !dest.width) return false;
    /* The card is drawn once at its biggest size and scaled down, so it stays sharp. */
    let w, s0, s1;
    if (f.to === 'hand') { w = dest.width; s0 = Math.min(1, src.width / w); s1 = 1; }
    else if (f.to === 'wel' && !f.small) { w = src.width; s0 = 1; s1 = dest.width / w; }
    else if (f.to === 'wel') { w = dest.width * 1.25; s0 = .6; s1 = .8; }
    else { w = src.width; s0 = 1; s1 = f.to === 'them' ? .6 : 1.2; }
    const a = centre(src), b = centre(dest);
    const el = fx.add('fx-pilefly' + (f.to === 'wel' ? ' to-wel' : '') + (fade ? ' fade' : ''), f.face ? UI.card(f.card, Math.round(w) + 'px') : back(f.p),
      { left: a.x - w / 2, top: a.y - w * .7, width: w, height: w * 1.4 });
    fx.vars(el, { '--dx': Math.round(b.x - a.x) + 'px', '--dy': Math.round(b.y - a.y) + 'px', '--s0': s0.toFixed(3), '--s1': s1.toFixed(3), '--rz': rz, '--wait': Math.round(i * gap) + 'ms' });
    const lands = i * gap + dur;
    fx.linger(el, lands + 40);
    UI.pileLater(lands, () => UI.pileLand(f.card.uid, f.to === 'wel' ? f.p : null));
    return true;
  }

  UI.fxPlayer('pile', (m, fx) => {
    const dur = fx.ms('move'), n = m.flights.length;
    const gap = n > 1 ? Math.max(0, Math.min(60 * fx.k, (600 * fx.k - dur) / (n - 1))) : 0;
    m.flights.forEach((f, i) => {
      let ok = false;
      try { ok = launch(f, i, fx, dur, gap); } catch (e) { ok = false; console.warn('fx: a pile flight failed: ' + (e && e.message)); }
      if (!ok) UI.pileLand(f.card.uid, f.to === 'wel' ? f.p : null);
    });
    fx.done();   // the cards fly on by themselves
  });
})(window.UI, window.MosjesEngine);
