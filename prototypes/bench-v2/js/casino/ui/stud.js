/* Caribbean Stud on screen (rules: js/casino/rules/stud.js). Alone against Jeffrey, or with friends at one table: one deck, everybody
   plays their own hand against the same dealer (seats.js). Your friends' cards stay closed until everybody chose. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.stud, S = G.MGSound, C = G.MGCard, P = G.MGChips, T = G.MGHome.rules, SEED = 2147483647;
  let run = null, together = false;                                               // your hand alone goes on when you come back: { dealer, cards, price }

  const payTable = () => R.KINDS.slice(1).reverse();
  function prizes(price) {
    const box = K.el('rules');
    payTable().forEach(([t, x]) => { const r = K.el('rule'); r.append(K.el('', t, 'span'), K.el('', K.num(2 * x * price), 'b')); box.append(r); });
    return box;
  }
  function mount(stage, c) {
    const bet = K.el('betspot', null, 'span'), wrap = K.el('ctable stud'), note = K.el('note'), amount = K.el('amount'), mid = K.el('mid'), mode = K.el('btn mode', null, 'button'), pays = K.el('studpays');
    const row = (name) => { const d = K.el('side1'), n = K.el('count'), h = K.el('hand'), who = K.el('who', name); who.append(n); d.append(who, h); return { d, n, h }; };
    const dealer = row('Jeffrey'), you = row('You');
    dealer.d.firstChild.prepend(K.pic('gambler', 'dealer')); you.d.firstChild.append(bet); mid.append(note, amount); wrap.append(dealer.d, mid, you.d); stage.append(C.shoe(), wrap, pays, mode);
    payTable().forEach(([t, x], i) => { const r = K.el('pay1', '<span>' + t + '</span><b>×' + x + '</b>'); r.kind = R.KINDS.length - 1 - i; pays.append(r); });
    let seats = null, hand = null, stake = 0, missed = null, timer = null, last = {};      // hand: the one on the table now

    const put = (h, card, down) => C.deal(h, R.rank(card), down, R.suit(card)), lay = (h, card, down) => h.append(C.make(R.rank(card), down, R.suit(card)));
    /* The cards that make the hand stay bright. */
    const show = (p, cards) => { const r = R.read(cards); p.n.textContent = r.say; [...p.h.children].forEach((s, i) => s.classList.toggle('rest', !r.used.includes(cards[i]))); return r; };
    const mark = (kind) => [...pays.children].forEach((r) => r.classList.toggle('on', r.kind === kind));
    const say = (t, cls) => { note.textContent = t; note.className = 'note ' + (cls || ''); };
    function clear() {
      say(''); amount.classList.remove('on', 'oops'); amount.textContent = ''; mark(-1); bet.replaceChildren(); bet.getAnimations().forEach((a) => a.cancel());
      [dealer, you].forEach((p) => { p.h.replaceChildren(); p.n.textContent = ''; p.d.classList.remove('beaten'); });
    }
    function buttons() {
      mode.hidden = !!run;
      if (hand && hand.cards && !hand.did) return c.bar({ label: 'Raise', cost: 2 * hand.price, run: () => choose(T.RAISE) }, { label: 'Fold', run: () => choose(T.FOLD) }, true);
      const need = 3 * c.price;                                                   // you must be able to raise
      if (G.MGWallet.coins < need) return c.bar({ label: 'You need ' + K.num(need) + ' coins', run: null });
      c.bar(seats ? { label: 'Ready', cost: c.price, run: () => c.round(ready) } : { label: 'Deal', cost: c.price, run: () => c.round(alone) });
    }
    c.repriced = buttons;

    /* ---- One hand: the deal, your choice, the dealer's cards ---- */
    async function deal(h) {
      hand = h; clear(); if (h.cards) bet.append(P.stack(h.price, 'Bet'));
      for (let i = 0; i < 5; i++) { if (h.cards) { put(you.h, h.cards[i]); await c.wait(120); } put(dealer.h, h.dealer[i], i > 0); if (h.each) h.each(i); await c.wait(150); }
      await c.wait(300); if (h.cards) mark(show(you, h.cards).kind);
      say(h.cards ? 'Raise or fold?' : 'The others play this hand'); 
    }
    function choose(did) {
      if (c.busy || !hand || hand.did) return;
      if (did === T.RAISE) { if (!c.pay(2 * hand.price)) return; bet.append(P.stack(2 * hand.price, 'Raise')); S.play('drop'); }
      hand.did = did; clearInterval(timer);
      c.round(async () => { const h = hand; if (did === T.FOLD) { say('You folded'); you.d.classList.add('beaten'); } if (seats) await others(h); await finish(h); });
    }
    async function finish(h) {
      const raised = h.did === T.RAISE, r = h.cards ? R.result(h.cards, h.dealer, raised) : { result: 'watch', pay: 0 }, back = r.pay * h.price;
      run = null; stake = 0; h.paid = true; c.give(back);
      for (let i = 1; i < 5; i++) { dealer.h.children[i].up(); if (h.open) h.open(i); await c.wait(260); }
      if (h.open) h.open(0); await c.wait(250); const them = show(dealer, h.dealer), mine = h.cards && R.read(h.cards);
      if (seats) seats.settle({ cost: h.cards ? h.price * (raised ? 3 : 1) : 0, got: back, name: mine ? 'with ' + mine.say : '' }, h.result);
      const none = 'Jeffrey has no ace and king, so no hand';
      say({ win: 'You win, ' + (mine && R.KINDS[mine.kind][1] > 1 ? 'your raise pays ×' + R.KINDS[mine.kind][1] : mine && mine.say + ' is higher'), lose: 'Jeffrey wins, ' + them.say + ' is higher', push: 'The same. You get your coins back', noplay: none + '. Your bet wins, your raise comes back', fold: 'You folded', watch: R.plays(them) ? '' : none }[r.result], r.result);
      you.d.classList.toggle('beaten', !!h.cards && !r.pay); dealer.d.classList.toggle('beaten', r.pay > 3);
      await c.wait(350);
      if (r.pay) { P.slide(bet, 'you'); await c.celebrate(back, amount); } else if (h.cards) { P.slide(bet, 'them'); S.play('lose'); await c.wait(550); }
      bet.replaceChildren(); bet.getAnimations().forEach((a) => a.cancel()); hand = null;
      if (seats) { await c.wait(1200); if (together) seats.open(last); else sit(); }
      buttons(); if (missed) { const m = missed; missed = null; await turn(m, 0); }
    }

    /* ---- Alone ---- */
    async function alone() {
      const price = c.price; if (!c.pay(price)) return;
      const d = R.deal(1, Math.random); run = { dealer: d.dealer, cards: d.hands[0], price }; await deal(run); buttons();
    }

    /* ---- Together ---- */
    const look = G.MGSeats.invite(c, mode, 'stud', () => !together);
    function sit() {
      if (seats) { seats.close(); seats = null; }
      if (together) seats = G.MGSeats.create(stage, c, { chips() {}, watch(t) { if (c.busy || hand) missed = t; else c.round(() => turn(t, 0)); }, fail(why) { together = false; oops(why); if (!c.busy && !hand) { sit(); } } }, { id: 'stud', when: 'deals in' });
      stage.classList.toggle('together', together); G.MGSeats.label(mode, together); look(); buttons();
    }
    const oops = (why) => { say(''); amount.textContent = why; amount.classList.add('on', 'oops'); setTimeout(() => { if (amount.classList.contains('oops')) amount.classList.remove('on', 'oops'); }, 4000); };
    const refund = () => { if (stake) c.refund(stake); stake = 0; };                           // chips on the shared table that never got their cards
    async function ready() {
      const price = c.price; if (!c.pay(price)) return;
      stake = price; clear(); bet.append(P.stack(price, 'Bet')); const t = await seats.ready({ ante: price, ...last });
      if (c.gone) return;
      if (!t || !t.counted) { refund(); c.collect(); bet.replaceChildren(); }
      if (!t) { if (!together) sit(); return; }
      await turn(t, t.counted ? price : 0);
    }
    /* Everybody's cards, the same on every phone; price 0: you only watch this hand. */
    async function turn(t, price) {
      stake = 0; last = {}; const at = seats, all = R.deal(t.order.length, G.MGR.seeded(t.at)), my = t.order.indexOf(at.me), cardsOf = (u) => all.hands[t.order.indexOf(u)];
      const chairs = t.order.filter((u) => u !== at.me && at.chair(u)); t.others.forEach((s) => { const e = at.chair(s.uid); if (e) { e.cards.replaceChildren(); at.tell(e, ''); } }); 
      const draw = (u, i, down) => { const e = at.chair(u); if (e) { const card = C.make(R.rank(cardsOf(u)[i]), down, R.suit(cardsOf(u)[i])); if (e.cards.children[i]) e.cards.children[i].replaceWith(card); else e.cards.append(card); } };
      const did = (s) => { const x = at.latest().find((o) => o.uid === s.uid); return s.did || (s.did = x && x.now ? x.bets.did || 0 : 0); };
      const h = { dealer: all.dealer, price, cards: price ? all.hands[my] : null, until: Date.now() + T.CHOOSE, playing: t.others.filter((s) => t.order.includes(s.uid)),
        each: (i) => chairs.forEach((u) => draw(u, i, true)), open: (i) => chairs.forEach((u) => draw(u, i, false)), state: did,
        result(s) { if (!t.order.includes(s.uid) || !s.bets.ante) return { cost: 0, got: 0 }; const raised = did(s) === T.RAISE; return { cost: s.bets.ante * (raised ? 3 : 1), got: R.result(cardsOf(s.uid), all.dealer, raised).pay * s.bets.ante, name: 'with ' + R.read(cardsOf(s.uid)).say }; } };
      await deal(h);
      if (!h.cards) { await others(h); await finish(h); return; }
      status(h); timer = setInterval(() => { if (c.gone) return clearInterval(timer); status(h); if (Date.now() >= h.until) choose(T.FOLD); }, 500); buttons();
    }
    const left = (h) => Math.max(0, Math.ceil((h.until - Date.now()) / 1000)), WORD = ['Choosing', 'Raises', 'Folds'];
    /* What everybody is doing; true while somebody still chooses. */
    function status(h) {
      const at = seats, there = at.latest(); let open = false;
      h.playing.forEach((s) => { const e = at.chair(s.uid), d = h.state(s), gone = !d && !there.some((o) => o.uid === s.uid); if (e) at.tell(e, gone ? 'Left' : WORD[d], d ? 'ready' : ''); if (!d && !gone) open = true; });
      if (h.cards) at.tell(at.chair(at.me), h.did ? WORD[h.did] : 'Choose, ' + left(h), h.did ? 'ready' : '');
      return open;
    }
    async function others(h) {
      if (h.did) { last = { did: h.did }; seats.bets(last, true); }                 // it stays on your seat: the next deal waits until everybody chose
      if (h.did === T.RAISE && status(h)) say('Waiting for the others');
      while (status(h) && Date.now() < h.until + 3000) await c.guard(new Promise((ok) => setTimeout(ok, 250)));
    }
    mode.onclick = () => { if (c.busy || hand) return; S.unlock(); together = !together; clear(); sit(); };
    c.onLeave(() => {
      clearInterval(timer); refund();
      if (seats && hand && !hand.paid) c.give(hand.did === T.RAISE ? R.result(hand.cards, hand.dealer, true).pay * hand.price : 0);   // you raised and left: you still get what it won
      if (seats) seats.close();
    });

    if (run) { hand = run; together = false; run.cards.forEach((x) => lay(you.h, x)); run.dealer.forEach((x, i) => lay(dealer.h, x, i > 0)); mark(show(you, run.cards).kind); bet.append(P.stack(run.price, 'Bet')); say('Raise or fold?'); }
    else { const demo = [0, 12, 11, 10, 9]; demo.forEach((x) => lay(you.h, x)); [26, 1, 2, 3, 4].forEach((x, i) => lay(dealer.h, x, i > 0)); mark(show(you, demo).kind); }
    sit();
  }
  G.MG.add({ id: 'stud', table: true, name: 'Caribbean Stud', line: 'Poker against Jeffrey. Alone, or with your friends at one table.', scene: 'gambler', at: '50% 20%', back: 'punto', returns: 'Gives back about 99 of every 100 coins if you play well.', prizes, mount,
    how: 'You and Jeffrey get 5 cards, and you see one of Jeffrey’s. Fold and lose your bet, or raise with twice your bet. Jeffrey only plays with an ace and a king, or better. If not, your bet wins and your raise comes back. If your hand is higher, your bet pays the same again and your raise pays for your hand. A good rule: raise with a pair or better. Together, everybody plays against the same Jeffrey, and you have 30 seconds to choose. This is what a raise wins:' });
})(window);
