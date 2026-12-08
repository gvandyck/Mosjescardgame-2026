/* Bench v2: sound effects (Gandalf, 8 Dec 2026). Flute on a top pull's reveal (rare, holo, confetti), whooshes when cards
   leave the pack and land on the table (one of two, picked at random), cash register on a sale to the shop.
   Sound on / off is set on the Profile page (Sound row), saved per device. Files: audio/.
   window.MosjesSfx: NAMES, setting(v), on(), flute(), whoosh(), cash(). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.sound';
  const SRC = { flute: 'audio/flute-reveal.mp3', cash: 'audio/cash-register.mp3', whoosh: 'audio/send.mp3', turn: 'audio/turn.mp3' };
  const NAMES = [['on', 'On'], ['off', 'Off']];
  const VOL = { flute: 0.35, whoosh: 0.07, turn: 0.16, cash: 0.28 };   // whoosh/turn 25% below the old whoosh level (8 Dec)   // 0–1; the reveal sounds sit quieter (8 Dec, Gandalf: too loud)
  let memory = 'on';
  let lastFlute = 0;

  function read() {
    let s = null;
    try { s = global.localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    return s === 'on' || s === 'off' ? s : memory;
  }
  function setting(v) {
    if (v === 'on' || v === 'off') {
      memory = v;
      try { global.localStorage.setItem(KEY, v); } catch (e) { /* private mode */ }
    }
    return read();
  }
  const on = () => read() === 'on';

  /* A new Audio each time, so two sounds can overlap. A blocked autoplay is ignored (the next tap works). */
  function play(src, vol) {
    if (!on()) return;
    const a = new global.Audio(src);
    a.volume = vol == null ? 1 : vol;
    const p = a.play();
    if (p && p.catch) p.catch(() => { /* not allowed yet */ });
  }
  const flute = () => {
    const now = Date.now();
    if (now - lastFlute < 900) return;   // "Reveal all" flips several at once: one fanfare
    lastFlute = now;
    play(SRC.flute, VOL.flute);
  };
  /* 8 Dec, Gandalf: send (card flies) and turn are switched off for now; only the holo reveal plays. */
  const QUIET = { whoosh: false, turn: false };
  const whoosh = () => { if (!QUIET.whoosh) play(SRC.whoosh, VOL.whoosh); };   // always the same swoosh (8 Dec)
  const turn = () => { if (!QUIET.turn) play(SRC.turn, VOL.turn); };   // each card turned (8 Dec)
  const cash = () => play(SRC.cash, VOL.cash);

  global.MosjesSfx = { NAMES, setting, on, flute, whoosh, turn, cash };
})(window);
