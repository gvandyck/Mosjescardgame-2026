/* Bench v2 Daily spin: the Home panel and giving the prize. Spin opens the full-screen show (wheel-show.js).
   Both wheels are rolled on the tap and the real prize is saved at once (a reload mid-spin can't spin twice). On BONUS the
   inner wheel's prize is saved too (p.daily.wheel.inner). Coins go through the ledger and packs into p.packs, like the Shop
   does; a card is a new copy (MosjesCopies.add). The jackpot (POT, either wheel) is claimed before the show (js/app/pot.js). */
(function (global, Save) {
  'use strict';
  const R = global.MosjesWheelRules;
  let timer = null;

  const W = global.MosjesWheel = {
    rng: Math.random,            // tests swap this for a fixed roll (the outer wheel first, then the inner one)
    now: () => new Date(),       // tests swap this to try another day
    SPIN_MS: 7000,               // tests may shorten it
    INNER_MS: 7000,              // the inner wheel's turn (about 7 s); tests may shorten it
    /* Give a won spin to a player copy. roll = { prize, card, inner: { prize, innerCard? }, innerCard? } from take().
       pot = the jackpot's coins. false: already spun today, nothing changes. The day's own spin goes first; an extra one
       (a present) leaves the streak alone and gives no 7th-day bonus. */
    give(p, roll, today, pot) {
      const before = p.daily.wheel;
      if (!R.canSpin(p.daily, today)) return false;
      const extra = !R.ready(before, today);
      const streak = extra ? R.streak(before, today) : R.nextStreak(before, today), bonus = !extra && R.bonus(streak);
      if (extra) p.daily.extraSpins -= 1;
      const pack = (id, n) => { p.packs[id] = (p.packs[id] || 0) + n; };
      /* One prize: coins, the pot, packs or a card. Returns the card id it gave (or null). */
      const give1 = (prize, card) => {
        if (prize.kind === 'coins') global.MosjesLedger.change(p, prize.coins, 'spin');
        if (prize.kind === 'pot') global.MosjesLedger.change(p, pot, 'spin');
        if (prize.kind === 'pack') pack(prize.pack, prize.count);
        // A wheel card always comes perfect (Gandalf, 20 Dec 2026): all four parts 10, so it grades Gem Mint 10.
        if (prize.kind === 'card') global.MosjesCopies.add(p, card, prize.finish).scores = global.MosjesCopies.scoresFor(10);
        return prize.kind === 'card' ? card : null;
      };
      const outer = roll.prize, inner = outer.kind === 'bonus' ? roll.inner.prize : null;
      const card = give1(outer, roll.card);
      const innerCard = inner ? give1(inner, roll.inner.card) : null;
      if (bonus) pack(R.BONUS.pack, R.BONUS.count);
      const c = card || innerCard;
      p.daily.wheel = Object.assign({ day: today, prize: outer.id, streak },
        inner ? { inner: inner.id } : {}, c ? { card: c } : {},
        outer.kind === 'pot' || (inner && inner.kind === 'pot') ? { coins: pot } : {}, bonus ? { bonus: true } : {});
      global.MosjesLedger.event(p, 'daily-spin');
      return true;
    },
    /* One roll of both wheels: { at, prize, inner: { at, prize } }. */
    roll: () => R.spin(W.rng),
    /* Save the rolled prize. Resolves to { at, prize, inner, wheel, roll }, null when today's spin is gone, or { failed: true }
       when the jackpot could not be taken (no connection): nothing changed then, and the same roll can be tried again. */
    async take(roll) {
      const me = Save.me(), today = R.day(W.now());
      if (!me || !R.canSpin(me.daily, today)) return null;
      /* The cards are drawn once per roll, so a retry after a failed jackpot gives the same card. */
      const cards = () => global.MOSJES_DECK.cards;
      if (roll.prize.kind === 'card' && !roll.card) {
        const pool = global.MOSJES_DECK.cards.filter((c) => !c.foilOnly && !c.altOf);
        roll.card = R.holoCard(W.rng, pool, global.MosjesStore && global.MosjesStore.weight);
      }
      const inner = roll.prize.kind === 'bonus' ? roll.inner.prize : null;
      if (inner && inner.kind === 'card' && !roll.inner.card) {
        const pool = inner.pool === 'dubbel' ? global.MosjesStore.dubbelCards() : cards().filter((c) => c.kind === 'mosje' && !c.foilOnly && !c.altOf);
        roll.inner.card = (R.pickCard(W.rng, pool) || {}).id;
      }
      let wheel = null;
      const apply = (p, pot) => { if (!W.give(p, roll, today, pot)) return false; wheel = p.daily.wheel; return true; };
      const jackpot = roll.prize.kind === 'pot' || (inner && inner.kind === 'pot');
      if (jackpot) {
        if ((await global.MosjesPot.claim(apply)) === null) return { failed: true };
      } else Save.changeMe((p) => { apply(p); });
      return wheel ? { at: roll.at, prize: roll.prize, inner: inner ? { at: roll.inner.at, prize: inner } : null, wheel, roll } : null;
    },
    /* Draw the panel into box. o: { foot: html under it, onWon: after the wheel stops (to refresh coins / packs) } */
    mount(box, o) {
      o = o || {};
      const draw = () => {
        const today = R.day(W.now());
        box.dataset.day = today;
        box.innerHTML = global.MosjesWheelFace.panel(Save.me(), today, o.foot);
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
