/* Obby Reels on screen (rules: js/rules/reels.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.reels, S = G.MGSound, rng = Math.random;
  const anyCell = () => R.symbol(rng);
  const cell = (id) => { const d = K.pic(id, 'sym'); if (id === 'wild') d.append(K.el('wildtag', 'Wild', 'b')); return d; };
  /* Why you won, in words: "3 × Physical Energy, Lucky Cóin is wild". */
  const why = (grid, wins, two) => wins.map((w) => '3 × ' + K.NAMES[w.id]).concat(two ? '2 boosters, your bet back' : []).join(' + ') + (wins.some((w) => w.id !== 'wild' && w.line.some((i) => grid[i] === 'wild')) ? '. Lucky Cóin counts as any card' : '');

  function prizes(price) {
    const box = K.el('pays');
    [...R.SYMBOLS].filter((s) => s[2]).sort((a, b) => b[2] - a[2]).forEach(([id, , pay]) => {
      const row = K.el('pay'); row.title = K.NAMES[id];
      row.append(K.pic(id, 'mini'), K.el('', '×3', 'i'), K.el('', K.num(pay * price), 'b')); box.append(row);
    });
    const two = K.el('pay wide'); two.append(K.pic('booster', 'mini'), K.el('', '×2', 'i'), K.el('', K.num(R.TWO * price), 'b')); box.append(two);
    const b = K.el('pay wide'); b.append(K.pic('booster', 'mini'), K.el('', '×3', 'i'), K.el('', 'Pack', 'b')); box.append(b);
    return box;
  }

  function mount(stage, c) {
    const wrap = K.el('machine'), win = K.el('reels'), reels = [0, 1, 2].map(() => K.el('reel')), amount = K.el('amount'), note = K.el('note'), side = K.el('aside');
    const lines = K.el('lines');
    reels.forEach((r, i) => { const s = K.el('strip'); ['gambler', 'wild', 'kasteluck', 'ming', 'booster', 'redbull', 'physical', 'doner', 'creative'].slice(i * 3, i * 3 + 3).forEach((x) => s.append(cell(x))); r.append(s); });
    win.append(...reels, lines); wrap.append(win, amount, note); stage.append(wrap, side);
    const draw = () => side.replaceChildren(prizes(c.price)); draw(); c.repriced = draw;
    const at = (i) => reels[i % 3].firstChild.children[Math.floor(i / 3)];

    async function turn(grid) {
      let going = [];
      c.hurry = () => going.forEach((g) => g.hurry());
      S.play('whoosh');
      const boosters = (col) => [0, 3, 6].filter((r) => grid[r + col] === 'booster').length;
      const tease = boosters(0) + boosters(1) >= 2;                       // two boosters already: the last reel takes its time
      const stops = reels.map((r, col) => new Promise((ok) => {
        const ms = 750 + col * 330 + (col === 2 && tease ? 1300 : 0);
        going.push(K.spinStrip(r, [grid[col], grid[col + 3], grid[col + 6]], anyCell, cell, ms, () => {
          S.play('stop', col); if (col === 1 && tease) reels[2].classList.add('tease'); reels[col].classList.remove('tease'); ok();
        }));
      }));
      await c.guard(Promise.all(stops)); c.hurry = null;
    }
    function mark(wins) {
      const hot = new Set(wins.flatMap((w) => w.line));
      win.classList.toggle('won', hot.size > 0);
      hot.forEach((i) => at(i).classList.add('hot'));
      const pt = (i) => ((i % 3) * 100 + 50) + ',' + (Math.floor(i / 3) * 100 + 50);
      lines.innerHTML = '<svg viewBox="0 0 300 300" preserveAspectRatio="none">' + wins.map((w) => '<polyline points="' + w.line.map(pt).join(' ') + '"/>').join('') + '</svg>';
    }
    /* Three boosters: five cards face down, turn three. */
    function openPack(values, price) {
      return new Promise((ok) => {
        const over = K.el('pack', '<h2>Turn 3 cards</h2>'), row = K.el('fan'); let left = 3, sum = 0;
        const faces = ['wizard', 'binti', 'youri', 'tuk', 'alyssa'];
        const turnUp = (b, i) => { b.disabled = true; b.classList.add('up'); left--; sum += values[i] * price; S.play('flip'); if (values[i] >= 4) S.play('win', 2); };
        const cards = values.map((v, i) => {
          const b = K.el('flip', null, 'button'); b.setAttribute('aria-label', 'Card ' + (i + 1));
          const front = K.pic(faces[i], 'front'); front.append(K.el('', K.coin + K.num(v * price), 'b'));
          b.append(K.el('backside'), front);
          b.onclick = async () => {
            if (b.disabled || !left) return;
            turnUp(b, i);
            if (left) { over.firstChild.textContent = left === 1 ? 'Turn 1 more' : 'Turn ' + left + ' more'; return; }
            await c.wait(700); cards.forEach((x) => { if (!x.disabled) { x.disabled = true; x.classList.add('up', 'missed'); } });
            await c.wait(1300); over.remove(); ok(sum);
          };
          return b;
        });
        c.onLeave(() => { if (left) { cards.forEach((b, i) => { if (left && !b.disabled) turnUp(b, i); }); G.MGWallet.add(sum); } });
        row.append(...cards); over.append(row); stage.append(over);
        cards.forEach((x, i) => x.animate([{ transform: 'translateY(60vh) rotate(20deg)' }, { transform: 'none' }], { duration: 420, delay: i * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      });
    }
    async function spin() {
      const price = c.price;
      if (!c.pay(price)) return;
      const r = R.spin(rng);
      c.give(r.pay * price);
      note.textContent = ''; amount.classList.remove('on'); lines.innerHTML = ''; win.classList.remove('won');
      await turn(r.grid);
      if (r.pay) {
        mark(r.wins); if (r.two) { win.classList.add('won'); r.grid.forEach((s, i) => s === 'booster' && at(i).classList.add('hot')); }
        note.textContent = why(r.grid, r.wins, r.two); await c.celebrate(r.pay * price, amount); await c.wait(500);
        for (const id of r.cards) await c.card(id);
      }
      if (r.pack) {
        note.textContent = '3 boosters: open a pack'; r.grid.forEach((s, i) => s === 'booster' && at(i).classList.add('hot')); S.play('win', 3); await c.wait(1000);
        const got = await c.guard(openPack(r.pack, price));
        c.give(got); await c.celebrate(got, amount); await c.wait(300);
      }
    }
    c.bar({ label: 'Spin', get cost() { return c.price; }, run: () => c.round(spin) });
  }
  G.MG.add({ id: 'reels', name: 'Obby Reels', line: 'Three in a row pays. Three boosters open a pack.', scene: 'booster', back: 'booster', returns: 95, prizes, mount,
    how: 'Three the same on one of five lines pays. Lucky Cóin is wild: it counts as any card you need. Two boosters anywhere give your bet back, and three open a pack: turn three of the five cards. Three the same Mosje also gives you that card.' });
})(window);
