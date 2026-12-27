/* Mosjes Roulette on screen (rules: js/rules/roulette.js). Click a Mosje or a type to put a chip there; right click takes it off. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.roulette, S = G.MGSound, W = G.MGWheel, STEP = W.STEP;
  const NAME = { physical: 'Physical', digital: 'Digital', creative: 'Creative' };
  const nameOf = (id) => (id === R.ZERO ? 'Te Hard Gaan' : R.MOSJES[R.type(id)][+id.split('-')[1]]);
  const spot = (id) => (id === R.ZERO ? null : [+id.split('-')[1], R.TYPES.indexOf(R.type(id))]);
  let bets = {}, turned = 0, together = true;                                   // chips in coins, they stay for the next spin; where the wheel stands; with friends at the table
  function face(id, cls) {
    const e = K.el('face1 ' + (cls || '')), at = spot(id);
    e.style.backgroundImage = 'url(img/' + (at ? 'mosjes' : 'zero') + '.webp)';
    if (at) { e.style.backgroundSize = '800% 300%'; e.style.backgroundPosition = at[0] / 7 * 100 + '% ' + at[1] * 50 + '%'; }
    return e;
  }

  function prizes(price) {
    const box = K.el('rules');
    [['A Mosje', R.PAYS.one], ['A type', R.PAYS.type]].forEach(([t, x]) => { const r = K.el('rule'); r.append(K.el('', t, 'span'), K.el('', K.num(x * price), 'b')); box.append(r); });
    return box;
  }
  function mount(stage, c) {
    const wrap = K.el('rtable'), cv = K.el('wheel', null, 'canvas'), amount = K.el('amount'), board = K.el('board');
    stage.append(cv, K.el('pointer'), wrap); wrap.append(amount, board);
    const wheel = W.create(cv, nameOf); let seats = null;
    /* On a phone the table's seats lie above the wheel, so the wheel is smaller then. */
    const size = () => { const b = stage.getBoundingClientRect(); wrap.style.setProperty('--wheel', wheel.fit(b.width, b.height, seats && b.width < 800 ? 0.74 : 1) + 'px'); }, watch = new ResizeObserver(size);
    watch.observe(stage); c.onLeave(() => watch.disconnect());
    const spots = {}, mode = K.el('btn mode', null, 'button'); stage.append(mode);
    const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
    function drawBets() {
      Object.entries(spots).forEach(([id, b]) => { b.querySelector('.chip').textContent = bets[id] ? K.num(bets[id]) : ''; b.classList.toggle('has', !!bets[id]); });
      const t = total();
      c.bar(t ? { label: seats ? 'Ready' : 'Spin', cost: t, run: () => c.round(spin) } : seats ? { label: 'Just watch', run: () => c.round(spin) } : { label: 'Put down a chip', run: null }, t ? { label: 'Clear', run: () => { bets = {}; drawBets(); S.play('drop'); } } : null);
    }
    const put = (id, d) => {
      if (c.busy) return; S.unlock(); const n = Math.max(0, (bets[id] || 0) + d * c.price);
      if (d > 0 && total() + c.price > G.MGWallet.coins) return;
      if (n) bets[id] = n; else delete bets[id]; S.play('drop'); drawBets();
    };
    function spotFor(id, inside, cls) {
      const b = K.el('spot1 ' + cls, null, 'button'); b.append(inside, K.el('chip', '', 'span'), K.el('chip f0', '', 'span'), K.el('chip f1', '', 'span')); b.title = b.ariaLabel = NAME[id] || nameOf(id);
      b.onclick = () => put(id, 1); b.oncontextmenu = (e) => { e.preventDefault(); put(id, -1); }; spots[id] = b; return b;
    }
    const kind = (t) => { const s = K.el('', '<b>' + NAME[t] + '</b><i>×3</i>', 'span'); s.style.backgroundImage = 'url(img/' + t + '.webp)'; return s; };
    const zero = K.el('', '<b>Te Hard Gaan</b><i>×24</i>', 'span'); zero.style.backgroundImage = 'url(img/zero.webp)'; board.append(spotFor(R.ZERO, zero, 'kind zero'));
    R.TYPES.forEach((t) => {
      board.append(spotFor(t, kind(t), 'kind ' + t));
      R.MOSJES[t].forEach((_, i) => board.append(spotFor(t + '-' + i, face(t + '-' + i), 'one')));
    });

    const theirs = (i, put) => Object.entries(spots).forEach(([id, b]) => { const e = b.querySelector('.f' + i), t = put[id] ? K.num(put[id]) : ''; if (e.textContent !== t) e.textContent = t; });
    function sit() {
      if (seats) { seats.close(); seats = null; } if (together) { seats = G.MGSeats.create(stage, c, theirs); seats.open(500); }
      stage.classList.toggle('together', together); mode.innerHTML = '<span>Play&nbsp;</span>' + (together ? 'alone' : 'together'); size(); drawBets();
    }
    mode.onclick = () => { if (c.busy) return; S.unlock(); together = !together; sit(); };

    /* Until the first spin the wheel drifts slowly. */
    let idle = !K.calm;
    (function drift() { if (c.gone || !idle) return; turned -= 0.0006; wheel.draw(turned); requestAnimationFrame(drift); })();
    const animate = (ms, step) => new Promise((ok) => {
      let t = 0, before = performance.now();
      (function tick(now) { if (c.gone) return; t = Math.min(1, t + Math.max(0, now - before) * (c.quick ? 5 : 1) / (K.calm ? 200 : ms)); before = now; step(t); if (t < 1) requestAnimationFrame(tick); else ok(); })(before);
    });
    /* Turn on to pocket at: fast, then slower and slower, to a stop somewhere on the slice; then it settles in the middle. */
    async function roll(at) {
      idle = false; const full = Math.PI * 2, from = turned, off = (Math.random() - 0.5) * 0.72 * STEP, rest = (((-at * STEP - from) % full) - full) % full;
      const to = from + rest - full * 3; let pocket = null;
      await animate(6200, (t) => {
        turned = from + (to + off - from) * (1 - Math.pow(1 - t, 3.2)); wheel.draw(turned);
        const p = Math.round(turned / STEP); if (p !== pocket) { if (pocket !== null) S.play('tick', t); pocket = p; }
      });
      await animate(380, (t) => { const q = 1 - Math.pow(1 - t, 3); turned = to + off * (1 - q); wheel.draw(turned, { t: q }); }); turned = to % full;
    }
    async function spin() {
      const put = { ...bets }, cost = total();
      if (!c.pay(cost)) return;
      if (seats) await seats.all();
      const at = R.spin(Math.random), id = R.WHEEL[at], got = R.pay(put, at);
      c.give(got); amount.classList.remove('on'); board.classList.remove('done'); board.querySelectorAll('.win').forEach((b) => b.classList.remove('win'));
      S.play('whoosh'); await c.guard(roll(at)); S.play('stop', 2);
      board.classList.add('done'); [spots[id], spots[R.type(id)]].forEach((b) => { if (b) b.classList.add('win'); });
      if (seats) seats.settle(at, nameOf(id), cost, got);
      await c.wait(350);
      if (got) await c.celebrate(got, amount); await c.wait(seats ? 1500 : got ? 700 : 300);
      board.classList.remove('done'); board.querySelectorAll('.win').forEach((b) => b.classList.remove('win')); if (seats) seats.open(900); drawBets();
    }
    sit();
  }
  G.MG.add({ id: 'roulette', table: true, name: 'Dikke Sp*n', line: '24 Mosjes on a big wheel. Pick one, or a whole type.', scene: 'wheel', back: 'boel', returns: 96, prizes, mount,
    how: 'Every click puts down one chip. Right click takes it off. The wheel stops on one of 24 Mosjes, or on Te Hard Gaan, where only a chip on it wins. Together, everybody puts down chips and presses Ready, and one spin counts for all. Coert and Michelle are played by the computer for now.' });
})(window);
