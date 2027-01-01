/* Blackjack on screen (rules: js/rules/blackjack.js). */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.blackjack, S = G.MGSound, C = G.MGCard, rng = () => Math.random();
  const SAY = { win: 'You win', blackjack: 'Zwarte Jaap!', push: 'The same. You get your coins back', lose: 'Jeffrey wins', bust: 'Over 21', five: 'Five cards, you win' };
  let run = null;                                              // { s, price }: a hand goes on when you come back to it

  function prizes(price) {
    const box = K.el('rules');
    [['Win', 2], ['Zwarte Jaap: an ace and a 10 or picture', 2.5], ['Five cards, not over 21', 2], ['The same as Jeffrey', 1]].forEach(([t, x]) => { const r = K.el('rule'); r.append(K.el('', t, 'span'), K.el('', K.num(x * price), 'b')); box.append(r); });
    return box;
  }
  /* The hands you play: one, or two after a split. */
  const mine = (s) => s.hands || [s];
  const ENDS = { win: 'wins', push: 'gets the bet back', lose: 'loses', bust: 'is over 21', five: 'wins with five cards' };
  const splitSay = (s) => { const [a, b] = s.hands.map((h) => ENDS[h.result]); return a === b ? 'Both hands: ' + { win: 'you win', push: 'the same, you get your bets back', lose: 'Jeffrey wins', bust: 'over 21', five: 'five cards, you win' }[s.hands[0].result] : 'Hand 1 ' + a + ', hand 2 ' + b; };

  function mount(stage, c) {
    const P = G.MGChips, wrap = K.el('ctable'), box = K.el('yours'), mid = K.el('mid'), note = K.el('note'), amount = K.el('amount');
    const row = (name) => { const d = K.el('side1'), n = K.el('count'), h = K.el('hand'), who = K.el('who'), t = K.el('', name, 'span'), bet = K.el('betspot', null, 'span'); who.append(t, n, bet); d.append(who, h); return { d, n, h, t, bet }; };
    const dealer = row('Jeffrey'); let you = [row('You')];
    mid.append(note, amount); dealer.d.firstChild.prepend(K.pic('gambler', 'dealer')); box.append(you[0].d); wrap.append(dealer.d, mid, box); stage.append(C.shoe(), wrap);
    const stake = () => mine(run.s).forEach((h, i) => you[i].bet.replaceChildren(P.stack(run.price * (h.doubled ? 2 : 1))));
    const say = (p, cards) => { const t = R.total(cards); p.n.textContent = t.n; p.n.classList.toggle('gold', t.n === 21); p.n.classList.toggle('bad', t.n > 21); };
    const turn = () => you.forEach((p, i) => p.d.classList.toggle('waits', !!(run && run.s.hands && run.s.state === 'play' && run.s.at !== i)));
    /* One hand on the table again, or a second one next to it. */
    function lay(two) {
      wrap.classList.toggle('split', two); you.slice(1).forEach((p) => p.d.remove()); you = you.slice(0, 1); you[0].t.textContent = two ? 'Hand 1' : 'You';
      if (two) { you.push(row('Hand 2')); box.append(you[1].d); }
    }
    function clear() {
      note.textContent = ''; amount.classList.remove('on'); lay(false);
      [dealer, you[0]].forEach((p) => { p.h.classList.remove('shine21'); p.h.replaceChildren(); p.n.textContent = ''; p.d.classList.remove('beaten', 'waits'); });
    }

    function buttons() {
      turn(); if (!run) return c.bar({ label: 'Deal', get cost() { return c.price; }, run: () => c.round(deal) });
      const { s, price } = run, hand = s.hands ? s.hands[s.at] : s, more = [{ label: 'Stand', run: () => c.round(() => act('stand')) }], poor = G.MGWallet.coins < price;
      if (hand.you.length === 2) more.push({ label: 'Double', off: poor, run: () => c.pay(price) && c.round(() => act('double')) });
      if (R.canSplit(s)) more.push({ label: 'Split', off: poor, run: () => c.pay(price) && c.round(split) });
      c.bar({ label: 'Hit', run: () => c.round(() => act('hit')) }, more, true);
    }
    async function deal() {
      const price = c.price;
      if (!c.pay(price)) return;
      run = { s: R.deal(rng), price }; const { s } = run; if (s.state === 'done') c.give(s.pay * price);
      clear(); stake(); const me = you[0];
      C.deal(me.h, s.you[0]); await c.wait(230); C.deal(dealer.h, s.dealer[0]); say(dealer, s.dealer.slice(0, 1)); await c.wait(230);
      C.deal(me.h, s.you[1]); say(me, s.you); await c.wait(230); C.deal(dealer.h, s.dealer[1], true); await c.wait(350);
      if (s.state === 'done') await finish(); buttons();
    }
    async function act(what) {
      const at = run.s.hands ? run.s.at : 0, had = mine(run.s)[at].you.length; run.s = R[what](run.s, rng); if (what === 'double') { stake(); S.play('drop'); }
      const { s, price } = run, cards = mine(s)[at].you; if (s.state === 'done') c.give(s.pay * price);
      for (const r of cards.slice(had)) { C.deal(you[at].h, r); await c.wait(300); }
      say(you[at], cards); if (s.state === 'done') await finish(); buttons();
    }
    /* The second card goes to a hand of its own, and both get a new one. */
    async function split() {
      run.s = R.split(run.s, rng); const { s, price } = run; if (s.state === 'done') c.give(s.pay * price);
      lay(true); you[1].h.append(you[0].h.lastChild); stake(); S.play('drop'); you.forEach((p, i) => say(p, s.hands[i].you.slice(0, 1))); await c.wait(350);
      for (const i of [0, 1]) { C.deal(you[i].h, s.hands[i].you[1]); await c.wait(300); say(you[i], s.hands[i].you); }
      if (s.state === 'done') await finish(); buttons();
    }
    async function finish() {
      const { s, price } = run, hands = mine(s), put = R.bets(s); run = null; turn(); await c.wait(250);
      if (hands.some((h) => h.result !== 'bust')) {
        dealer.h.children[1].up(); await c.wait(420); say(dealer, s.dealer.slice(0, 2));
        for (let i = 2; i < s.dealer.length; i++) { await c.wait(350); C.deal(dealer.h, s.dealer[i]); await c.wait(330); say(dealer, s.dealer.slice(0, i + 1)); }
      }
      note.textContent = s.hands ? splitSay(s) : SAY[s.result]; note.className = 'note ' + s.result; if (s.result === 'blackjack') you[0].h.classList.add('shine21');
      hands.forEach((h, i) => { const k = h.doubled ? 2 : 1; if (h.pay > k) you[i].bet.append(P.stack(price * (h.pay - k))); you[i].d.classList.toggle('beaten', !h.pay); });
      dealer.d.classList.toggle('beaten', s.pay > put); if (s.pay > put) await c.wait(350);
      hands.forEach((h, i) => P.slide(you[i].bet, h.pay ? 'you' : 'them'));
      if (s.pay) await c.celebrate(s.pay * price, amount); else { S.play('lose'); await c.wait(550); }
      you.forEach((p) => { p.bet.replaceChildren(); p.bet.getAnimations().forEach((a) => a.cancel()); });
    }
    if (run) {
      if (run.s.hands) lay(true); stake(); run.s.dealer.forEach((r, i) => dealer.h.append(C.make(r, i === 1))); say(dealer, run.s.dealer.slice(0, 1));
      mine(run.s).forEach((h, i) => { h.you.forEach((r) => you[i].h.append(C.make(r))); say(you[i], h.you); });
    } else { [13, 1].forEach((r) => you[0].h.append(C.make(r))); [11, 1].forEach((r, i) => dealer.h.append(C.make(r, i === 1))); say(you[0], [13, 1]); say(dealer, [11]); }
    buttons();
  }
  G.MG.add({ id: 'blackjack', table: true, name: 'Zwarte Jaap', line: 'Get closer to 21 than Jeffrey, but not over it.', scene: 'temminks', back: 'temminks', returns: 'Gives back about 100 of every 100 coins if you play well.', prizes, mount,
    how: 'Pictures count 10, an ace counts 1 or 11. Jeffrey (The Silent Gambler) takes cards until he has 17 or more. Five cards without going over 21 win at once. Double puts in the same again for exactly one more card. With two equal cards you can split: the same bet again, and you play two hands. Split aces get one card each.' });
})(window);
