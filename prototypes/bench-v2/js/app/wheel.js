/* Bench v2 Daily spin on the Play screen: spin, give the prize, then "Come back tomorrow" with a countdown.
   The prize is saved the moment you tap Spin (a reload mid-spin can't spin twice); the wheel then shows it.
   Coins go through the ledger and packs into p.packs, like the Shop does; a Holo is a new copy (MosjesCopies.add). */
(function (global, Shell, Save) {
  'use strict';
  const R = global.MosjesWheelRules, Face = () => global.MosjesWheelFace;
  const reduce = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = null;

  const W = global.MosjesWheel = {
    rng: Math.random,            // tests swap this for a fixed roll
    now: () => new Date(),       // tests swap this to try another day
    SPIN_MS: 3200,               // tests may shorten it
    /* Give a prize to a player copy (in a changeMe). */
    give(p, prize, today, card) {
      if (prize.kind === 'coins') global.MosjesLedger.change(p, prize.coins, 'spin');
      if (prize.kind === 'pack') p.packs[prize.pack] = (p.packs[prize.pack] || 0) + 1;
      if (prize.kind === 'holo') global.MosjesCopies.add(p, card, 'holo');
      p.daily.wheel = Object.assign({ day: today, prize: prize.id }, card ? { card } : {});
      global.MosjesLedger.event(p, 'daily-spin');
    },
    /* Draw the panel into box. o: { foot: html under it, onWon: after the wheel stops (to refresh coins / packs) } */
    mount(box, o) {
      o = o || {};
      const draw = (fresh) => {
        const today = R.day(W.now());
        box.dataset.day = today;
        box.innerHTML = Face().panel(Save.me(), today, fresh, o.foot);
        tick(box, draw);
      };
      box.onclick = (ev) => {
        const b = ev.target.closest('[data-wheel-spin]');
        if (!b || b.disabled) return;
        ev.stopPropagation();
        spin(box, b, () => { draw(true); if (o.onWon) o.onWon(); });
      };
      draw(false);
    }
  };

  function spin(box, btn, done) {
    const me = Save.me(), today = R.day(W.now());
    if (!me || !R.ready(me.daily.wheel, today)) return;
    const prize = R.pick(W.rng), i = R.PRIZES.indexOf(prize);
    const card = prize.kind === 'holo' ? R.holoCard(W.rng, global.MOSJES_DECK.cards.filter((c) => !c.foilOnly), global.MosjesStore && global.MosjesStore.weight) : null;
    Save.changeMe((p) => W.give(p, prize, today, card));
    btn.disabled = true;
    btn.textContent = 'Spinning…';
    box.querySelector('[data-wheel]').dataset.wheel = 'spinning';
    const ms = reduce() ? Math.min(W.SPIN_MS, 400) : W.SPIN_MS, d = box.querySelector('.wheel-disc');
    void d.offsetWidth;   // start from the rest position
    d.style.transition = 'transform ' + ms + 'ms cubic-bezier(.15,.7,.15,1)';
    d.style.transform = 'rotate(' + R.angle(i, 6, 0.5) + 'deg)';
    setTimeout(done, ms + 120);
  }

  /* The countdown: once a second while the panel is on screen; at midnight the Spin button comes back. */
  function tick(box, draw) {
    clearInterval(timer);
    timer = setInterval(() => {
      const clock = box.isConnected && box.querySelector('[data-wheel-clock]');
      if (!box.isConnected) { clearInterval(timer); return; }
      if (R.day(W.now()) !== box.dataset.day) { draw(false); return; }
      if (clock) clock.textContent = R.clock(R.msToMidnight(W.now()));
    }, 1000);
  }
})(window, window.Shell, window.MosjesSave);
