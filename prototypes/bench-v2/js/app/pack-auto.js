/* Bench v2: the Auto button on #packs, for every player (Gandalf, 15 Dec 2026: "maybe it just autoplays the current reveals/flips").
   It presses the screen's own buttons for you: rip, Reveal all (16 Dec: card by card was "TOO slow"), the next pack. So chances, XP, sounds and saving are exactly
   those of a tap, and no animation is skipped. It only opens packs you own, never buys, and waits for the save before the next
   pack. It stops by itself on Confetti / Wavey / Fuzzy (the same check as the admin's auto opener, auto-run.js), when this
   booster is gone, when the save is full or failed; Auto then goes on. A hidden page or an open pop-up pauses it.
   packs.js tells it what happened: mount, sealed, dealt, flipped, off. One timer, always replaced, so nothing runs twice. */
(function (global, Save, Store) {
  'use strict';
  /* ms, about 4 seconds a pack together with the rip, the deal and the flips. dealt: the first card has landed. haul: from the
     last card turned. shiny: a Holo stays up longer. card: you turned one yourself. still: reduced motion has no deal and no
     flips one by one, so it waits that long twice instead and is no faster. */
  const T = { sealed: 150, dealt: 650, card: 700, haul: 1100, shiny: 900, still: 950, poll: 250, guard: 700 };
  const still = () => (global.matchMedia('(prefers-reduced-motion: reduce)').matches ? T.still : 0);
  /* The speed (js/app/auto-speed.js): a multiplier divides each wait between the steps. Now (1) keeps the timing exactly.
     poll (the look-again pause) and guard (the tap after an auto stop) stay as they are. */
  const mult = () => (global.MosjesAutoSpeed ? global.MosjesAutoSpeed.mult(global.MosjesSave.me()) : 1);
  const wait = (ms) => Math.round(ms / mult());
  const UNSAVED = 'Not saved: reload the game';
  let root = null, hooks = null, btn = null, timer = null, lock = null;
  let on = false, worked = false, mine = false, pressing = false, turnedAt = -1e9, stoppedAt = -1e9;
  const now = () => global.performance.now();
  const state = () => global.MosjesPacks.state();
  const popup = () => !!document.querySelector('[aria-modal="true"]');

  function next(ms) {
    if (timer) global.clearTimeout(timer);
    timer = on && !document.hidden ? global.setTimeout(tick, ms) : null;
  }
  function awake(yes) {
    if (lock) { lock.release().catch(() => {}); lock = null; }
    if (yes && global.navigator.wakeLock) global.navigator.wakeLock.request('screen').then((l) => { if (on && !lock) lock = l; else l.release(); }, () => {});
  }
  function paint() {
    if (!btn) return;
    const st = state(), any = Store.unopened(Save.me()) > 0;
    btn.hidden = st.step === 'sealed' && !any;
    btn.disabled = !on && st.step === 'summary' && !any;
    btn.textContent = on ? 'Stop' : 'Auto';
    btn.setAttribute('aria-label', on ? 'Stop opening by itself' : 'Open my packs by itself');
    btn.classList.toggle('on', on);
  }
  /* text: why it stopped by itself, on the status line. */
  /* The pack screen's animations run at the Auto speed while Auto runs (fx-settings.js UI.setAutoK), at 1 otherwise. */
  const setK = (m) => { if (global.UI && global.UI.setAutoK) global.UI.setAutoK(m); };
  function stop(text) {
    on = false; mine = false; stoppedAt = now(); setK(1);
    next(0); awake(false); paint();
    if (text) hooks.say(text);
  }
  function toggle() {
    if (!on) {
      if (now() - stoppedAt < T.guard) return;   // it just stopped by itself: that tap was meant for Stop
      on = true; worked = false; setK(mult());
      awake(true); paint(); next(0);
      return;
    }
    const undo = mine;
    stop();
    stoppedAt = -1e9;
    if (undo) hooks.undo();   // what it was doing goes back: the pack stays shut, the cards not turned yet stay face down
  }

  function press(sel) {
    const b = root.querySelector(sel);
    if (!b || b.disabled) return false;
    mine = true; worked = true;
    pressing = true;
    try { b.click(); } finally { pressing = false; }
    return true;
  }
  /* Nothing in the way of the next pack? Otherwise it stops, or looks again in a moment. */
  function clear(packId) {
    const cloud = Save.mode === 'cloud' ? Save.cloud : null, me = Save.me(), pk = Store.pack(packId);
    if (cloud && cloud.failed()) { stop(UNSAVED); return false; }
    if (cloud && cloud.saving()) { next(T.poll); return false; }
    if (!me || !(me.packs[packId] > 0)) { stop(pk ? 'That was your last ' + pk.name + '.' : ''); return false; }
    if (!Store.room(pk)) { stop(Store.FULL); return false; }
    return true;
  }
  function tick() {
    timer = null;
    if (!on || !root.isConnected) return;
    const st = state(), M = global.MomentFx;
    if (popup() || (M && M.busy())) return next(T.poll);
    if (st.step === 'sealed') {
      const rip = global.MosjesPacks.rip();
      if (!rip) return clear(st.packId) ? next(T.poll) : undefined;
      if (rip.mode() === 'idle' && clear(st.packId)) press('.ripgo');
      if (on) next(T.poll);   // ripping, or your finger is on the pack
    } else if (st.step === 'reveal') {
      press('[data-do=all]');   // flipped() sets the next pause
      if (on && !timer) next(T.poll);
    } else if (st.step === 'summary') {
      const me = Save.me(), id = st.res.packId;
      /* Auto pressed on a haul with none of that booster left: your next booster, like the button there. */
      const go = !worked && !(me.packs[id] > 0) ? Object.keys(me.packs).find((k) => me.packs[k] > 0) : id;
      if (clear(go || id)) press('[data-do=again]');
      if (on && !timer) next(T.poll);
    }   // 'opening': the cards are coming out, dealt() goes on
  }

  const Auto = global.MosjesPackAuto = {
    T, toggle,
    on: () => on,
    /* The button is made once per visit and never redrawn, so a tap on Stop can't get lost. h: { say(text), undo() } */
    mount(el, h) {
      Auto.off(); root = el; hooks = h; btn = el.querySelector('[data-do=auto]'); stoppedAt = -1e9; turnedAt = -1e9; paint();
      if (global.MosjesAutoSpeedUI) global.MosjesAutoSpeedUI.mount(el);   // the speed picker, next to the button
    },
    off() { on = false; mine = false; next(0); awake(false); btn = null; setK(1); },
    paint,
    sealed() { mine = false; paint(); next(wait(T.sealed)); },
    dealt() { mine = false; paint(); next(wait(T.dealt + still())); },
    /* Any card turned, by Auto or by you. */
    flipped(card) {
      if (!on) return paint();
      worked = true; turnedAt = now();
      if (global.MosjesAutoRun.rare(card)) return stop();   // the cards after it still turn: Reveal all goes on
      const st = state(), done = st.step === 'summary';
      if (done) mine = false;
      next(!done ? wait(T.card) : wait(T.haul + still() + (st.res.cards.some((c) => c.finish !== 'normal') ? T.shiny : 0)));
      paint();
    },
    /* A card turned a moment ago while Auto runs: your tap was meant for what was there before it (flip, not the close-up). */
    justTurned: () => !pressing && now() - turnedAt < T.guard
  };

  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    next(wait(T.card));   // hidden: no timer; back: a moment to look first
    if (!document.hidden) awake(true);
  });
})(window, window.MosjesSave, window.MosjesStore);
