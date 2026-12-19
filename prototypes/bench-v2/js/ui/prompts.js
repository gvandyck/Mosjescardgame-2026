/* Bench v2 game screen: questions from the queue for the player holding the phone: Snelle (Respond?), DJ 80/20's reroll and choices
   (Mouse, TemPiecie, Jantje Jantje..., Stookerino, Bluf). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;
  const show = (x) => (x.total === null ? x.range[0] + (x.either ? '/' : '–') + x.range[1] : x.total);
  const findCard = (s, uid) => {
    for (const pl of s.players) for (const z of [pl.hand, pl.deck, pl.discard, E.mosjesOf(pl)]) { const c = z.find((x) => x.uid === uid); if (c) return c; }
    return null;
  };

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
    if (r.kind === 'dice') return att.name + ' rolled ' + f.dice.join(' · ') + ' (' + E.hits(f) + '× ' + E.needRaw(f) + '+' + (f.plus ? ' with Dubbele Dosis' : '') + '). Je Weet Niet makes them roll all again.';
    if (r.kind === 'lethal') return 'This attack Knocks Out ' + E.nm(me.active) + '. Nog Niet Klaar keeps it in with 10 HP.';
    if (r.kind === 'damaged') return E.nm(me.active) + ' took ' + (f.calc ? f.calc.total : 0) + ' damage.' + (r.options.some((o) => o.id === 'aansteker') ? ' Aansteker puts 20 damage on ' + E.nm(att.active) + '.' : '');
    if (r.kind === 'snelle') { const top = s.queue[0].chain.slice(-1)[0]; return s.players[top.p].name + ' plays ' + E.def(top.id).name + ': ' + E.def(top.id).text; }
    if (r.kind === 'ownDice') return 'You rolled ' + f.dice.join(' · ') + ' (' + E.hits(f) + '× ' + E.needRaw(f) + '+). Lucky Cóin lets you roll 1 of them again.';
    if (r.kind === 'ownPiecie') return 'You play ' + E.nm(f.card) + ': ' + E.def(f.card).text + ' Dubbele Temmings makes it happen twice.';
    if (r.kind === 'drew') return att.name + ' drew ' + (f.drew || 0) + ' with ' + E.nm(f.card) + '. Gevalletje Klakkeloos lets you draw the same number.';
    return 'Your Active was Knocked Out. Ff Haaltje Nemen lets you draw 1.';
  }

  UI.reactSheet = function () {
    const s = UI.st.g, r = E.reactInfo(s), me = s.players[r.player];
    const shown = r.kind === 'piecie' || r.kind === 'drew' ? '<div class="cardwrap">' + UI.holoCard(s.flow.card) + '</div>' : '';
    const opts = r.options.map((o) => '<button class="pickbtn" data-do="use" data-id="' + o.id + '">' + UI.card(o.card, '120px') +
      '<span class="btn primary small">Play' + (o.cost ? ' · pay ' + o.cost : '') + '</span></button>').join('');
    const h = '<h2>Respond?</h2><p>' + esc(context(s, r)) + '</p>' + shown + '<p class="label">Your Snelle</p><div class="picks">' + opts + '</div>' +
      '<div class="row"><button class="btn ghost" data-do="pass">Pass</button></div>';
    const play = (id, target) => UI.flow.pay('Pay for ' + E.nm(id), E.def(id).cost || 0, 'all',
      (pay) => UI.dispatch({ type: 'respond', use: id, pay, target }), () => UI.reactSheet());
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

  /* DJ 80/20, Draaitafels, Lucky Cóin: what the dice are for, what they give now, and per die what a reroll could change
     (Gandalf, 19 Dec 2026). Tap a die to roll it again, or keep them. */
  UI.rerollSheet = function () {
    const s = UI.st.g, f = s.flow, help = UI.diceHelp(s) || { perDie: [] };
    const last = f.dice.length - 1, can = (i) => !f.combo || i === last;
    const dice = f.dice.map((d, i) => '<div class="rr-die"><button class="die' + (E.isHit(f, d) ? ' hit' : '') + '" data-do="die" data-i="' + i + '"' + (can(i) ? '' : ' disabled') +
      ' aria-label="Roll the ' + d + ' again">' + d + '</button>' + (help.perDie[i] && can(i) ? '<small>' + esc(help.perDie[i]) + '</small>' : '') + '</div>').join('');
    const src = help.name ? '<p class="rr-src"><b>' + esc(help.name) + '</b> ' + esc(help.text) + '</p>' : '';
    const rows = help.rows ? '<ul class="rr-rows">' + help.rows.map((r) => '<li class="rr-row' + (r.now ? ' now' : '') + '"><b>' + r.from + (r.to !== r.from ? '–' + r.to : '') + '</b> ' + esc(r.what) + '</li>').join('') + '</ul>' : '';
    const how = f.combo ? 'Tap the last die to roll it again.' : 'Tap a die to roll it again; the new result counts.' + (f.plus ? ' Dubbele Dosis: +' + f.plus + ' on every die.' : '');
    const h = '<h2>' + esc(E.rerollName(s.queue[0])) + '</h2>' + src + rows + (help.now ? '<p class="rr-now">' + esc(help.now) + '</p>' : '') +
      '<div class="dice">' + dice + '</div><p class="rr-how">' + esc(how) + '</p><div class="row"><button class="btn ghost" data-do="keep">Keep them</button></div>';
    UI.openSheet(h, {
      die: (el) => { UI.closeSheet(); UI.dispatch({ type: 'reroll', die: +el.dataset.i }); },
      keep: () => { UI.closeSheet(); UI.dispatch({ type: 'reroll', die: null }); }
    }, { dismiss: false, kind: 'queue' });
  };

  const CHOOSE = {
    mouse: ['Mouse', 'Pick a Digital Mosje from your deck. It goes into your hand.'],
    keyboard: ['Keyboard', 'Pick a Digital Mosje from your deck. It goes into your hand.'],
    tempiecie: ['TemPiecie', 'Pick a Piecie from your discard pile. It goes back into your hand.'],
    jantje: ['Jantje Jantje...', 'Their hand. Pick 1 Piecie or Snelle: they discard it.'],
    stookerino: ['Stookerino', 'Pick 1 card from your hand to discard.'],
    larry: ['Larry', 'Bad trip. Pick 1 card from your hand to discard.'],
    look: ['Bluf', 'Their hand.'],
    chefs: ['Chef’s Special', 'Their hand.'],
    sleuteltje: ['Sleuteltje Bijmaken', 'Pick a tool from your deck.'],
    'sleuteltje-mosje': ['Sleuteltje Bijmaken', 'Pick the Mosje that gets the tool.'],
    stepchart: ['Stepchart', 'The top 3 cards of your deck. Pick the one to put on top.'],
    stepchart2: ['Stepchart', 'Pick the card to put second.'],
    magicprompt: ['MagicPrompt', 'Pick a tool from your deck. It goes into your hand.'],
    'zwoele-ming-power': ['Zwoele Ming Power', 'Pick a Place from your deck. It goes into your hand.'],
    'night-vision': ['Night Vision', 'Their hand.'],
    minimap: ['Minimap', 'The top 3 cards of your deck. Pick the one to put on top.'],
    minimap2: ['Minimap', 'Pick the card to put second.'],
    turblow: ['Turblow', 'Pick a tool from your deck. It goes onto your Aad.'],
    teacher: ['Cless, The Teacher', 'You may discard 1 card from your hand. If you do, draw 1.'],
    punto: ['Punto Banco', 'You may discard 1 card from your hand. If you do, draw 1.'],
    luckypull: ['Lucky Pull', 'The top card of your deck. A Mosje or Special Energy may go into your hand.'],
    homeschool: ['Homeschool', 'The top card of your deck. Pick it to put it on the bottom, or leave it.']
  };
  UI.chooseSheet = function () {
    const s = UI.st.g, q = s.queue[0], [title, text] = CHOOSE[q.kind];
    const cards = (q.show || q.options).map((u) => findCard(s, u)).filter(Boolean);
    const picks = cards.map((c) => {
      const ok = q.options.indexOf(c.uid) >= 0;
      return '<button class="pickbtn' + (ok ? '' : ' dim') + '" data-do="pick" data-uid="' + c.uid + '"' + (ok ? '' : ' disabled') + '>' + UI.card(c, '110px') + '</button>';
    }).join('');
    const none = q.optional ? '<div class="row"><button class="btn ' + (q.options.length ? 'ghost' : 'primary') + '" data-do="none">' + (q.options.length ? 'Pick nothing' : 'OK') + '</button></div>' : '';
    UI.openSheet('<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="picks">' + picks + '</div>' + none, {
      pick: (el) => { UI.closeSheet(); UI.dispatch({ type: 'choose', uid: el.dataset.uid }); },
      none: () => { UI.closeSheet(); UI.dispatch({ type: 'choose', uid: null }); }
    }, { dismiss: false, kind: 'queue' });
  };
})(window.UI, window.MosjesEngine);
