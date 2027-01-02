/* Mini games: every sound, made in code (same idea as Bench v2's js/app/wheel-sound.js). */
(function (G) {
  'use strict';
  const VOL = 0.13;   // times your Volume (js/app/sfx.js)
  let ctx = null, out = null, noise = null;
  function unlock() {
    const AC = G.AudioContext || G.webkitAudioContext;
    if (!AC || !G.MGWallet.sound) return;
    if (!ctx) {
      ctx = new AC({ latencyHint: 'interactive' });
      out = ctx.createGain(); out.gain.value = VOL * G.MGWallet.level;
      const comp = ctx.createDynamicsCompressor();
      out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  const ready = () => ctx && ctx.state === 'running' && G.MGWallet.sound;
  function tone(at, f, len, gain, type, to) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.02);
  }
  function air(at, len, from, to, gain, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + Math.min(len * 0.4, 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f); f.connect(g); g.connect(out); s.start(at); s.stop(at + len + 0.02);
  }
  const TUNE = [null, [523, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 784, 1047, 1319], [523, 659, 784, 1047, 1319, 1568, 2093]];
  const S = {
    whoosh: (t) => air(t, 0.5, 300, 2200, 0.5, 1.2),
    stop: (t, k) => { tone(t, 150 + 25 * (k || 0), 0.12, 0.9, 'sine', 70); air(t, 0.04, 2600, 1800, 0.7, 3); },
    coin: (t, k) => { tone(t, 1560 * (1 + (k || 0) * 0.06), 0.09, 0.35, 'sine'); tone(t + 0.05, 2340 * (1 + (k || 0) * 0.06), 0.22, 0.3, 'sine'); },
    drop: (t) => { tone(t, 900, 0.05, 0.4, 'triangle', 500); air(t, 0.03, 4000, 3000, 0.4, 4); },
    flip: (t) => air(t, 0.14, 900, 3200, 0.7, 1.5),
    tick: (t, k) => { air(t, 0.025, 3200 - 1200 * k, 2200 - 900 * k, 0.6 + 0.5 * k, 5); tone(t, 1500 - 600 * k, 0.04, 0.2 + 0.2 * k, 'square'); },
    hit: (t) => { tone(t, 190, 0.2, 1, 'sine', 45); air(t, 0.09, 1400, 500, 1, 1); },
    lose: (t) => { [392, 330, 262].forEach((f, i) => tone(t + i * 0.14, f, 0.3, 0.45)); },
    pop: (t, k) => { tone(t, 420 * Math.pow(1.19, k || 0), 0.16, 0.6, 'triangle', 640 * Math.pow(1.19, k || 0)); },
    win(t, tier) {
      const n = TUNE[tier] || TUNE[1];
      n.forEach((f, i) => tone(t + i * 0.085, f, i === n.length - 1 ? 0.5 + tier * 0.15 : 0.2, 0.55));
      if (tier >= 3) for (let i = 0; i < tier * 9; i++) tone(t + 0.15 + Math.random() * tier * 0.4, 2000 + Math.random() * 2600, 0.09, 0.14, 'sine');
      if (tier >= 4) tone(t, 130, 0.9, 0.9, 'sine', 40);
    }
  };
  G.MGSound = { unlock, gain: () => (out ? out.gain.value : 0), play(name, k) { if (!ready()) return; out.gain.value = VOL * G.MGWallet.level; S[name](ctx.currentTime + 0.01, k); } };
})(window);
