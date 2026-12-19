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
    /* Give a prize to a player copy (in a changeMe). pot = the jackpot's coins. false: already spun today, nothing changes.
       The day's own spin goes first; an extra one (a present) leaves the streak alone and gives no 7th-day bonus. */
    give(p, prize, today, card, pot) {
      const before = p.daily.wheel;
      if (!R.canSpin(p.daily, today)) return false;
      const extra = !R.ready(before, today);
      const streak = extra ? R.streak(before, today) : R.nextStreak(before, today), bonus = !extra && R.bonus(streak);
      if (extra) p.daily.extraSpins -= 1;
      const pack = (id, n) => { p.packs[id] = (p.packs[id] || 0) + n; };
      if (prize.kind === 'coins') global.MosjesLedger.change(p, prize.coins, 'spin');
      if (prize.kind === 'pot') global.MosjesLedger.change(p, pot, 'spin');
      if (prize.kind === 'pack') pack(prize.pack, prize.count);
      // A wheel card always comes perfect (Gandalf, 20 Dec 2026): all four parts 10, so it grades Gem Mint 10.
      if (prize.kind === 'card') global.MosjesCopies.add(p, card, prize.finish).scores = global.MosjesCopies.scoresFor(10);
      if (bonus) pack(R.BONUS.pack, R.BONUS.count);
      p.daily.wheel = Object.assign({ day: today, prize: prize.id, streak }, card ? { card } : {}, prize.kind === 'pot' ? { coins: pot } : {}, bonus ? { bonus: true } : {});
      global.MosjesLedger.event(p, 'daily-spin');
      return true;
    },
    /* One roll: { at, prize }. */
    roll: () => R.roll(W.rng),
    /* Save the rolled prize. Resolves to { at, prize, wheel }, null when today's spin is gone, or { failed: true } when the
       jackpot could not be taken (no connection): nothing changed then, and the same roll can be tried again. */
    async take(roll) {
      const me = Save.me(), today = R.day(W.now()), prize = roll.prize;
      if (!me || !R.canSpin(me.daily, today)) return null;
      const card = prize.kind === 'card' ? R.holoCard(W.rng, global.MOSJES_DECK.cards.filter((c) => !c.foilOnly), global.MosjesStore && global.MosjesStore.weight) : null;
      let wheel = null;
      const apply = (p, pot) => { if (!W.give(p, prize, today, card, pot)) return false; wheel = p.daily.wheel; return true; };
      if (prize.kind === 'pot') {
        if ((await global.MosjesPot.claim(apply)) === null) return { failed: true };
      } else Save.changeMe((p) => { apply(p); });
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
        if (!me || !R.canSpin(me.daily, R.day(W.now()))) { draw(); return; }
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
