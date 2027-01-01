/* De Schuif: a coin pusher. Coins and cards lie flat on a deck; a sliding block pushes them. What falls off the front is yours,
   what falls off the open sides near the edge is gone. Nothing here is rolled except what drops in for free: it is real pushing.
   Units: the deck is W wide and D deep; y = 0 is the back wall. Amounts are times the price of one coin. */
(function (G) {
  'use strict';
  const R = G.MGR;
  const W = 100, D = 118, COIN = 5.4, CARD = [8, 11.5];      // coin radius; half a card
  const BACK = 14, FRONT = 36, DROP_Y = 29, SPEED = 0.026;   // where the block moves, where a coin lands, how fast (per step)
  const WALL = 90;                                           // side walls stop here; past it things can fall off the side
  const EXTRA_EVERY = 21;                                    // every so many coins something extra drops in
  const EXTRAS = [['card', 55], ['big', 45]];
  /* Gandalf, 27 Dec 2026: cards and big coins pay 50% more (were 5 and 4). Gandalf, 1 Jan 2027, more luck: the side walls
     are longer (were 84), so a quarter less falls off the side. Something extra comes every 21 coins (was 16), or the machine would give
     back more than it takes. */
  const VALUE = { coin: 1, big: 6, card: 7.5 };
  const CARDS = ['gambler', 'kasteluck', 'wizard', 'ming', 'binti', 'jeffrey', 'tuk', 'youri', 'cless', 'alyssa'];
  const radius = (b) => (b.kind === 'big' ? COIN * 1.35 : COIN);

  function body(kind, x, y, rng) {
    return { kind, x, y, a: rng() * 0.8 - 0.4, card: kind === 'card' ? CARDS[Math.floor(rng() * CARDS.length)] : null, top: false };
  }
  /* A full deck to start with. */
  function create(rng) {
    const s = { t: 0, front: BACK, bodies: [], drops: 0 };
    for (let y = FRONT + 6, odd = 0; y < D - 4; y += 9.6, odd ^= 1)
      for (let x = 8 + odd * 5.5; x < W - 5; x += 11.4) if (rng() < 0.9) s.bodies.push(body('coin', x + rng() * 2 - 1, y + rng() * 2 - 1, rng));
    [[24, 62], [70, 74], [47, 92]].forEach(([x, y]) => {
      s.bodies = s.bodies.filter((b) => Math.hypot(b.x - x, b.y - y) > 14);
      s.bodies.push(body('card', x, y, rng));
    });
    for (let i = 0; i < 400; i++) step(s);
    return s;
  }
  function add(s, kind, x, rng) {
    const m = kind === 'card' ? 14 : 7;
    const b = body(kind, Math.min(W - m, Math.max(m, x)), DROP_Y + rng() * 2 - 1, rng);
    b.top = true; s.bodies.push(b);
    return b;
  }
  /* Your coin, and now and then something extra. Returns what came in. */
  function drop(s, x, rng) {
    const out = [add(s, 'coin', x + rng() * 1.6 - 0.8, rng)];
    if (++s.drops % EXTRA_EVERY === 0) out.push(add(s, R.pick(EXTRAS, rng), 16 + rng() * (W - 32), rng));
    return out;
  }

  /* Three circles stand in for a card when it meets another card. */
  const discs = (b) => (b.kind !== 'card' ? [[b.x, b.y, radius(b)]]
    : [-4, 0, 4].map((o) => [b.x - Math.sin(b.a) * o, b.y + Math.cos(b.a) * o, CARD[0]]));
  /* Push a card at a point: it slides, and turns when it is pushed off its middle. */
  function shove(b, px, py, dx, dy) {
    const turn = ((px - b.x) * dy - (py - b.y) * dx) / 220;
    b.x += dx; b.y += dy; b.a += Math.max(-0.03, Math.min(0.03, turn));
  }
  function apart(a, b) {
    if (a.kind === 'card' && b.kind === 'card') {
      for (const [x, y, r] of discs(a)) for (const [X, Y, Q] of discs(b)) {
        const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) || 0.01, over = r + Q - d;
        if (over > 0) { const k = over * 0.25 / d; shove(a, x, y, -dx * k, -dy * k); shove(b, X, Y, dx * k, dy * k); }
      }
      return;
    }
    if (a.kind === 'card') { const t = a; a = b; b = t; }
    if (b.kind !== 'card') {
      const dx = b.x - a.x, dy = b.y - a.y, r = radius(a) + radius(b);
      if (Math.abs(dx) > r || Math.abs(dy) > r) return;
      const d = Math.hypot(dx, dy) || 0.01, over = r - d;
      if (over > 0) { const k = over * 0.5 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
      return;
    }
    const c = Math.cos(b.a), n = Math.sin(b.a), rx = a.x - b.x, ry = a.y - b.y;
    if (Math.abs(rx) > 22 || Math.abs(ry) > 22) return;
    const lx = rx * c + ry * n, ly = -rx * n + ry * c;                        // the coin seen from the card
    const qx = Math.max(-CARD[0], Math.min(CARD[0], lx)), qy = Math.max(-CARD[1], Math.min(CARD[1], ly));
    let ux = lx - qx, uy = ly - qy, d = Math.hypot(ux, uy), over = radius(a) - d;
    if (d < 0.001) { const ex = CARD[0] - Math.abs(lx), ey = CARD[1] - Math.abs(ly); ux = ex < ey ? Math.sign(lx) || 1 : 0; uy = ex < ey ? 0 : Math.sign(ly) || 1; d = 1; over = radius(a) + Math.min(ex, ey); }
    if (over <= 0) return;
    ux /= d; uy /= d;
    const wx = (ux * c - uy * n) * over, wy = (ux * n + uy * c) * over;
    a.x += wx * 0.6; a.y += wy * 0.6;
    shove(b, b.x + qx * c - qy * n, b.y + qx * n + qy * c, -wx * 0.4, -wy * 0.4);
  }
  function walls(b, front) {
    const r = b.kind === 'card' ? CARD[0] + 1 : radius(b), back = b.kind === 'card' ? CARD[0] + 2 : radius(b);
    if (b.y < front + back) b.y = front + back;
    if (b.y < WALL) b.x = Math.max(r, Math.min(W - r, b.x));
  }
  /* One step of 1/60 s. Returns what fell: [{ body, won }]. */
  function step(s) {
    s.t++;
    s.front = BACK + (FRONT - BACK) * (0.5 - 0.5 * Math.cos(s.t * SPEED));
    const deck = [];
    for (const b of s.bodies) { if (b.top && s.front < b.y - 1) b.top = false; if (!b.top) deck.push(b); }
    for (let i = 0; i < 5; i++) {
      for (let p = 0; p < deck.length; p++) for (let q = p + 1; q < deck.length; q++) apart(deck[p], deck[q]);
      for (const b of deck) walls(b, s.front);
    }
    const fell = [];
    for (const b of deck) if (b.y > D) fell.push({ body: b, won: true }); else if (b.x < 0 || b.x > W) fell.push({ body: b, won: false });
    if (fell.length) s.bodies = s.bodies.filter((b) => !fell.some((f) => f.body === b));
    return fell;
  }
  R.pusher = { W, D, COIN, CARD, BACK, FRONT, DROP_Y, WALL, VALUE, radius, create, drop, step };
})(typeof window === 'undefined' ? globalThis : window);
