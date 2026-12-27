/* Blackjack on screen (rules: js/rules/blackjack.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.blackjack, S = G.MGSound, C = G.MGCard, rng = Math.random;
  const SAY = { win: 'You win', blackjack: 'Zwarte Jaap!', push: 'The same. You get your coins back', lose: 'Jeffrey wins', bust: 'Over 21' };
  let run = null;                                              // { s, price }: a hand goes on when you come back to it

  function prizes(price) {
    const box = K.el('rules');
    [['Win', 2], ['Zwarte Jaap: an ace and a 10 or picture', 2.5], ['The same as Jeffrey', 1]].forEach(([t, x]) => { const r = K.el('rule'); r.append(K.el('', t, 'span'), K.el('', K.num(x * price), 'b')); box.append(r); });
    return box;
  }
  function mount(stage, c) {
    const P = G.MGChips, bet = K.el('betspot', null, 'span'), wrap = K.el('ctable'), row = (name) => { const d = K.el('side1'), n = K.el('count'), h = K.el('hand'), who = K.el('who', name); who.append(n); d.append(who, h); return { d, n, h }; };
    const dealer = row('Jeffrey'), you = row('You'), mid = K.el('mid'), note = K.el('note'), amount = K.el('amount');
    mid.append(note, amount); const face = K.pic('gambler', 'dealer'); dealer.d.firstChild.prepend(face); you.d.firstChild.append(bet); wrap.append(dealer.d, mid, you.d); stage.append(C.shoe(), wrap);
    const stake = () => bet.replaceChildren(...(run ? [P.stack(run.price * (run.s.doubled ? 2 : 1))] : [])); if (run) stake();
    const say = (p, cards) => { const t = R.total(cards); p.n.textContent = t.n; p.n.classList.toggle('gold', t.n === 21); p.n.classList.toggle('bad', t.n > 21); };

    function buttons() {
      if (!run) return c.bar({ label: 'Deal', get cost() { return c.price; }, run: () => c.round(deal) });
      const { s, price } = run, more = [{ label: 'Stand', run: () => c.round(() => act('stand')) }];
      if (s.you.length === 2) more.push({ label: 'Double', off: G.MGWallet.coins < price, run: () => c.pay(price) && c.round(() => act('double')) });
      c.bar({ label: 'Hit', run: () => c.round(() => act('hit')) }, more, true);
    }
    async function deal() {
      const price = c.price;
      if (!c.pay(price)) return;
      run = { s: R.deal(rng), price }; const { s } = run; if (s.state === 'done') c.give(s.pay * price);
      stake(); note.textContent = ''; amount.classList.remove('on'); [dealer, you].forEach((p) => { p.h.classList.remove('shine21'); p.h.replaceChildren(); p.n.textContent = ''; p.d.classList.remove('beaten'); });
      C.deal(you.h, s.you[0]); await c.wait(230); C.deal(dealer.h, s.dealer[0]); say(dealer, s.dealer.slice(0, 1)); await c.wait(230);
      C.deal(you.h, s.you[1]); say(you, s.you); await c.wait(230); C.deal(dealer.h, s.dealer[1], true); await c.wait(350);
      if (s.state === 'done') await finish(); buttons();
    }
    async function act(what) {
      const had = run.s.you.length; run.s = R[what](run.s, rng); if (what === 'double') { stake(); S.play('drop'); } const { s, price } = run;
      if (s.state === 'done') c.give(s.pay * price);
      for (const r of s.you.slice(had)) { C.deal(you.h, r); await c.wait(300); }
      say(you, s.you); if (s.state === 'done') await finish(); buttons();
    }
    async function finish() {
      const { s, price } = run; run = null; await c.wait(250);
      if (s.result !== 'bust') {
        dealer.h.children[1].up(); await c.wait(420); say(dealer, s.dealer.slice(0, 2));
        for (let i = 2; i < s.dealer.length; i++) { await c.wait(350); C.deal(dealer.h, s.dealer[i]); await c.wait(330); say(dealer, s.dealer.slice(0, i + 1)); }
      }
      note.textContent = SAY[s.result]; note.className = 'note ' + s.result; if (s.result === 'blackjack') you.h.classList.add('shine21'); if (s.pay > 1) { bet.append(P.stack(price * (s.pay - (s.doubled ? 2 : 1)))); } const lost = !s.pay; you.d.classList.toggle('beaten', lost); dealer.d.classList.toggle('beaten', s.pay > (s.doubled ? 2 : 1));
      if (lost) { P.slide(bet, 'them'); S.play('lose'); await c.wait(550); } else { if (s.pay > 1) await c.wait(350); P.slide(bet, 'you'); await c.celebrate(s.pay * price, amount); }
      bet.replaceChildren(); bet.getAnimations().forEach((a) => a.cancel());
    }
    if (run) { run.s.dealer.forEach((r, i) => dealer.h.append(C.make(r, i === 1))); run.s.you.forEach((r) => you.h.append(C.make(r))); say(you, run.s.you); say(dealer, run.s.dealer.slice(0, 1)); }
    else { [13, 1].forEach((r) => you.h.append(C.make(r))); [11, 1].forEach((r, i) => dealer.h.append(C.make(r, i === 1))); say(you, [13, 1]); say(dealer, [11]); }
    buttons();
  }
  G.MG.add({ id: 'blackjack', table: true, name: 'Zwarte Jaap', line: 'Get closer to 21 than Jeffrey, but not over it.', scene: 'temminks', back: 'temminks', returns: 'Gives back about 99 of every 100 coins if you play well.', prizes, mount,
    how: 'Pictures count 10, an ace counts 1 or 11. Jeffrey (The Silent Gambler) takes cards until he has 17 or more. Double puts in the same again for exactly one more card.' });
})(window);
