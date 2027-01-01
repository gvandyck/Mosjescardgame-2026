/* Punto Banco on screen (rules: js/rules/punto.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.punto, S = G.MGSound, C = G.MGCard, NAME = { punto: 'Punto', tie: 'Tie', banco: 'Banco' };
  let on = 'punto', seen = [];

  function prizes(price) {
    const box = K.el('rules');
    Object.keys(R.PAYS).forEach((k) => { const r = K.el('rule'); r.append(K.el('', NAME[k], 'span'), K.el('', K.num(R.PAYS[k] * price), 'b')); box.append(r); });
    return box;
  }
  function mount(stage, c) {
    const wrap = K.el('pbtable'), hands = K.el('pbhands'), zones = K.el('zones'), road = K.el('road'), note = K.el('note'), amount = K.el('amount'), P = {}, Z = {};
    ['punto', 'banco'].forEach((k) => { const d = K.el('side1 ' + k), n = K.el('count'), h = K.el('hand'), who = K.el('who', NAME[k]); who.append(n); d.append(who, h); hands.append(d); P[k] = { d, n, h }; });
    Object.keys(R.PAYS).forEach((k) => {
      const b = K.el('zone ' + k, '<b>' + NAME[k] + '</b><span>×' + R.PAYS[k] + '</span>', 'button'); Z[k] = b; b.setAttribute('aria-pressed', k === on);
      b.onclick = () => { if (c.busy) return; on = k; Object.entries(Z).forEach(([x, z]) => z.setAttribute('aria-pressed', x === on)); S.unlock(); S.play('drop'); }; zones.append(b);
    });
    const mid = K.el('mid'); mid.append(note, amount); wrap.append(road, hands, mid, zones); stage.append(C.shoe(), wrap);
    const drawRoad = () => road.replaceChildren(...seen.slice(-16).map((w) => { const d = K.el('dot1 ' + w, NAME[w][0]); d.title = NAME[w]; return d; })); drawRoad();
    const say = (k, cards) => { P[k].n.textContent = R.total(cards); };

    async function deal() {
      const price = c.price, bet = on;
      if (!c.pay(price)) return;
      const r = R.round(Math.random), pay = R.pay(bet, r.winner); c.give(pay * price);
      note.textContent = ''; amount.classList.remove('on');
      ['punto', 'banco'].forEach((k) => { P[k].h.replaceChildren(); P[k].n.textContent = ''; P[k].d.classList.remove('beaten'); });
      const down = { punto: [], banco: [] };
      for (const i of [0, 1]) for (const k of ['punto', 'banco']) { down[k].push(C.deal(P[k].h, r[k][i], true)); await c.wait(210); }
      for (const k of ['punto', 'banco']) for (const i of [0, 1]) { await c.wait(260); down[k][i].up(); await c.wait(300); say(k, r[k].slice(0, i + 1)); }
      for (const k of ['punto', 'banco']) if (r[k][2]) { await c.wait(400); const x = C.deal(P[k].h, r[k][2], true); await c.wait(500); x.up(); await c.wait(350); say(k, r[k]); }
      await c.wait(350);
      if (r.winner !== 'tie') P[r.winner === 'punto' ? 'banco' : 'punto'].d.classList.add('beaten');
      note.textContent = r.winner === 'tie' ? (bet === 'tie' ? 'A tie' : 'A tie. Your bet back, and 10% extra') : NAME[r.winner] + ' wins'; seen.push(r.winner); drawRoad();
      if (pay) await c.celebrate(pay * price, amount); else { S.play('lose'); await c.wait(450); }
    }
    [[9, 12], [7, 1]].forEach((cards, i) => { const k = ['punto', 'banco'][i]; cards.forEach((r) => P[k].h.append(C.make(r))); say(k, cards); });
    c.bar({ label: 'Deal', get cost() { return c.price; }, run: () => c.round(deal) });
  }
  G.MG.add({ id: 'punto', table: true, name: 'Punto Banco', line: 'Pick a side. Closest to nine wins.', scene: 'punto', back: 'punto', returns: 'Gives back about 99 of every 100 coins.', prizes, mount,
    how: 'Only the last digit counts: 7 and 8 make 5. Tens and pictures are 0, an ace is 1. A third card comes by itself, following fixed rules. A tie gives your bet on Punto or Banco back, with 10% extra.' });
})(window);
