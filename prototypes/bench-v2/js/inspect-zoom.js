/* Bench v2: the ONE inspect zoom, Collection and battle (Coert's playtest, 7 Dec 2026: "too slow, and it spins").
   The card grows from the spot you tapped to its inspect size and shrinks back there when you close it. A copy of the card
   flies on top of the page (so a sheet never clips it); the real one shows when it lands. Move and size only, no rotation.
   Closing never waits: the screen goes at once, only the copy and the dark fade keep playing. Timing: css/inspect-zoom.css.
   MosjesInspect.open({ card, from, backdrop }), close({ card, from, remove, shade }), rectOf(element). */
(function (global) {
  'use strict';
  const still = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Menu → Animations → Off: instant. The system's reduced motion also reads as "off" there, but gets the crossfade.
  const off = () => !still() && document.documentElement.dataset.anim === 'off';
  const face = (el) => (el && el.querySelector && el.querySelector('.mc')) || el;   // a grid or hand button: its card
  /* Where something is: an element (or a rect taken earlier). null when it has no size. */
  function rectOf(x) {
    const r = x && x.getBoundingClientRect ? (x.isConnected ? face(x).getBoundingClientRect() : null) : x;
    return r && r.width && r.height ? r : null;
  }
  const onScreen = (r) => !!r && r.bottom > 0 && r.right > 0 && r.top < global.innerHeight && r.left < global.innerWidth;

  let landing = null;   // ends the flight that is in the air
  const land = () => { if (landing) landing(); };

  /* A copy of the card, exactly where `r` is, on top of everything. */
  function copyOf(card, r) {
    const fly = document.createElement('div');
    fly.className = 'zfly';
    fly.setAttribute('aria-hidden', 'true');
    fly.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px';
    const mc = face(card).cloneNode(true);
    mc.style.setProperty('--cw', r.width + 'px');
    fly.appendChild(mc);
    return fly;
  }
  /* Where the other end is, seen from `at`. */
  function aim(fly, at, other) {
    fly.style.setProperty('--zx', (other.left + other.width / 2 - at.left - at.width / 2) + 'px');
    fly.style.setProperty('--zy', (other.top + other.height / 2 - at.top - at.height / 2) + 'px');
    fly.style.setProperty('--zs', other.width / at.width);
  }
  /* Put it in the air; `done` when it lands (or when another flight starts). */
  function go(fly, kind, done) {
    fly.classList.add(kind);
    document.body.appendChild(fly);
    let timer = 0;
    const end = () => {
      if (landing !== end) return;
      landing = null;
      global.clearTimeout(timer);
      fly.remove();
      if (done) done();
    };
    landing = end;
    fly.addEventListener('animationend', (ev) => { if (ev.target === fly) end(); });
    timer = global.setTimeout(end, 400);
  }

  /* card: the big card, already on screen; from: what was tapped; backdrop: what fades in behind it. */
  function open(o) {
    land();
    if (off()) return;
    if (o.backdrop) o.backdrop.classList.add('zfade-in');
    const at = rectOf(o.card), from = rectOf(o.from);
    if (still() || !at || !onScreen(from)) return;
    const fly = copyOf(o.card, at);
    aim(fly, at, from);
    o.card.classList.add('zfly-hidden');
    go(fly, 'in', () => o.card.classList.remove('zfly-hidden'));
  }
  /* remove(): takes the screen with the card away (at once). from: where it goes back to (element or a function that finds it). */
  function close(o) {
    land();
    const at = !off() && rectOf(o.card), fly = at ? copyOf(o.card, at) : null;
    if (o.remove) o.remove();
    if (!fly) return;
    if (o.shade) {
      const shade = document.createElement('div');
      shade.className = 'zshade';
      document.body.appendChild(shade);
      global.setTimeout(() => shade.remove(), 160);
    }
    const target = typeof o.from === 'function' ? o.from() : o.from, from = rectOf(target);
    if (still()) return go(fly, 'fade');
    if (!onScreen(from)) return go(fly, 'gone');
    aim(fly, at, from);
    const hide = target && target.classList ? target : null;
    if (hide) hide.classList.add('zfly-hidden');
    go(fly, 'out', () => { if (hide) hide.classList.remove('zfly-hidden'); });
  }

  global.MosjesInspect = { open, close, rectOf };
})(window);
