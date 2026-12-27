/* Mini games: the page around the games. The lobby, the top bar with your coins, the bottom bar with the price and the big button,
   the pop-ups. A game is { id, name, line, scene, at (which part of the tile's picture must show), back, verb, returns, mount(stage, ctx), prizes(price) } in MG.games. */
(function (G) {
  'use strict';
  const K = G.MGKit, W = G.MGWallet, S = G.MGSound, $ = (id) => document.getElementById(id);
  const PRICES = [20, 60, 100, 200, 500, 1000];
  const MG = G.MG = { games: [], add(g) { MG.games.push(g); } };
  let live = null, shown = W.coins;

  /* ---- Your coins ---- */
  function showCoins(ms) { K.count($('coins'), shown, W.coins, ms || 500); shown = W.coins; }
  $('refill').onclick = () => { W.add(W.START); showCoins(); if (live) live.redraw(); };

  /* ---- Pop-ups ---- */
  function pop(node, cls) {
    const box = K.el('pop ' + (cls || '')); box.append(node);
    const close = K.el('btn', 'Close', 'button'); close.onclick = () => $('pops').replaceChildren(); box.append(close);
    const dim = K.el('dim'); dim.append(box); dim.onclick = (e) => { if (e.target === dim) close.onclick(); };
    $('pops').replaceChildren(dim); close.focus({ preventScroll: true });
  }
  function howTo() {
    const g = live.game, body = K.el('how');
    body.append(K.el('', K.NAMES[g.name] || g.name, 'h2'), K.el('', g.how, 'p'), g.prizes(W.price), K.el('faint', typeof g.returns === 'string' ? g.returns : 'Gives back about ' + g.returns + ' of every 100 coins.', 'p'));
    pop(body);
  }
  function won() {
    const ids = Object.keys(W.cards), body = K.el('how');
    body.append(K.el('', ids.length ? 'Cards you won' : 'No cards yet', 'h2'));
    if (!ids.length) body.append(K.el('', 'Some games also give a Mosje card. It lands here.', 'p'));
    const grid = K.el('won-grid');
    ids.forEach((id) => { const f = K.el('won'); f.append(K.pic(id, 'card'), K.el('', K.NAMES[id] + (W.cards[id] > 1 ? ' ×' + W.cards[id] : ''), 'span')); grid.append(f); });
    body.append(grid); pop(body, 'wide');
  }

  /* ---- What a game gets ---- */
  function context(game) {
    const dead = new Promise(() => {}), leave = [];
    const c = {
      game, busy: false, quick: false, gone: false, main: null, side: null, fixed: false,
      get price() { return W.price; },
      wait: (ms) => new Promise((ok) => setTimeout(() => ok(c.gone ? dead : undefined), K.calm ? Math.min(ms, 250) : c.quick ? ms * 0.3 : ms)),
      guard: (p) => p.then((v) => (c.gone ? dead : v)),
      onLeave: (fn) => leave.push(fn),
      /* Pay the price; false when you can't. */
      pay(n) { if (W.coins < n) return false; W.add(-n); showCoins(250); return true; },
      /* Coins are yours at once; the counter follows when the game says so. */
      give(n) { W.add(n); },
      collect(from, coins) { if (from && coins > 0) G.MGRain.burst(from, $('coins').parentNode, 3 + Math.ceil(Math.log2(1 + coins / W.price * 4) * 4)); setTimeout(() => showCoins(700), from ? 350 : 0); },
      /* The amount under the machine; a big one gets the whole screen. */
      async celebrate(coins, node) {
        const x = coins / W.price, tier = x >= 25 ? 4 : x >= 8 ? 3 : x >= 2.5 ? 2 : 1;
        node.innerHTML = K.coin + '<b></b>'; node.classList.add('on'); K.count(node.lastChild, 0, coins, 350 + tier * 250);
        S.play(x >= 1 ? 'win' : 'coin', x >= 1 ? tier : 0);
        c.collect(node, coins);
        if (tier < 3) return;
        const big = K.el('big', '<small>' + (tier === 4 ? 'Huge win' : 'Big win') + '</small><b></b>');
        $('over').replaceChildren(big); K.count(big.lastChild, 0, coins, 1300); G.MGRain.rain(tier === 4 ? 150 : 60);
        await c.wait(tier === 4 ? 3000 : 2000); $('over').replaceChildren();
      },
      async card(id) {
        W.addCard(id); drawCards();
        const box = K.el('gotcard'); box.append(K.pic(id, 'card'), K.el('', K.NAMES[id], 'b'));
        $('over').replaceChildren(box); S.play('flip'); await c.wait(1500); $('over').replaceChildren();
      },
      bar(main, side, fixed) { c.main = main; c.side = side || null; c.fixed = !!fixed; c.redraw(); },
      redraw() {
        if (live !== c) return;
        const m = c.main || {}, cost = m.cost || 0, poor = !c.busy && W.coins < cost;
        $('go').innerHTML = poor ? 'Not enough coins' : m.label + (cost ? ' <span>' + K.coin + K.num(cost) + '</span>' : '');
        $('go').disabled = !c.busy && (poor || !m.run); $('go').hidden = !m.label;
        const extra = [].concat(c.side || []); $('side').hidden = !extra.length;
        $('side').replaceChildren(...extra.map((s) => { const b = K.el('btn l', s.label, 'button'); b.disabled = c.busy || !!s.off; b.onclick = () => { S.unlock(); if (!c.busy) s.run(); }; return b; }));
        $('price').hidden = c.fixed; $('price-n').textContent = K.num(W.price);
        const i = PRICES.indexOf(W.price); $('less').disabled = c.busy || i <= 0; $('more').disabled = c.busy || i >= PRICES.length - 1;
        $('refill').hidden = W.coins >= PRICES[0] || c.busy || c.fixed;
        if (!$('refill').hidden) { $('go').hidden = true; $('price').hidden = true; }
      },
      /* Run one round: the button turns into "faster" while it plays. */
      async round(play) {
        c.busy = true; c.quick = false; const was = c.main;
        const playing = c.main = { label: was.label, run: null }; c.redraw();
        await play();
        c.busy = false; c.quick = false; if (c.main === playing) c.main = was; showCoins(); c.redraw();
        if (held) setTimeout(() => held && press(), 120);
      },
      close() { c.gone = true; leave.forEach((f) => f()); }
    };
    return c;
  }

  /* ---- The bottom bar ---- */
  let held = false;
  function press() { S.unlock(); if (!live) return; if (live.busy) { live.quick = true; if (live.hurry) live.hurry(); return; } if (!$('go').disabled && !$('go').hidden) live.main.run(); }
  $('go').onclick = press;
  /* Your coins, top right: start over. Cards you won stay. */
  $('wallet').onclick = () => {
    const box = K.el('rules'), again = K.el('btn main', 'Reset to ' + K.num(W.START), 'button');
    again.onclick = () => { W.reset(); showCoins(); S.play('coin'); $('pops').replaceChildren(); if (live) live.redraw(); };
    box.append(K.el('', 'Practice coins', 'h2'), again); pop(box);
  };
  const move = (d) => { const i = PRICES.indexOf(W.price) + d; if (!PRICES[i] || live.busy) return; W.price = PRICES[i]; S.unlock(); S.play('drop'); live.redraw(); if (live.repriced) live.repriced(); };
  $('less').onclick = () => move(-1); $('more').onclick = () => move(1);
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !live || $('pops').children.length || (e.target.closest && e.target.closest('button') && e.target.id !== 'go')) return;
    e.preventDefault(); if (e.repeat) { if (!held) { held = true; if (!live.busy) press(); } return; } press();
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space') { held = false; if (e.target.id === 'go') e.preventDefault(); } });

  /* ---- Lobby and routes (the name after # in the address) ---- */
  const drawCards = () => { const n = Object.values(W.cards).reduce((a, b) => a + b, 0); $('cards').textContent = n ? 'Cards ' + n : 'Cards'; };
  const FRONT = ['schuif', 'hoger', 'blackjack', 'roulette'];   // Gandalf's favourites, last one first
  /* With a mouse a tile leans towards it and its Wavey foil lights up there, as the cards in the game do. */
  function tilt(a) {
    if (K.calm || !G.matchMedia('(hover: hover)').matches) return;
    a.onpointermove = (e) => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; a.style.setProperty('--rx', (0.5 - y) * 9 + 'deg'); a.style.setProperty('--ry', (x - 0.5) * 9 + 'deg'); a.style.setProperty('--mx', x * 100 + '%'); a.style.setProperty('--my', y * 100 + '%'); };
    a.onpointerleave = () => ['--rx', '--ry'].forEach((v) => a.style.setProperty(v, '0deg'));
  }
  function lobby(stage) {
    const row = K.el('lobby'), rows = [K.el('shelf'), K.el('shelf')]; row.append(...rows);
    [...MG.games].sort((a, b) => FRONT.indexOf(b.id) - FRONT.indexOf(a.id)).forEach((g) => {
      const a = K.el('tile', '<span class="art" style="background-image:url(img/scene-' + g.scene + '.webp)' + (g.at ? ';background-position:' + g.at : '') + '"></span><span class="wv foil"></span><span class="wv"></span><span class="wv lit"></span><span class="tx"><b>' + g.name + '</b><i>' + g.line + '</i></span>', 'a');
      a.href = '#' + g.id; tilt(a); rows[FRONT.includes(g.id) ? 0 : 1].append(a);
    });
    stage.append(row);
  }
  function route() {
    if (live) { live.close(); live = null; }
    held = false; $('over').replaceChildren(); $('pops').replaceChildren();
    const g = MG.games.find((x) => '#' + x.id === location.hash), stage = $('stage');
    stage.replaceChildren(); stage.className = g ? 'in-' + g.id : 'in-lobby';
    document.body.classList.toggle('playing', !!g); document.body.classList.toggle('in-lobby-page', !g);
    if (location.hash === '#home') G.MGDoor.open(() => { location.hash = 'games'; }); else if (location.hash !== '#games') G.MGDoor.close();
    $('back').style.backgroundImage = g ? 'url(img/back-' + g.back + '.webp)' : 'none';
    $('title').textContent = g ? g.name : 'ObbyCasino';
    showCoins();
    if (!g) return lobby(stage);
    live = context(g); g.mount(stage, live); live.redraw();
  }
  /* From a game to the lobby, from the lobby up to Home, where Daggoe is. */
  $('home').onclick = () => { location.hash = live ? 'games' : 'home'; };
  $('info').onclick = howTo; $('cards').onclick = won;
  const drawSound = () => { $('sound').setAttribute('aria-pressed', W.sound); $('sound').setAttribute('aria-label', W.sound ? 'Sound on' : 'Sound off'); };
  $('sound').onclick = () => { W.sound = !W.sound; drawSound(); S.unlock(); S.play('coin'); };
  addEventListener('hashchange', route);
  MG.start = () => { if (!location.hash && !G.MGDoor.seen()) history.replaceState(null, '', '#home'); drawCards(); drawSound(); route(); };
  MG.live = () => live;
})(window);
