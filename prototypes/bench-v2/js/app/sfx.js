/* Bench v2: sound effects (Gandalf, 8 Dec 2026). Flute on a top pull's reveal (rare, holo, confetti), whooshes when cards
   leave the pack and land on the table (one of two, picked at random), cash register on a sale to the shop.
   One Volume slider for every sound (30 Dec, Gandalf: "let users have an audio slider for volume instead"): your menu,
   Settings, Game (js/app/me-settings.js), saved per device. 0 = off. The rip, the Daily spin and the casino follow level().
   Played with Web Audio, not <audio>: iPhones ignore the volume of an <audio>. Files: audio/.
   window.MosjesSfx: volume(0-100), level() → 0-1, setting('on' | 'off'), on(), sample(), flute(), whoosh(), turn(), cash(), debug(). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.sound', VKEY = 'mosjes.bench.volume';   // off is kept apart, so on again brings your own volume back
  const SRC = { flute: 'audio/flute-reveal.mp3', cash: 'audio/cash-register.mp3', whoosh: 'audio/send.mp3', turn: 'audio/turn.mp3' };
  const VOL = { flute: 0.35, whoosh: 0.07, turn: 0.16, cash: 0.28 };   // whoosh/turn 25% below the old whoosh level (8 Dec)   // 0–1; the reveal sounds sit quieter (8 Dec, Gandalf: too loud)
  const LATE = 400;   // ms: a sound the browser holds back longer than this is dropped, never played as a surprise later
  const memory = {};
  let lastFlute = 0;

  function load(k) {
    try { const s = global.localStorage.getItem(k); if (s !== null) return s; } catch (e) { /* private mode */ }
    return memory[k];
  }
  function save(k, v) {
    memory[k] = v;
    try { global.localStorage.setItem(k, v); } catch (e) { /* private mode */ }
  }
  /* Your volume, also while sound is off. Never moved = 100, as loud as it always was. */
  function own() {
    const s = load(VKEY), v = Number(s);
    return s && v >= 1 && v <= 100 ? Math.round(v) : 100;
  }
  const read = () => (load(KEY) === 'off' ? 'off' : 'on');
  const on = () => read() === 'on';
  /* What a sound is multiplied by. Squared: that is how an even slider sounds even. */
  const level = () => (on() ? Math.pow(own() / 100, 2) : 0);
  function setting(v) {
    if (v === 'on' || v === 'off') { save(KEY, v); apply(); }
    return read();
  }
  function volume(v) {
    if (v !== undefined) {
      const n = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      if (n) save(VKEY, String(n));
      setting(n ? 'on' : 'off');
    }
    return on() ? own() : 0;
  }

  let ctx = null, out = null, meter = null, played = 0, sampling = null;
  const files = {};
  const apply = () => { if (out) out.gain.value = level(); };   // also what is playing right now
  /* Browsers only start audio from a tap: every tap and key makes sure it is awake. */
  function unlock() {
    if (!on()) return;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 2048;
      out.connect(meter); meter.connect(ctx.destination);
      apply();
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  ['click', 'touchend', 'keydown'].forEach((t) => global.addEventListener(t, unlock, { capture: true, passive: true }));

  function file(name) {
    if (!files[name]) {
      files[name] = global.fetch(SRC[name]).then((r) => { if (!r.ok) throw new Error('no ' + name); return r.arrayBuffer(); })
        .then((b) => new Promise((yes, no) => { ctx.decodeAudioData(b, yes, no); }));   // older Safari has no promise here
      files[name].catch(() => { delete files[name]; });   // offline: the next time tries again
    }
    return files[name];
  }
  /* → the playing sound, or null. Two sounds can overlap. */
  async function play(name) {
    if (!on() || !ctx) return null;
    try {
      const buffer = await file(name);
      if (ctx.state !== 'running') {
        const asked = Date.now();
        await ctx.resume();
        if (Date.now() - asked > LATE) return null;
      }
      if (!on()) return null;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buffer; g.gain.value = VOL[name];
      s.connect(g); g.connect(out);
      s.onended = () => g.disconnect();
      s.start(); played++;
      return s;
    } catch (e) { return null; }
  }
  const flute = () => {
    const now = Date.now();
    if (now - lastFlute < 900) return;   // "Reveal all" flips several at once: one fanfare
    lastFlute = now;
    play('flute');
  };
  /* 8 Dec, Gandalf: send (card flies) and turn are switched off for now; only the holo reveal plays. */
  const QUIET = { whoosh: false, turn: false };
  const whoosh = () => { if (!QUIET.whoosh) play('whoosh'); };   // always the same swoosh (8 Dec)
  const turn = () => { if (!QUIET.turn) play('turn'); };   // each card turned (8 Dec)
  const cash = () => { play('cash'); };
  /* You let go of the slider: the top-pull flute at that volume. A new one cuts the one before it. */
  function sample() {
    unlock();
    const before = sampling;
    sampling = play('flute');
    if (before) before.then((s) => { if (s) s.stop(); });
  }

  /* For tests: how loud it is right now. */
  function debug() {
    let loud = 0;
    if (meter) {
      const d = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(d);
      loud = Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
    }
    return { state: ctx ? ctx.state : 'none', played, level: loud };
  }

  global.MosjesSfx = { volume, level, setting, on, sample, flute, whoosh, turn, cash, debug };
})(window);
