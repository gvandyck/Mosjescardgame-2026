/* Bench v2 game screen: questions from the queue for the player holding the phone: Snelle (Respond?), DJ 80/20's reroll and choices
   (Mouse, TemPiecie, Jantje jantje jantje..., Stookerino, Bluf). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;
  const show = (x) => (x.total === null ? x.range[0] + (x.either ? '/' : '–') + x.range[1] : x.total);
  const findCard = (s, uid) => {
    for (const pl of s.players) for (const z of [pl.hand, pl.deck, pl.discard, E.mosjesOf(pl)]) { const c = z.find((x) => x.uid === uid); if (c) return c; }
    return null;
  };

  /* Ginyu Scam: what both Mosjes have left after the trade. */
  function ginyu(a, t) {
    const g = E.ginyu(a, t);
    return ' With Ginyu Scam: ' + E.nm(a) + ' has ' + (E.maxHp(a) - g.mine) + ' HP left, ' + E.nm(t) + ' has ' + (E.maxHp(t) - g.theirs) + '.';
  }

  /* What just happened, for the Respond? box. */
  function context(s, r) {
    const att = s.players[s.current], me = s.players[r.player], f = s.flow;
    if (r.kind === 'attack') {
      const atk = E.def(att.active).attacks[f.index], c = E.calcAttack(s, att.active, me.active, f.index);
      let t = E.nm(att.active) + ' attacks with ' + atk.name + (c.noDamage ? '' : ' for ' + show(c) + ' to ' + E.nm(me.active) + (c.ko ? ', KO' : c.canKo ? ', maybe KO' : '')) + '.';
      if (r.options.some((o) => o.id === 'protector') && !c.noDamage) {
        t += ' With The Protector: no damage, and ' + E.nm(att.active) + ' takes ' + show(c) + (c.total !== null && c.total >= E.hpLeft(att.active) ? ' (KO)' : '') + '.';
      }
      if (r.options.some((o) => o.id === 'bodyguard')) t += ' Bodyguard: a Mosje on de Bank jumps in and takes it.';
      return t;
    }
    if (r.kind === 'piecie') return att.name + ' plays ' + E.nm(f.card) + ': ' + E.def(f.card).text;
    if (r.kind === 'dice') return att.name + ' rolled ' + f.dice.join(' · ') + ' (' + E.hits(f) + '× ' + f.need + '+' + '). Je Weet Niet makes them roll all again.';
    if (r.kind === 'lethal') return 'This attack Knocks Out ' + E.nm(me.active) + '. With Nog Niet Klaar it takes no damage and heals 60.';
    if (r.kind === 'damaged') return E.nm(me.active) + ' took ' + (f.calc ? f.calc.total : 0) + ' damage.' + (r.options.some((o) => o.id === 'aansteker') ? ' Brander puts 20 damage on ' + E.nm(att.active) + '.' : '') + (r.options.some((o) => o.id === 'ginyu-scam') ? ginyu(me.active, att.active) : '');
    if (r.kind === 'snelle') { const top = s.queue[0].chain.slice(-1)[0]; return s.players[top.p].name + ' plays ' + E.def(top.id).name + ': ' + E.def(top.id).text; }
    if (r.kind === 'ownDice') return 'You rolled ' + f.dice.join(' · ') + ' (' + E.hits(f) + '× ' + f.need + '+). Lucky Cóin lets you roll 1 of them again.';
    if (r.kind === 'ownPiecie') return 'You play ' + E.nm(f.card) + ': ' + E.def(f.card).text + ' Dubbele Temmings makes it happen twice.';
    if (r.kind === 'drew') return att.name + ' drew ' + (f.drew || 0) + ' with ' + E.nm(f.card) + '. Gevalletje Klakkeloos lets you draw the same number.';
    return 'Your Active was Knocked Out. Ff Haaltje Nemen lets you draw 2.';
  }

  UI.reactSheet = function () {
    const s = UI.st.g, r = E.reactInfo(s), me = s.players[r.player];
    const shown = r.kind === 'piecie' || r.kind === 'drew' ? '<div class="cardwrap">' + UI.holoCard(s.flow.card) + '</div>' : '';
    const opts = r.options.map((o) => '<button class="pickbtn" data-do="use" data-id="' + o.id + '">' + UI.card(o.card, '120px') +
      '<span class="btn primary small">Play' + (o.cost ? ' · pay ' + o.cost : '') + (o.discard ? ' · discard ' + o.discard : '') + '</span></button>').join('');
    const h = '<h2>Respond?</h2><p>' + esc(context(s, r)) + '</p>' + shown + '<p class="label">Your Snelle</p><div class="picks">' + opts + '</div>' +
      '<div class="row"><button class="btn ghost" data-do="pass">Pass</button></div>';
    const play = (id, target) => UI.flow.pay('Pay for ' + E.nm(id), E.def(id).cost || 0, 'all',
      (pay) => UI.flow.toss(me.hand.find((c) => c.id === id), (toss) => UI.dispatch(Object.assign({ type: 'respond', use: id, pay, target }, toss.length ? { toss } : {})), () => UI.reactSheet()),
      () => UI.reactSheet());
    UI.openSheet(h, {
      use: (el) => {
        const id = el.dataset.id;
        UI.closeSheet();
        if (id !== 'bodyguard') return play(id);
        if (me.bench.length === 1) return play(id, me.bench[0].uid);
        UI.openSheet('<h2>Bodyguard</h2><p>Who jumps in and takes the attack?</p><div class="picks tiles">' +
          me.bench.map((m) => UI.tile(s, m, { width: '104px' })).join('') + '</div>',
          { mos: (uid) => { UI.closeSheet(); play(id, uid); } }, { dismiss: false, kind: 'queue' });
      },
      pass: () => { UI.closeSheet(); UI.dispatch({ type: 'respond', use: false }); }
    }, { dismiss: false, kind: 'queue' });
  };

  /* The reroll pop-up ("Roll again?") lives in reroll-sheet.js. */

  const CHOOSE = {
    mouse: ['Mouse', 'Pick a Keyboard from your deck. It goes into your hand.'],
    keyboard: ['Keyboard', 'Pick a Digital Mosje from your deck. It goes into your hand.'],
    tempiecie: ['TemPiecie', 'Pick a Piecie from your discard pile. It goes back into your hand.'],
    jantje: ['Jantje jantje jantje...', 'Their hand. Pick 1 Piecie or Snelle: they discard it.'],
    stookerino: ['Stookerino', 'Pick 1 card from your hand to discard.'],
    tikker: ['Tikker', 'Into the ashtray. Pick 1 card from your hand to discard.'],
    larry: ['Larry', 'Bad trip. Pick 1 card from your hand to discard.'],
    look: ['Bluf', 'Their hand.'],
    chefs: ['Chef’s Special', 'Their hand.'],
    sleuteltje: ['Sleuteltje Bijmaken', 'Pick a tool from your deck.'],
    'sleuteltje-mosje': ['Sleuteltje Bijmaken', 'Pick the Mosje that gets the tool.'],
    stepchart: ['Stepchart', 'The top 3 cards of your deck. Pick the one to put on top.'],
    stepchart2: ['Stepchart', 'Pick the card to put second.'],
    'even-prepjes': ['Even Prepjes', 'Pick a Ronald Kip or Kannetje Melk from your deck. It goes into your hand.'],
    'pakje-openen': ['Pakje Openen', 'The top 5 cards of your deck. Pick the first of 3 for your hand.'],
    'pakje-openen2': ['Pakje Openen', 'Pick the second one.'],
    'pakje-openen3': ['Pakje Openen', 'Pick the third one. The rest goes on the bottom.'],
    magicprompt: ['MagicPrompt', 'Pick a card from your deck. It goes into your hand. They don’t see which one.'],
    'airdrop': ['Airdrop', 'Pick a tool from your deck. It goes into your hand.'],
    'perfect-shot': ['Perfect Shot', 'Pick their Mosje on de Bank. It takes 30 damage.'],
    'dikke-jonko': ['Dikke Jonko', 'Pick an Affoe from your deck. It goes into your hand.'],
    affoe: ['Affoe', 'Pick a Baffoe from your deck. It goes into your hand.'],
    'zwoele-ming-power': ['Zwoele Ming Power', 'Pick a Place from your deck. It goes into your hand.'],
    'place-from-deck': ['Gandoe, The Cloude Wizard', 'Pick a Place from your deck to play. A Place in play is destroyed.'],
    'night-vision': ['Night Vision', 'Their hand.'],
    'lichten-aan': ['Lichten Aan!', 'Their hand.'],
    teacher: ['Cless, The Teacher', 'You may discard 1 card from your hand. If you do, draw 1.'],
    punto: ['Punto Banco', 'You may discard 1 card from your hand. If you do, draw 1.'],
    homeschool: ['Homeschool', 'The top card of your deck. Tap it to put it on the bottom.'],
    minimap: ['Minimap', 'The top card of your deck. Tap it to put it on the bottom.']
  };
  UI.chooseSheet = function () {
    const s = UI.st.g, q = s.queue[0], [title, text] = CHOOSE[q.kind];
    const cards = (q.show || q.options).map((u) => findCard(s, u)).filter(Boolean);
    const picks = cards.map((c) => {
      const ok = q.options.indexOf(c.uid) >= 0;
      return '<button class="pickbtn' + (ok ? '' : ' dim') + '" data-do="pick" data-uid="' + c.uid + '"' + (ok ? '' : ' disabled') + '>' + UI.card(c, '110px') + '</button>';
    }).join('');
    const none = q.optional ? '<div class="row"><button class="btn ' + (q.options.length ? 'ghost' : 'primary') + '" data-do="none">' + (!q.options.length ? 'OK' : q.kind === 'minimap' || q.kind === 'homeschool' ? 'Leave it on top' : 'Pick nothing') + '</button></div>' : '';
    UI.openSheet('<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="picks' + (cards.length > 6 ? ' many' : '') + '">' + picks + '</div>' + none, {
      pick: (el) => { UI.closeSheet(); UI.dispatch({ type: 'choose', uid: el.dataset.uid }); },
      none: () => { UI.closeSheet(); UI.dispatch({ type: 'choose', uid: null }); }
    }, { dismiss: false, kind: 'queue' });
  };
})(window.UI, window.MosjesEngine);
