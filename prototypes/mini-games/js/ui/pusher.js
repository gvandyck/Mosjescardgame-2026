/* De Schuif on screen: a canvas over the pushing in js/rules/pusher.js. Tap or click to drop a coin there; hold to keep dropping. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.pusher, S = G.MGSound, rng = Math.random, Z = 150;
  const decks = {};                                            // one machine per price, so a coin is always worth what it cost
  const img = {}; const art = (id) => { if (!img[id]) { img[id] = new Image(); img[id].src = 'img/' + id + '.webp'; } return img[id]; };

  function prizes(price) {
    const box = K.el('rules');
    [[K.el('mini coinbox', K.coin), 'A coin', 'coin'], [K.el('mini coinbox big1', K.coin), 'A big coin', 'big'], [K.pic('kasteluck', 'mini'), 'A Mosje card, and it is yours', 'card']].forEach(([p, t, k]) => {
      const row = K.el('rule'); row.append(p, K.el('', t, 'span'), K.el('', K.num(R.VALUE[k] * price), 'b')); box.append(row);
    });
    return box;
  }
  function mount(stage, c) {
    const cv = K.el('schuif', null, 'canvas'), x = cv.getContext('2d'), amount = K.el('amount'); stage.append(cv, amount);
    let w, h, s1, yf, hor, deck, aim = 50, holding = false, last = 0, falling = [], tally = 0, tallyT = 0, frame = 0, before = performance.now(), acc = 0;
    const load = () => { deck = decks[c.price] = decks[c.price] || R.create(rng); };
    load(); c.repriced = load;
    const fit = () => {
      const r = stage.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
      s1 = Math.min(w * 0.96, h * 1.02) / R.W; yf = h * 0.8; hor = yf - Math.min(h * 1.28, s1 * 190);
    };
    const watch = new ResizeObserver(fit); watch.observe(stage); fit();
    /* Deck to screen. up = height above the deck. */
    const k = (y) => 1 / (1 + (R.D - y) / Z);
    const P = (px, y, up) => { const q = k(y); return [w / 2 + (px - R.W / 2) * s1 * q, hor + (yf - hor) * q - (up || 0) * s1 * q]; };
    const flat = (y) => (yf - hor) * k(y) / (Z * s1);          // how flat a circle looks there
    const quad = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); };

    function disc(cx, cy, r, f, big) {
      const e = (dy, rr, fill) => { x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy + dy, rr, rr * f, 0, 0, 7); x.fill(); };
      const t = r * 0.24;
      e(t + r * 0.12, r * 1.05, 'rgba(0,0,0,.38)'); e(t, r, big ? '#a8671d' : '#b98427'); e(t * 0.5, r, big ? '#c07b25' : '#cf9a35'); e(0, r, big ? '#ffb84d' : '#ffd36e');
      x.strokeStyle = 'rgba(13,11,20,.32)'; x.lineWidth = r * 0.16; x.beginPath(); x.ellipse(cx, cy, r * 0.62, r * 0.62 * f, 0, 0, 7); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = r * 0.07; x.beginPath(); x.ellipse(cx, cy, r * 0.9, r * 0.9 * f, 0, 3.5, 5.1); x.stroke();
    }
    function card(b, up) {
      const co = Math.cos(b.a), si = Math.sin(b.a), at = (u, v, z) => P(b.x + u * co - v * si, b.y + u * si + v * co, z);
      const [cw, ch] = R.CARD;
      quad([at(-cw, -ch, up - 0.6), at(cw, -ch, up - 0.6), at(cw, ch, up - 0.6), at(-cw, ch, up - 0.6)], 'rgba(0,0,0,.45)');
      quad([at(-cw, -ch, up + 0.7), at(cw, -ch, up + 0.7), at(cw, ch, up + 0.7), at(-cw, ch, up + 0.7)], '#050505');
      const im = art(b.card); if (!im.complete || !im.naturalWidth) return;
      /* Strips from top to bottom follow the perspective. */
      const n = 6, iw = cw * 0.93, ih = ch * 0.95;
      for (let i = 0; i < n; i++) {
        const v0 = -ih + 2 * ih * i / n, v1 = v0 + 2 * ih / n, a = at(-iw, v0, up + 0.8), r = at(iw, v0, up + 0.8), d = at(-iw, v1, up + 0.8), sh = im.naturalHeight / n;
        x.save(); x.transform((r[0] - a[0]) / im.naturalWidth, (r[1] - a[1]) / im.naturalWidth, (d[0] - a[0]) / sh, (d[1] - a[1]) / sh, a[0], a[1]);
        x.drawImage(im, 0, sh * i, im.naturalWidth, sh, 0, 0, im.naturalWidth, sh * 1.03); x.restore();
      }
    }
    const thing = (b, up) => { if (b.kind === 'card') return card(b, up); const [cx, cy] = P(b.x, b.y, up); disc(cx, cy, R.radius(b) * s1 * k(b.y), flat(b.y), b.kind === 'big'); };

    function draw(t) {
      x.clearRect(0, 0, w, h);
      const back = P(0, 0)[1], wall = back - s1 * 26, scene = art('scene-arcade'), L = P(0, 0)[0], Rt = P(R.W, 0)[0];
      if (scene.naturalWidth) { const sw = scene.naturalWidth, sh = Math.min(scene.naturalHeight, sw * (back - wall) / (Rt - L)); x.globalAlpha = 0.85; x.drawImage(scene, 0, 0, sw, sh, L, wall, Rt - L, back - wall); x.globalAlpha = 1; }
      const g = x.createLinearGradient(0, back, 0, yf); g.addColorStop(0, '#17132a'); g.addColorStop(1, '#2b2350');
      quad([P(0, 0), P(R.W, 0), P(R.W, R.D), P(0, R.D)], g);
      /* Side walls, up to where they stop. */
      quad([P(0, 0), P(0, R.WALL), P(0, R.WALL, 9), P(0, 0, 9)], '#0b0912'); quad([P(R.W, 0), P(R.W, R.WALL), P(R.W, R.WALL, 9), P(R.W, 0, 9)], '#0b0912');
      quad([P(-2.5, 0, 9), P(0, 0, 9), P(0, R.WALL, 9), P(-2.5, R.WALL, 9)], '#4a4270'); quad([P(R.W, 0, 9), P(R.W + 2.5, 0, 9), P(R.W + 2.5, R.WALL, 9), P(R.W, R.WALL, 9)], '#4a4270');
      /* The front of the deck. */
      const lip = x.createLinearGradient(0, yf, 0, yf + s1 * 7); lip.addColorStop(0, '#5a4f8c'); lip.addColorStop(1, '#221b3f');
      const lipIt = () => quad([P(0, R.D), P(R.W, R.D), [P(R.W, R.D)[0], yf + s1 * 6], [P(0, R.D)[0], yf + s1 * 6]], lip);
      lipIt();
      /* What lies in front of the block, then the block, then what lies on it. */
      deck.bodies.filter((b) => !b.top).sort((a, b) => a.y - b.y).forEach((b) => thing(b, 0));
      const H = 5, fr = deck.front, top = x.createLinearGradient(0, P(0, 0, H)[1], 0, P(0, fr, H)[1]); top.addColorStop(0, '#5d5684'); top.addColorStop(1, '#8b83b8');
      quad([P(0, 0, H), P(R.W, 0, H), P(R.W, fr, H), P(0, fr, H)], top); quad([P(0, fr, H), P(R.W, fr, H), P(R.W, fr), P(0, fr)], '#3b3460');
      deck.bodies.filter((b) => b.top).forEach((b) => { b.fly = Math.max(0, (b.fly == null ? 24 : b.fly) - 2); thing(b, H + b.fly); });
      /* Falling off the edge. */
      falling = falling.filter((f) => t - f.t < 620);
      falling.forEach((f) => {
        const q = (t - f.t) / 620, b = f.body, up = 6 * q - 95 * q * q;
        x.globalAlpha = f.won ? Math.min(1, 2.6 - 2.6 * q) : 1 - q;
        if (f.won) thing({ ...b, y: R.D + 3 + q * 5, a: (b.a || 0) + q * 2 }, up); else thing({ ...b, x: b.x + Math.sign(b.x - 50) * (4 + q * 6) }, up * 0.6);
        x.globalAlpha = 1;
      });
      /* Where your coin will land. */
      if (!c.gone) { x.globalAlpha = 0.75; const [ax, ay] = P(aim, R.DROP_Y, 27); disc(ax, ay, R.COIN * s1 * k(R.DROP_Y), 0.9, false); x.globalAlpha = 1; }
    }
    function drop(now) {
      if (now - last < 210) return;
      if (!c.pay(c.price)) { holding = false; c.redraw(); return; }
      last = now; S.play('drop'); R.drop(deck, aim, rng); c.redraw();
    }
    function fell(list, t) {
      let got = 0;
      for (const f of list) {
        falling.push({ ...f, t });
        if (!f.won) continue;
        got += R.VALUE[f.body.kind] * c.price;
        if (f.body.card) { G.MGWallet.addCard(f.body.card); const n = document.getElementById('cards'); n.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], 400); n.textContent = 'Cards ' + Object.values(G.MGWallet.cards).reduce((a, b) => a + b, 0); S.play('win', 2); }
      }
      if (!got) return;
      c.give(got); if (t - tallyT > 2200) tally = 0;
      tally += got; tallyT = t; S.play('coin', Math.min(10, tally / c.price));
      amount.innerHTML = K.coin + '<b>' + K.num(tally) + '</b>'; amount.classList.add('on'); c.collect(amount, got); c.redraw();
    }
    function loop(t) {
      if (c.gone) return;
      acc = Math.min(80, acc + t - before); before = t;
      while (acc >= 1000 / 60) { acc -= 1000 / 60; fell(R.step(deck), t); }
      if (holding) drop(t);
      if (tallyT && t - tallyT > 2200) amount.classList.remove('on');
      draw(t); frame = requestAnimationFrame(loop);
    }
    const point = (e) => { const r = cv.getBoundingClientRect(); aim = Math.max(7, Math.min(R.W - 7, R.W / 2 + (e.clientX - r.left - w / 2) / (s1 * k(R.DROP_Y)))); };
    cv.onpointermove = point;
    cv.onpointerdown = (e) => { point(e); cv.setPointerCapture(e.pointerId); S.unlock(); holding = true; };
    cv.onpointerup = cv.onpointercancel = () => { holding = false; };
    cv.oncontextmenu = (e) => e.preventDefault();
    c.onLeave(() => { cancelAnimationFrame(frame); watch.disconnect(); });
    c.bar({ label: 'Drop', get cost() { return c.price; }, run: () => drop(performance.now()) });
    frame = requestAnimationFrame(loop);
  }
  G.MG.add({ id: 'schuif', name: 'De Schuif', line: 'Drop coins. Push coins and cards over the edge.', scene: 'arcade', back: 'arcade', returns: 95, prizes, mount,
    how: 'Point where your coin should land and tap, or hold to keep dropping. What falls off the front is yours. What slips off the sides near the edge is gone.' });
})(window);
