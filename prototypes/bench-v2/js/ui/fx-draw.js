/* Bench v2 battle: the card you draw at the start of your turn (Gandalf, 26 Dec 2026: "add a pull from deck to hand at
   start of turn effect so its more obvious your turn started"). It leaves your deck as YOUR TURN goes, flies in an arc, flips on the way and lands with
   a small bounce, and the other cards in your hand hop in a wave. He picked this from four versions on video. Only for your own turn; every other draw is the small flight (fx-pile.js).
   It never holds the game up: you can play while it flies (a move lands it at once).
   Its speed is a setting in your menu, Settings, Battle (Gandalf: "not too fast, but not too slow"). It has nothing to do
   with the Bot vs Bot speed. Look: css/fx-draw.css; time: --dur-draw. */
(function (UI) {
  'use strict';
  const KEY = 'mosjes.bench.drawSpeed', K = { slow: 1.5, normal: 1, fast: .6 };
  const BIG = 1.45;      // the card is drawn this many times its size in the hand, so it stays sharp in the air
  const AFTER = 260;     // ms: YOUR TURN is leaving the screen
  const LANDS = .5;      // part of the flight after which the wave starts, just before it touches the hand
  const NEXT = 55;       // ms: each card further away hops this much later
  UI.DRAW_SPEEDS = [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']];

  /* Saved on this device. With a speed: saves it. Always returns the speed now. */
  let speed = 'normal';
  try { const v = localStorage.getItem(KEY); if (K[v]) speed = v; } catch (e) { /* private mode */ }
  UI.drawSpeed = function (v) {
    if (K[v]) { speed = v; try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }
    return speed;
  };

  /* Is this card the draw that starts your turn? */
  UI.startsTurn = (prev, next, p) => p === UI.st.viewer && p === next.current && !UI.watching() && next.phase === 'main' &&
    (prev.phase !== 'main' || prev.turn !== next.turn);

  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  /* The wave: the cards next to the new one hop first, then the ones further away. */
  function hop(slot, wait, dur, gap) {
    const all = Array.from(slot.parentNode.querySelectorAll('.handbtn')), at = all.indexOf(slot), rest = all.filter((c) => c !== slot);
    rest.forEach((c) => {
      c.style.setProperty('--hop', Math.round(-.3 * slot.offsetWidth) + 'px');
      c.style.setProperty('--speed', K[speed]);
      c.style.setProperty('--hop-wait', Math.round(wait + Math.abs(all.indexOf(c) - at) * gap) + 'ms');
      c.classList.add('fx-hop');
    });
    UI.pileLater(wait + dur + all.length * gap + 40, () => rest.forEach((c) => c.classList.remove('fx-hop')));
  }

  function launch(f, i, fx) {
    const desk = UI.isDesk(), pile = fx.app.querySelector('[data-pile="deck"][data-p="' + f.p + '"]');
    const slot = fx.app.querySelector('.hand [data-uid="' + CSS.escape(f.card.uid) + '"]');
    if (!pile || !slot) return false;
    if (!desk) slot.parentNode.scrollLeft = slot.parentNode.scrollWidth;   // a long hand on the phone: show the new card, never move the page itself
    const from = (pile.querySelector('.pstk, .tile') || pile).getBoundingClientRect(), a = centre(from), b = centre(slot.getBoundingClientRect());
    const small = slot.offsetWidth * (desk ? UI.deskScale(window.innerWidth, window.innerHeight) : 1);
    if (!from.width || !small) return false;
    const w = Math.round(small * BIG), h = w * 1.4, k = fx.k * K[speed], dur = UI.fxMs('draw') * K[speed], wait = (AFTER + i * 150) * k;
    const sl = UI.sleeveBack(f.p);
    const el = fx.add('fx-draw', '<span class="turn"><i class="bk' + (sl ? ' ' + sl.cls + '" style="' + sl.style : '') + '"></i><span class="fc">' + UI.card(f.card, w + 'px') + '</span></span>',
      { left: a.x - w / 2, top: a.y - h / 2, width: w, height: h });
    fx.vars(el, {
      '--dx': b.x - a.x + 'px', '--dy': b.y - a.y + 'px',
      '--s0': (from.width / w).toFixed(3), '--s1': (small / w).toFixed(3), '--rz': slot.style.getPropertyValue('--r') || '0deg',
      '--speed': K[speed], '--wait': Math.round(wait) + 'ms'
    });
    fx.linger(el, wait + dur + 40);
    if (!i) hop(slot, wait + dur * LANDS, dur * .5, NEXT * k);
    UI.pileLater(wait + dur, () => UI.pileLand(f.card.uid, null));
    return true;
  }

  UI.fxPlayer('draw', (m, fx) => {
    m.flights.forEach((f, i) => {
      let ok = false;
      try { ok = launch(f, i, fx); } catch (e) { console.warn('fx: the draw failed: ' + (e && e.message)); }
      if (!ok) UI.pileLand(f.card.uid, null);
    });
    fx.done();   // the card flies on by itself
  });
})(window.UI);
