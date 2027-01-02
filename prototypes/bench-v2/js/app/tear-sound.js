/* Bench v2: the pack rip sound (Gandalf, 8 Dec 2026), made live with Web Audio because a rip can go fast, slow or stop,
   which no sound file can follow. Thin foil: soft cracks spaced by how far the tear gets, over a steady tearing bed.
   Follows the Volume slider in your menu (js/app/sfx.js). js/app/rip.js drives it:
   window.MosjesTear: grab(p, packWidthPx), move(p), release() (silence), snap() (the strip comes off), debug().
   p is the rip's own 0–1 progress. Loudness follows the screen pixels torn per second. */
(function (global) {
  'use strict';
  const VOL = 0.12;                      // 0–1; 85% under the test page's level (8 Dec, Gandalf: 80% less, then 25% less)
  const PER_PX = 0.62;                   // cracks per torn pixel
  const SLOW = 30, FAST = 1500;          // torn px per second: SLOW and under is a crawl, FAST and over is full strength
  const MAX_PER_S = 520, WINDOW = 0.06, SLEEP_MS = 1500;

  let ctx = null, out = null, bus = null, band = null, bed = null, meter = null, grains = [];
  let held = false, width = 240, p = 0, seen = 0, speed = 0, nextAt = 0, trail = [], timer = 0, sleeper = 0, count = 0;
  const live = new Set();                // scheduled cracks, so letting go can cut them

  const rnd = (a, b) => a + Math.random() * (b - a);
  const noise = () => Math.random() * 2 - 1;
  const allowed = () => !global.MosjesSfx || global.MosjesSfx.on();
  const loud = () => VOL * (global.MosjesSfx ? global.MosjesSfx.level() : 1);
  const running = () => !!ctx && ctx.state === 'running';

  function toBuffer(data) {
    const b = ctx.createBuffer(1, data.length, ctx.sampleRate);
    b.getChannelData(0).set(data);
    return b;
  }
  /* One crack of film: noise that swells in over a millisecond, rings once and dies. */
  function crack() {
    const sr = ctx.sampleRate, n = Math.floor(sr * rnd(0.011, 0.016)), d = new Float32Array(n);
    const tau = rnd(0.0018, 0.003) * sr, rise = 0.0012 * sr;
    for (let i = 0; i < n; i++) d[i] = noise() * Math.min(1, i / rise) * Math.exp(-i / tau) * Math.min(1, (n - i) / (0.002 * sr));
    const r = Math.exp(-1 / (0.0009 * sr)), c = 2 * r * Math.cos(2 * Math.PI * rnd(3200, 6800) / sr);
    let y1 = 0, y2 = 0, prev = 0, peak = 0;
    for (let i = 0; i < n; i++) {
      const y = d[i] + c * y1 - r * r * y2;
      y2 = y1; y1 = y;
      const x = d[i] * 0.45 + y * 0.2;
      d[i] = x - 0.45 * prev; prev = x;
      peak = Math.max(peak, Math.abs(d[i]));
    }
    const scale = rnd(0.55, 0.7) / (peak || 1);
    for (let i = 0; i < n; i++) d[i] *= scale;
    return toBuffer(d);
  }
  /* Two seconds of gently moving noise, looped: the continuous part of a fast tear. */
  function bedNoise() {
    const sr = ctx.sampleRate, d = new Float32Array(sr * 2);
    let level = 0.45, target = 0.45, left = 0;
    for (let i = 0; i < d.length; i++) {
      if (--left <= 0) { left = Math.floor(sr * rnd(0.004, 0.012)); target = rnd(0.28, 0.62); }
      level += (target - level) * 0.006;
      d[i] = noise() * level;
    }
    return toBuffer(d);
  }

  function build() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.08;
    const trim = ctx.createGain(); trim.gain.value = 0.75;
    const soft = ctx.createWaveShaper();   // rounds off the sharpest cracks so a phone speaker never clips
    soft.curve = Float32Array.from({ length: 1025 }, (_, i) => {
      const x = i / 512 - 1, a = Math.abs(x);
      return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28));
    });
    out = ctx.createGain(); out.gain.value = loud();
    meter = ctx.createAnalyser(); meter.fftSize = 2048;
    comp.connect(trim); trim.connect(soft); soft.connect(out); out.connect(meter); meter.connect(ctx.destination);
    bus = comp;
    const src = ctx.createBufferSource(); src.buffer = bedNoise(); src.loop = true;
    band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 3000; band.Q.value = 0.6;
    bed = ctx.createGain(); bed.gain.value = 0;
    src.connect(band); band.connect(bed); bed.connect(comp); src.start();
    grains = Array.from({ length: 28 }, crack);
    return true;
  }

  function play(at, gain, rate) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = grains[Math.floor(Math.random() * grains.length)];
    src.playbackRate.value = rate;
    g.gain.value = gain;
    src.connect(g); g.connect(bus);
    live.add(src);
    src.onended = () => { live.delete(src); g.disconnect(); };
    src.start(at);
    count++;
  }

  /* About 100 times a second while held: how fast is it tearing, and what should that sound like. */
  function tick() {
    const now = global.performance.now();
    seen = Math.max(seen, p);              // only new tearing makes noise
    if (!running()) { trail = [[now, seen]]; return; }
    // Speed over the last few hundredths of a second, so uneven pointer events don't make it flutter.
    trail.push([now, seen]);
    while (trail.length > 1 && now - trail[1][0] >= WINDOW * 1000) trail.shift();
    const inst = (seen - trail[0][1]) * width / Math.max(WINDOW, (now - trail[0][0]) / 1000);
    speed += (inst - speed) * 0.33;
    if (speed < 4) speed = 0;

    const t = ctx.currentTime;
    const i = speed ? Math.max(0, Math.min(1, Math.log(Math.max(speed, SLOW) / SLOW) / Math.log(FAST / SLOW))) : 0;
    const perSecond = Math.min(speed * PER_PX, MAX_PER_S);
    if (perSecond > 0.5) {                 // near-equal gaps on the audio clock: slow = separate crackles, fast = one tear
      const gap = 1 / perSecond;
      nextAt = Math.max(t + 0.006, Math.min(nextAt, t + 0.006 + gap));
      while (nextAt < t + 0.026) {
        play(nextAt, (0.34 + 0.66 * i) * rnd(0.82, 1), (0.85 + 0.35 * i) * rnd(0.95, 1.05));
        nextAt += gap * rnd(0.75, 1.25);
      }
    }
    bed.gain.setTargetAtTime(speed ? 0.48 * Math.pow(i, 1.25) : 0, t, 0.028);
    band.frequency.setTargetAtTime(3000 + 3200 * i, t, 0.02);
  }

  /* Nothing to hear for a moment: let the audio hardware sleep (battery). */
  function sleepSoon() {
    global.clearTimeout(sleeper);
    sleeper = global.setTimeout(() => { if (!held && running()) ctx.suspend().catch(() => {}); }, SLEEP_MS);
  }
  function stop() {
    held = false; speed = 0;
    global.clearInterval(timer); timer = 0;
    sleepSoon();
  }

  function grab(at, packWidth) {
    if (!allowed() || (!ctx && !build())) return;
    out.gain.value = loud();
    global.clearTimeout(sleeper);
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    held = true; p = seen = at; width = packWidth || width; speed = 0; nextAt = 0;
    trail = [[global.performance.now(), at]];
    global.clearInterval(timer);
    timer = global.setInterval(tick, 10);
    if (running()) play(ctx.currentTime + 0.003, 0.14, 0.9);   // a tiny crinkle as you take hold
  }
  const move = (next) => { if (held) p = next; };

  function release() {
    if (!held) return;
    stop();
    if (!ctx) return;
    live.forEach((s) => { try { s.stop(ctx.currentTime + 0.012); } catch (e) { /* already over */ } });
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
  }

  /* What is left of the strip rips off at once. */
  function snap() {
    if (!held) return;
    const left = Math.max(0, 1 - p) * width;
    stop();
    if (!running()) return;
    const t = ctx.currentTime + 0.004, n = Math.round(18 + left * PER_PX * 0.5);
    for (let k = 0; k < n; k++) play(t + (k / n) * 0.16, (1 - 0.55 * k / n) * rnd(0.82, 1), 1.2 - 0.18 * k / n);
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setValueAtTime(0.48, t);
    bed.gain.setTargetAtTime(0, t + 0.09, 0.03);
  }

  /* For tests: what is going on, and how loud it is right now. */
  function debug() {
    let level = 0;
    if (meter) {
      const d = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(d);
      level = Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
    }
    return { state: ctx ? ctx.state : 'none', held, grains: count, level, gain: out ? out.gain.value : 0 };
  }

  global.MosjesTear = { grab, move, release, snap, debug };
})(window);
