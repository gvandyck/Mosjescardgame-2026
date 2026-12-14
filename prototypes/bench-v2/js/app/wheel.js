/* Bench v2 Daily spin: the Home panel and giving the prize. Spin opens the full-screen show (wheel-show.js).
   The prize is saved the moment you tap SPIN there (a reload mid-spin can't spin twice); the wheel then shows it.
   Coins go through the ledger and packs into p.packs, like the Shop does; a Holo is a new copy (MosjesCopies.add). */
(function (global, Save) {
  'use strict';
  const R = global.MosjesWheelRules, Face = () => global.MosjesWheelFace;
  let timer = null;

  const W = global.MosjesWheel = {
    rng: Math.random,            // tests swap this for a fixed roll
    now: () => new Date(),       // tests swap this to try another day
    SPIN_MS: 7000,               // tests may shorten it
    /* Give a prize to a player copy (in a changeMe). false: already spun today, nothing changes. */
    give(p, prize, today, card) {
      const before = p.daily.wheel;
      if (!R.ready(before, today)) return false;
      const streak = R.nextStreak(before, today), bonus = R.bonus(streak);
      const pack = (id, n) => { p.packs[id] = (p.packs[id] || 0) + n; };
      if (prize.kind === 'coins') global.MosjesLedger.change(p, prize.coins, 'spin');
      if (prize.kind === 'pack') pack(prize.pack, prize.count);
      if (prize.kind === 'holo') global.MosjesCopies.add(p, card, 'holo');
      if (bonus) pack(R.BONUS.pack, R.BONUS.count);
      p.daily.wheel = Object.assign({ day: today, prize: prize.id, streak }, card ? { card } : {}, bonus ? { bonus: true } : {});
      global.MosjesLedger.event(p, 'daily-spin');
      return true;
    },
    /* Roll, save the prize. Returns { at, prize, wheel } or null when today's spin is gone. */
    take() {
      const me = Save.me(), today = R.day(W.now());
      if (!me || !R.ready(me.daily.wheel, today)) return null;
      const roll = R.roll(W.rng), prize = roll.prize;
      const card = prize.kind === 'holo' ? R.holoCard(W.rng, global.MOSJES_DECK.cards.filter((c) => !c.foilOnly), global.MosjesStore && global.MosjesStore.weight) : null;
      let wheel = null;
      Save.changeMe((p) => { if (W.give(p, prize, today, card)) wheel = p.daily.wheel; });
      return wheel ? { at: roll.at, prize, wheel } : null;
    },
    /* Draw the panel into box. o: { foot: html under it, onWon: after the wheel stops (to refresh coins / packs) } */
    mount(box, o) {
      o = o || {};
      const draw = () => {
        const today = R.day(W.now());
        box.dataset.day = today;
        box.innerHTML = Face().panel(Save.me(), today, o.foot);
        tick(box, draw);
      };
      box.onclick = (ev) => {
        if (!ev.target.closest('[data-wheel-spin], [data-wheel-open]')) return;
        ev.stopPropagation();
        const me = Save.me();
        if (!me || !R.ready(me.daily.wheel, R.day(W.now()))) { draw(); return; }
        global.MosjesWheelShow.open({ onWon() { if (box.isConnected) { draw(); if (o.onWon) o.onWon(); } } });
      };
      draw();
    }
  };

  /* The countdown: once a second while the panel is on screen; at midnight the Spin button comes back. */
  function tick(box, draw) {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!box.isConnected) { clearInterval(timer); return; }
      if (R.day(W.now()) !== box.dataset.day) { draw(); return; }
      const clock = box.querySelector('[data-wheel-clock]');
      if (clock) clock.textContent = R.clock(R.msToMidnight(W.now()));
    }, 1000);
  }
})(window, window.MosjesSave);
