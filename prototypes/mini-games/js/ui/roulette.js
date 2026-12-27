/* Mosjes Roulette on screen (rules: js/rules/roulette.js). Click a Mosje or a type to put a chip there; right click takes it off. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.roulette, S = G.MGSound, W = G.MGWheel, STEP = W.STEP;
  const COLOR = Object.fromEntries(Object.entries(W.COLOR).map(([k, v]) => [k, v[0]])), NAME = { physical: 'Physical', digital: 'Digital', creative: 'Creative' };
  const nameOf = (id) => (id === R.ZERO ? 'Te Hard Gaan' : R.MOSJES[R.type(id)][+id.split('-')[1]]);
  const spot = (id) => (id === R.ZERO ? null : [+id.split('-')[1], R.TYPES.indexOf(R.type(id))]);
  let bets = {}, seen = [];                                    // chips in coins; they stay for the next spin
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
    const wrap = K.el('rtable'), left = K.el('rleft'), wheel = K.el('wheel'), rim = K.el('', null, 'canvas'), cv = K.el('plate', null, 'canvas'), trail = [1, 2, 3, 4, 5].map((n) => { const b = K.el('ball ghost'); b.style.opacity = 0.34 - n * 0.055; return b; }), ball = K.el('ball'), hub = K.el('hub'), past = K.el('past'), amount = K.el('amount'), board = K.el('board');
    wheel.append(rim, cv, ...trail, ball, K.el('shine'), hub); left.append(wheel, amount); wrap.append(left, board); stage.append(wrap);
    W.rim(rim); W.plate(cv);
    const spots = {}, total = () => Object.values(bets).reduce((a, b) => a + b, 0);
    let turned = 0, speed = 0;                                             // where the wheel stands
    function drawBets() {
      Object.entries(spots).forEach(([id, b]) => { b.querySelector('.chip').textContent = bets[id] ? K.num(bets[id]) : ''; b.classList.toggle('has', !!bets[id]); });
      const t = total();
      c.bar(t ? { label: 'Spin', cost: t, run: () => c.round(spin) } : { label: 'Put down a chip', run: null }, t ? { label: 'Clear', run: () => { bets = {}; drawBets(); S.play('drop'); } } : null);
    }
    const put = (id, d) => {
      if (c.busy) return; S.unlock(); const n = Math.max(0, (bets[id] || 0) + d * c.price);
      if (d > 0 && total() + c.price > G.MGWallet.coins) return;
      if (n) bets[id] = n; else delete bets[id]; S.play('drop'); drawBets();
    };
    function spotFor(id, inside, cls) {
      const b = K.el('spot1 ' + cls, null, 'button'); b.append(inside, K.el('chip', '', 'span')); b.title = b.ariaLabel = NAME[id] || nameOf(id);
      b.onclick = () => put(id, 1); b.oncontextmenu = (e) => { e.preventDefault(); put(id, -1); }; spots[id] = b; return b;
    }
    const kind = (t) => { const s = K.el('', '<b>' + NAME[t] + '</b><i>×3</i>', 'span'); s.style.backgroundImage = 'url(img/' + t + '.webp)'; return s; };
    R.TYPES.forEach((t) => {
      board.append(spotFor(t, kind(t), 'kind ' + t));
      R.MOSJES[t].forEach((_, i) => board.append(spotFor(t + '-' + i, face(t + '-' + i), 'one')));
    });
    const zero = K.el('', '<b>Te Hard Gaan</b><i>×24</i>', 'span'); zero.style.backgroundImage = 'url(img/zero.webp)'; board.append(spotFor(R.ZERO, zero, 'kind zero'), past);
    const drawPast = () => past.replaceChildren(...seen.slice(0, 7).map((id) => { const f = face(id); f.style.boxShadow = '0 0 0 3px ' + COLOR[R.type(id)]; return f; }));
    const place = (w, b, r) => { cv.style.transform = 'rotate(' + w + 'rad)'; ball.style.transform = 'rotate(' + b + 'rad) translateY(' + -r + 'cqw)'; trail.forEach((g, i) => { g.style.transform = 'rotate(' + (b - speed * (i + 1)) + 'rad) translateY(' + -r + 'cqw)'; }); };
    place(0, 0, 45); drawPast();

    /* The ball runs against the wheel, slows, drops from the rim and bounces into pocket at. */
    function roll(at) {
      return new Promise((ok) => {
        const T = K.calm ? 300 : 5600, from = turned, drift = 2.6; let t = 0, before = performance.now(), pocket = -1;
        (function tick(now) {
          if (c.gone) return;
          t = Math.min(1, t + Math.max(0, now - before) * (c.quick ? 5 : 1) / T); before = now;
          const w = from + drift * (1 - Math.pow(1 - t, 2)), b = w + at * STEP - Math.PI * 2 * 9 * Math.pow(1 - t, 2.4);
          const q = Math.max(0, (t - 0.68) / 0.32), r = q ? 26 + 19 * Math.pow(1 - q, 3) * Math.abs(Math.cos(q * Math.PI * 2.5)) : 45;
          speed = 0.075 * Math.pow(1 - t, 1.4);
          place(w, b, r);
          const p = Math.round((b - w) / STEP); if (p !== pocket && t > 0.35) { pocket = p; S.play('tick', t); }
          if (t < 1) requestAnimationFrame(tick); else { turned = w % (Math.PI * 2); ok(); }
        })(before);
      });
    }
    async function spin() {
      const put = { ...bets }, cost = total();
      if (!c.pay(cost)) return;
      const at = R.spin(Math.random), id = R.WHEEL[at], got = R.pay(put, at);
      c.give(got); amount.classList.remove('on'); hub.replaceChildren(); board.classList.remove('done'); board.querySelectorAll('.win').forEach((b) => b.classList.remove('win'));
      S.play('whoosh'); await c.guard(roll(at)); S.play('stop', 2);
      hub.append(face(id), K.el('', nameOf(id), 'b')); hub.style.setProperty('--c', COLOR[R.type(id)]);
      seen.unshift(id); drawPast(); board.classList.add('done'); [spots[id], spots[R.type(id)]].forEach((b) => { if (b) { b.classList.add('win'); b.style.setProperty('--c', COLOR[R.type(id)]); } });
      await c.wait(350);
      if (got) await c.celebrate(got, amount); else await c.wait(300);
      board.classList.remove('done'); drawBets();
    }
    drawBets();
  }
  G.MG.add({ id: 'roulette', table: true, name: 'Roulette', line: '24 Mosjes on the wheel. Pick one, or a whole type.', scene: 'boel', back: 'boel', returns: 96, prizes, mount,
    how: 'Every click puts down one chip. Right click takes it off. The ball lands on one of 24 Mosjes, or on Te Hard Gaan, where only a chip on it wins.' });
})(window);
