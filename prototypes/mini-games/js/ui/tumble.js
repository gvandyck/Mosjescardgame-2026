/* Tumble on screen (rules: js/rules/tumble.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.tumble, S = G.MGSound;

  function prizes(price) {
    const t = K.el('ttable'); t.append(K.el('', ''), K.el('', '8+', 'i'), K.el('', '10+', 'i'), K.el('', '12+', 'i'));
    [...R.SYMBOLS].reverse().forEach(([id, , a, b, d]) => { const p = K.pic(id, 'mini'); p.title = K.NAMES[id]; t.append(p, ...[a, b, d].map((x) => K.el('', K.num(x * price), 'b'))); });
    return t;
  }
  function mount(stage, c) {
    const wrap = K.el('machine'), steps = K.el('steps'), grid = K.el('tumble'), amount = K.el('amount'), note = K.el('note'), side = K.el('aside');
    R.STEPS.forEach((s) => steps.append(K.el('', '×' + s, 'b')));
    wrap.append(steps, grid, amount, note); stage.append(wrap, side);
    const draw = () => side.replaceChildren(prizes(c.price)); draw(); c.repriced = draw;
    const lit = (n) => [...steps.children].forEach((b, i) => b.classList.toggle('on', i === Math.min(n, R.STEPS.length - 1)));
    let cells = [];
    /* Lay out a grid; from[i] says which row each card falls from. */
    function lay(ids, from, all) {
      cells = ids.map((id) => K.pic(id, 'sym')); grid.replaceChildren(...cells); let longest = 0;
      cells.forEach((d, i) => {
        const col = i % R.COLS, row = Math.floor(i / R.COLS), rows = all ? R.ROWS + 1 : row - from[i];
        if (!rows) return;
        const ms = 200 + rows * 55, delay = all ? col * 45 + (R.ROWS - 1 - row) * 35 : col * 14; longest = Math.max(longest, ms + delay);
        d.animate([{ transform: 'translateY(calc(' + -rows * 100 + '% - ' + rows * 6 + 'px))' }, { transform: 'translateY(3%)', offset: 0.85 }, { transform: 'none' }],
          { duration: K.calm ? 1 : c.quick ? ms * 0.5 : ms, delay: K.calm || c.quick ? 0 : delay, easing: 'cubic-bezier(.45,.05,.75,.9)', fill: 'backwards' });
      });
      return longest;
    }
    async function spin() {
      const price = c.price;
      if (!c.pay(price)) return;
      const r = R.spin(Math.random); let sum = 0;
      c.give(r.pay * price); amount.classList.remove('on'); note.textContent = ''; grid.classList.remove('won'); lit(0);
      grid.classList.add('out'); S.play('whoosh'); await c.wait(220); grid.classList.remove('out');
      for (const [n, s] of r.steps.entries()) {
        await c.wait(lay(s.grid, s.from, n === 0) + 60); S.play('stop', n);
        if (!s.hits.length) break;
        lit(n); await c.wait(120);
        grid.classList.add('won'); s.hits.forEach((h) => h.cells.forEach((i) => cells[i].classList.add('hot')));
        note.textContent = s.hits.map((h) => h.cells.length + ' × ' + K.NAMES[h.id]).join(' + ') + (n ? '. Win ' + (n + 1) + ' in a row: ×' + s.mult : '');
        S.play('pop', n * 2); sum += s.pay * price;
        amount.innerHTML = K.coin + '<b></b>'; amount.classList.add('on'); K.count(amount.lastChild, sum - s.pay * price, sum, 400);
        await c.wait(620);
        s.hits.forEach((h) => h.cells.forEach((i) => cells[i].classList.add('gone'))); await c.wait(200); grid.classList.remove('won');
      }
      if (sum) await c.celebrate(sum, amount);
      await c.wait(150);
    }
    lay(Array.from({ length: R.COLS * R.ROWS }, () => R.symbol(Math.random)), null, true); lit(0);
    c.bar({ label: 'Drop', get cost() { return c.price; }, run: () => c.round(spin) });
  }
  G.MG.add({ id: 'tumble', name: 'Tumble', line: 'Eight the same vanish. The rest drops, for more each time.', scene: 'hard', at: '50% 4%', back: 'natuur', returns: 95, prizes, mount,
    how: 'Eight or more of the same card, anywhere, pay and vanish. New cards drop in, and if those match too, that win pays more: the 2nd in a row ×2, then ×3, ×5, and ×10 from the 5th on. The next round starts at ×1 again.' });
})(window);
