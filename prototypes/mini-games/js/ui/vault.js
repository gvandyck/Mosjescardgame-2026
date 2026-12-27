/* De Kluis on screen (rules: js/rules/vault.js). The run is rolled at once; this plays it back. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.vault, S = G.MGSound, MOSJES = ['ming', 'wizard', 'binti', 'jeffrey', 'tuk', 'youri', 'alyssa', 'cless'];

  function prizes(price) {
    const box = K.el('rules');
    [['wild', 'Doubles everything on the board'], ['ming', 'A Mosje card for you'], ['booster', 'All 15 full: ' + K.num(R.JACKPOT * price) + ' extra']].forEach(([id, t]) => {
      const row = K.el('rule'); row.append(K.pic(id, 'mini'), K.el('', t, 'span')); box.append(row);
    });
    return box;
  }
  function mount(stage, c) {
    const wrap = K.el('machine'), top = K.el('vtop'), grid = K.el('vault'), amount = K.el('amount');
    const pips = K.el('pips', '<i></i><i></i><i></i>'), jack = K.el('jack');
    top.append(pips, jack); wrap.append(top, grid, amount); stage.append(wrap);
    const cells = Array.from({ length: R.CELLS }, () => { const d = K.el('spot'); grid.append(d); return d; });
    const drawJack = () => { jack.innerHTML = '<span>Full vault</span>' + K.coin + '<b>' + K.num(R.JACKPOT * c.price) + '</b>'; };
    const left = (n) => [...pips.children].forEach((p, i) => p.classList.toggle('on', i < n));
    drawJack(); c.repriced = drawJack; left(0);

    function put(d, t, price) {
      d.className = 'spot'; d.replaceChildren();
      if (t.kind === 'coin') d.append(K.el('disc' + (t.value >= 1 ? ' fat' : ''), '<b>' + K.num(t.value * price) + '</b>'));
      else { d.append(K.pic(t.kind === 'double' ? 'wild' : t.id, 'sym'), K.el('tag', t.kind === 'double' ? '×2' : K.num(t.value * price), 'b')); }
      d.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: K.calm ? 1 : 320, easing: 'ease-out' });
    }
    async function run() {
      const price = c.price;
      if (!c.pay(price)) return;
      const r = R.run(Math.random), held = Array(R.CELLS).fill(null), ids = [];
      c.give(r.pay * price);
      cells.forEach((d) => { d.className = 'spot'; d.replaceChildren(); });
      amount.classList.remove('on'); left(R.RESPINS); let filled = 0;
      for (const [n, step] of r.steps.entries()) {
        const free = cells.filter((_, i) => !held[i]), close = R.CELLS - filled <= 3;
        if (n) { left(step.landed.length ? r.steps[n - 1].left - 1 : step.left); free.forEach((d) => d.classList.add('spin')); S.play('whoosh'); await c.wait(close ? 1300 : 620); }
        free.forEach((d) => d.classList.remove('spin'));
        for (const t of step.landed) {
          if (t.kind === 'card') { t.id = K.pickOne(MOSJES); ids.push(t.id); }
          held[t.at] = { ...t }; put(cells[t.at], t, price); S.play('pop', filled++); await c.wait(n ? 190 : 130);
        }
        for (const t of step.landed.filter((x) => x.kind === 'double')) {
          await c.wait(250); S.play('win', 2); cells[t.at].classList.add('hot');
          held.forEach((h, i) => {
            if (!h || h.kind === 'double') return;
            h.value *= 2; const b = cells[i].querySelector('b'); K.count(b, h.value * price / 2, h.value * price, 450);
            cells[i].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 420 });
          });
          await c.wait(650);
        }
        if (step.landed.length && n) { left(step.left); await c.wait(160); }
      }
      left(0); await c.wait(300);
      if (r.full) { grid.classList.add('open'); jack.classList.add('hot'); }
      await c.celebrate(r.pay * price, amount);
      grid.classList.remove('open'); jack.classList.remove('hot');
      for (const id of ids) await c.card(id);
    }
    c.bar({ label: 'Open', get cost() { return c.price; }, run: () => c.round(run) });
  }
  G.MG.add({ id: 'kluis', name: 'De Kluis', line: 'Coins stick. Every new one gives you three more tries.', scene: 'kluis', back: 'kluis', returns: 96, prizes, mount,
    how: 'You start with four. Coins that land stay, and each new one sets you back to three tries. You get everything on the board.' });
})(window);
