/* Bench v2 (Phase 76): MomentFx, the shell-side runner for the moments outside battle
   (pack build-up, sealing, grading, buying, fly to the vault). Same style as ShellFx (js/app/transitions.js).
   A moment is a list of timed stages { stage, ms, go }: go() adds classes / elements, then the runner waits ms on a
   generation-guarded setTimeout (never animationend) and moves on. Durations come from UI.fxMs(name, true) (no Bot vs Bot pace).
   D-13: with Animations Off or reduced motion, run() calls done() at once and plays no stage; the caller renders the end state.
   Tap to skip (default on): a tap anywhere ends the moment and runs done(); taps on opts.passThrough are not swallowed.
   D-14 test hooks: MomentFx.hold(true) schedules no timers; MomentFx.step() advances one stage; skip() ends with done();
   cancel() ends without done(). MomentFx.stage / kind name the running moment. Callers only cancel their own kind. */
(function (global) {
  'use strict';
  let gen = 0, held = false, cur = null, timer = null;
  const MomentFx = global.MomentFx = { stage: 'idle', kind: null, on, run, skip, cancel, hold, step, busy, layer, ms };

  function on() { return !!global.UI && global.UI.animMode() !== 'off'; }

  function ms(name, frac) { return global.UI.fxMs(name, true) * (frac == null ? 1 : frac); }

  function busy() { return !!cur; }

  /* The fixed overlay all moments draw their flashes, slams and rings in. */
  function layer() {
    let el = document.getElementById('mfx');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mfx';
      el.className = 'mfx-layer';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function clearLayer() {
    const el = document.getElementById('mfx');
    if (el) el.innerHTML = '';
  }

  /* The next stage: on a generation-guarded timer, or waiting for step() when held. */
  function later(fn, wait) {
    clearTimeout(timer); timer = null;
    if (!cur) return;
    cur.next = fn;
    if (held) return;
    const g = gen;
    timer = setTimeout(() => { if (g === gen && cur && cur.next === fn) { cur.next = null; fn(); } }, Math.max(0, wait || 0));
  }

  function play(i) {
    const c = cur;
    if (!c) return;
    if (i >= c.steps.length) { finish(); return; }
    const s = c.steps[i];
    MomentFx.stage = s.stage;
    if (typeof s.go === 'function') s.go();
    if (cur !== c) return; // the stage itself ended or replaced the moment
    later(() => play(i + 1), s.ms);
  }

  /* Tear down the running moment; returns it (or null). */
  function stop() {
    clearTimeout(timer); timer = null; gen++;
    const c = cur; cur = null;
    if (!c) return null;
    if (c.onTap) document.removeEventListener('click', c.onTap, true);
    clearLayer();
    if (typeof c.opts.cleanup === 'function') c.opts.cleanup();
    MomentFx.stage = 'idle'; MomentFx.kind = null;
    return c;
  }

  function finish() {
    const c = stop();
    if (c && typeof c.done === 'function') c.done();
  }

  function run(kind, steps, done, opts) {
    if (cur) skip();
    opts = opts || {};
    if (!on()) { if (typeof done === 'function') done(); return; }
    const c = cur = { kind, steps: steps || [], done, opts, next: null, onTap: null };
    MomentFx.kind = kind;
    if (opts.tapSkip !== false) {
      c.onTap = (ev) => {
        if (opts.passThrough && ev.target && ev.target.closest && ev.target.closest(opts.passThrough)) return;
        ev.stopPropagation(); ev.preventDefault();
        if (cur === c) skip();
      };
      document.addEventListener('click', c.onTap, true);
    }
    play(0);
  }

  function skip() { if (cur) finish(); }

  function cancel() { stop(); }

  /* Releasing the hold does not finish (unlike ShellFx): a waiting stage resumes on a timer. */
  function hold(v) {
    held = !!v;
    if (!held && cur && cur.next) later(cur.next, 0);
  }

  function step() {
    if (!cur || !cur.next) return;
    clearTimeout(timer); timer = null;
    const fn = cur.next; cur.next = null; fn();
  }
})(window);
