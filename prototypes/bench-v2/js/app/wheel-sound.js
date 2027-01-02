/* Bench v2 Daily spin sounds, made in code with Web Audio like the pack rip (js/app/tear-sound.js): a wooden tick per
   peg, a whoosh on the throw, and a win tune that grows with the prize. Follows the Volume slider (js/app/sfx.js);
   with sound off the phone doesn't buzz either. window.MosjesWheelSound: unlock(), whoosh(), tick(k), win(tier), debug(). */
(function (global) {
  'use strict';
  const VOL = 0.14;
  let ctx = null, out = null, noise = null, sleeper = 0;
  const count = { ticks: 0, wins: [] };
  const allowed = () => !global.MosjesSfx || global.MosjesSfx.on();
  const loud = () => VOL * (global.MosjesSfx ? global.MosjesSfx.level() : 1);
  const buzz = (p) => { try { if (allowed() && global.navigator.vibrate) global.navigator.vibrate(p); } catch (e) { /* not on this device */ } };

  /* Call from the tap on SPIN: browsers only start audio from a tap. */
  function unlock() {
    if (!allowed()) return;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = loud();
      out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    global.clearTimeout(sleeper);
    sleeper = global.setTimeout(() => { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }, 20000);   // battery
  }
  /* Every sound asks this first, so the slider counts at once. */
  function ready() {
    if (!ctx || !allowed()) return false;
    out.gain.value = loud();
    return true;
  }

  /* A tone that starts at once and dies away. */
  function tone(at, freq, len, gain, type, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(out);
    o.start(at); o.stop(at + len + 0.02);
  }
  /* A band of noise sweeping from one pitch to another. */
  function air(at, len, from, to, gain, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(len * 0.4, 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(at); s.stop(at + len + 0.02);
  }

  /* k = how far the spin is (0-1): the last ticks are lower, louder and you feel them. */
  function tick(k) {
    count.ticks++;
    if (k > 0.75) buzz(8);
    if (!ready()) return;
    const t = ctx.currentTime, late = Math.max(0, k - 0.5) * 2;
    air(t, 0.028, 3200 - 900 * late, 2400 - 900 * late, 0.7 + 0.5 * late, 5);
    tone(t, 1500 - 500 * late, 0.045, 0.25 + 0.3 * late, 'square');
  }
  function whoosh() { if (ready()) air(ctx.currentTime, 0.75, 250, 2600, 0.6, 1.2); }

  /* C major, higher and longer for a bigger prize; 3 and 4 add jingling coins, 4 a boom and a second fanfare. */
  const TUNE = [null, [523, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 784, 1047, 1319], [523, 659, 784, 1047, 1319, 1568, 2093]];
  function win(tier) {
    count.wins.push(tier);
    buzz([null, 30, [40, 60, 60], [60, 50, 60, 50, 120], [90, 60, 90, 60, 90, 60, 300]][tier] || 30);
    if (!ready()) return;
    const t = ctx.currentTime + 0.02, step = 0.09, notes = TUNE[tier] || TUNE[1];
    notes.forEach((f, i) => tone(t + i * step, f, i === notes.length - 1 ? 0.5 + tier * 0.18 : 0.22, 0.6));
    const end = t + notes.length * step;
    if (tier >= 2) air(t, 0.5, 1200, 6000, 0.2, 0.8);
    if (tier >= 3) for (let i = 0; i < tier * 9; i++) tone(t + 0.15 + Math.random() * tier * 0.45, 2000 + Math.random() * 2600, 0.09, 0.14, 'sine');
    if (tier === 4) {
      tone(t, 130, 0.9, 0.9, 'sine', 40);
      [1047, 1319, 1568, 2093].forEach((f) => tone(end + 0.55, f, 1.3, 0.3));
      tone(end + 0.55, 110, 0.8, 0.8, 'sine', 45);
    }
  }

  global.MosjesWheelSound = { unlock, whoosh, tick, win, debug: () => ({ state: ctx ? ctx.state : 'none', ticks: count.ticks, wins: count.wins.slice(), gain: out ? out.gain.value : 0 }) };
})(window);
