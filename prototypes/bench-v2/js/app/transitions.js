/* Bench v2 (Phase 75, D-12): screen transitions. js/app/router.js hands every route change to ShellFx.run as a swap().
   slide: shell → shell, the old screen sinks back (a fixed ghost of its nodes) and the new one rises forward.
   wipe:  shell → battle, an Obby-red diagonal covers the screen, a dark layer covers the red, the red is removed,
          only then the battle is swapped in and the dark layer fades away (brand red is never seen with battle UI).
   enter: battle → shell, the new screen rises (no ghost). none: Animations Off / reduced motion / first boot → swap() at once.
   Shell transitions never use the Bot vs Bot pace and follow the player's own Animations pick, also to and from the Shop (UI.fxBaseK(true), UI.fxMs(name, true, true)).
   ShellFx.once(kind) (Phase 76): the next run() uses this kind instead of kindOf, once ('none' = swap at once, no slide;
   used by the buy and fly-to-vault moments, D-11/D-12).
   Test hook: ShellFx.hold(true) schedules no timers; ShellFx.step() advances one stage; ShellFx.stage names it. */
(function (global) {
  'use strict';
  let gen = 0, held = false, cur = null, timer = null, onceKind = null;
  const ShellFx = global.ShellFx = { stage: 'idle', run, hold, step, once };

  function kindOf(from, to, routes) {
    const UI = global.UI;
    if (!UI || UI.animMode(true) === 'off' || from == null || from === to) return 'none';
    const a = routes[from], b = routes[to];
    if (!a || !b || (a.game && b.game)) return 'none';
    return b.game ? 'wipe' : a.game ? 'enter' : 'slide';
  }

  /* The next stage of the current transition: on a generation-guarded timer, or waiting for step() when held. */
  function later(fn, ms) {
    clearTimeout(timer); timer = null;
    if (!cur) return;
    cur.next = fn;
    if (held) return;
    const g = gen;
    timer = setTimeout(() => { if (g === gen && cur && cur.next === fn) { cur.next = null; fn(); } }, Math.max(0, ms));
  }

  /* End the current transition at once (a pending wipe still runs its swap). */
  function finish() {
    clearTimeout(timer); timer = null; gen++;
    const c = cur; cur = null; ShellFx.stage = 'idle';
    if (!c) return;
    if (c.ghost) c.ghost.remove();
    (c.els || []).forEach((el) => { el.classList.remove('fx-enter'); el.style.removeProperty('--delay'); el.style.removeProperty('--fx-k'); });
    if (c.wipe) { c.wipe.remove(); if (!c.swapped) { c.swapped = true; c.swap(); } }
  }

  function run(fromName, toName, routes, swap) {
    if (cur && cur.kind === 'wipe') { // last route wins; a showNow from inside a game route's enter() runs at once
      if (cur.swapped) swap(); else cur.swap = swap;
      return;
    }
    const kind = onceKind || kindOf(fromName, toName, routes);
    onceKind = null;
    if (cur) finish();
    if (kind === 'none') { swap(); return; }
    if (kind === 'wipe') wipe(swap);
    else slide(swap, kind === 'slide');
  }

  function slide(swap, withGhost) {
    const UI = global.UI, k = UI.fxBaseK(true), screen = document.getElementById('screen');
    let ghost = null;
    if (withGhost && screen.firstChild) {
      ghost = document.createElement('div');
      ghost.className = 'fx-leave shell';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.top = screen.getBoundingClientRect().top + 'px';
      ghost.style.setProperty('--fx-k', String(k));
      while (screen.firstChild) ghost.appendChild(screen.firstChild); // moved nodes, never re-parsed HTML
      document.body.appendChild(ghost);
    }
    cur = { kind: 'slide', ghost, els: [] };
    ShellFx.stage = 'slide';
    swap();
    let last = 0;
    document.querySelectorAll('#screen .shell-page > *').forEach((el) => {
      if (el.classList.contains('dnav')) return;
      if (el.classList.contains('dash-top') && global.matchMedia('(min-width: 1100px)').matches) return;   // the menu stays put
      const pos = getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') return;
      last = Math.min(cur.els.length, 8) * 40 * k;
      el.style.setProperty('--delay', last + 'ms');
      el.style.setProperty('--fx-k', String(k));
      el.classList.add('fx-enter');
      cur.els.push(el);
    });
    later(finish, UI.fxMs('screen', true, true) + last);
  }

  function wipe(swap) {
    const UI = global.UI, total = UI.fxMs('wipe', true, true);
    const el = document.createElement('div');
    el.className = 'fx-wipe';
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--fx-k', String(UI.fxBaseK(true)));
    el.innerHTML = '<span class="fx-wipe-red"></span><span class="fx-wipe-dark"></span>';
    document.body.appendChild(el);
    const c = cur = { kind: 'wipe', wipe: el, swap, swapped: false };
    ShellFx.stage = 'cover';
    const done = () => { el.remove(); cur = null; ShellFx.stage = 'idle'; };
    const reveal = () => { el.classList.add('reveal'); ShellFx.stage = 'reveal'; later(done, total * 0.35); };
    const doSwap = () => {
      const red = el.querySelector('.fx-wipe-red');
      if (red) red.remove();
      ShellFx.stage = 'swap';
      later(reveal, 30);
      c.swapped = true; // before swap(): a game route's enter() calls Shell.showNow('game') → run() re-entrantly
      c.swap();
    };
    const toDark = () => {
      el.classList.add('dark'); ShellFx.stage = 'dark';
      if (held) doSwap(); else later(doSwap, total * 0.2);
    };
    later(toDark, total * 0.45);
  }

  /* One-shot kind for the next run() only. */
  function once(kind) { onceKind = kind || null; }

  function hold(on) {
    held = !!on;
    if (!held && cur) finish();
  }

  function step() {
    if (!cur || !cur.next) return;
    clearTimeout(timer); timer = null;
    const fn = cur.next; cur.next = null; fn();
  }
})(window);
