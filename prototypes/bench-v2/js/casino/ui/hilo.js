/* Higher or lower on screen (rules: js/rules/hilo.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.hilo, S = G.MGSound, C = G.MGCard, rng = Math.random;
  let run = null;                                              // { s, price, seen }

  function prizes() {
    const box = K.el('rules'), L = G.MGR.ranks.LABEL;
    [[1, 1], [2, 1], [5, 1], [7, 1], [10, 1], [12, 1]].forEach(([r, d]) => { const e = K.el('rule'); e.append(K.el('', 'Higher than ' + L[r], 'span'), K.el('', '×' + R.step(r, d).toFixed(2), 'b')); box.append(e); });
    return box;
  }
  function mount(stage, c) {
    const wrap = K.el('hltable'), past = K.el('trail'), row = K.el('hlrow'), slot = K.el('hand solo'), note = K.el('note'), amount = K.el('amount on');
    const button = (dir, name, path) => { const b = K.el('guess ' + (dir > 0 ? 'up' : 'dn'), '<i></i><svg viewBox="0 0 24 24"><path d="' + path + '"/></svg><b>' + name + '</b><span></span>', 'button'); b.onclick = () => { S.unlock(); if (run && !c.busy && !b.disabled) c.round(() => guess(dir)); }; return b; };
    const lower = button(-1, 'Lower', 'M12 5v14M6 13l6 6 6-6'), higher = button(1, 'Higher', 'M12 19V5M6 11l6-6 6 6');
    row.append(lower, slot, higher); const potline = K.el('potline'), flash = K.el('flash'); potline.append(amount); wrap.append(past, row, note, potline); stage.append(C.shoe(), wrap, flash);
    const burst = (cls) => { flash.className = 'flash'; void flash.offsetWidth; flash.className = 'flash ' + cls; };
    const pot = () => { amount.classList.toggle('on', !!run); if (run) amount.innerHTML = K.coin + '<b>' + K.num(Math.floor(run.s.pot * run.price)) + '</b>'; };
    function draw() {
      [[lower, -1], [higher, 1]].forEach(([b, d]) => { const m = run ? R.step(run.s.card, d) : 0; b.disabled = !m; b.lastChild.textContent = m ? '×' + m.toFixed(2) : ''; b.style.setProperty('--p', run && m ? G.MGR.hilo.chance(run.s.card, d) : 0); });
      past.replaceChildren(...(run ? run.seen.slice(-9) : []).map((r) => C.make(r))); pot();
      if (!run) return c.bar({ label: 'Deal', get cost() { return c.price; }, run: () => c.round(deal) });
      c.bar({ label: run.s.right ? 'Take ' + K.coin + K.num(Math.floor(run.s.pot * run.price)) : 'Higher or lower?', run: run.s.right ? () => c.round(take) : null }, null, true);
    }
    async function deal() {
      if (!c.pay(c.price)) return;
      run = { s: R.start(rng), price: c.price, seen: [] }; note.textContent = ''; slot.replaceChildren(); C.deal(slot, run.s.card); await c.wait(350); draw();
    }
    async function guess(dir) {
      const was = run.s, n = R.guess(was, dir, rng); run.s = n; note.textContent = '';
      const next = C.deal(slot, n.card, true); await c.wait(run.s.right > 2 ? 620 : 380); next.up(); await c.wait(440);
      while (slot.children.length > 1) slot.firstChild.remove();
      run.seen.push(was.card);
      if (n.result === 'same') { note.textContent = 'The same card. Guess again'; return draw(); }
      if (n.result === 'right') { burst('good'); S.play('pop', Math.min(12, n.right * 2)); K.count(amount.lastChild, was.pot * run.price, Math.floor(n.pot * run.price), 350); draw(); if (n.state === 'top') await take(); return; }
      burst('bad'); slot.animate([0, -16, 13, -9, 6, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), 420); amount.classList.remove('on'); S.play('lose'); note.textContent = 'Wrong. The pot is gone'; slot.firstChild.classList.add('no'); run = null; c.give(0); await c.wait(620); draw();
    }
    async function take() {
      const got = Math.floor(run.s.pot * run.price); run = null; c.give(got); note.textContent = ''; 
      lower.disabled = higher.disabled = true; await c.celebrate(got, amount); draw(); amount.classList.add('on');
    }
    const key = (e) => { const b = { ArrowUp: higher, ArrowRight: higher, ArrowDown: lower, ArrowLeft: lower }[e.key]; if (b) { e.preventDefault(); if (!e.repeat) b.click(); } };
    addEventListener('keydown', key); c.onLeave(() => removeEventListener('keydown', key));
    slot.append(C.make(run ? run.s.card : 12)); draw();
  }
  G.MG.onCash('hoger', () => { const n = run ? Math.floor(run.s.pot * run.price) : 0; run = null; return n; });
  G.MG.add({ id: 'hoger', table: true, name: 'Hoger Lager', line: 'Is the next card higher or lower? Stop in time.', scene: 'blensen', back: 'blensen', returns: 'Every guess costs you about 2 of every 100 coins, however brave it is.', prizes, mount,
    how: 'An ace is the lowest, a king the highest, and those two are always right: 10% extra for free. Every right guess makes the pot bigger, and an unlikely one makes it much bigger. One wrong guess and it is gone. At 200 times your price you get paid by itself. The arrow keys work too.' });
})(window);
