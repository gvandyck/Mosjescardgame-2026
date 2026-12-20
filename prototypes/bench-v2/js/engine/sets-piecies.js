/* Bench v2 engine: the Piecies of 9 Dec 2026 that are not tools (texts: deck.json; shape: see piecies.js). "Play only with a Gandoe
   in play" is checked for every card in legal.js (playWith). The set tools are in piecies-2.js; their effects in sets.js. */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const opp = (s, p) => s.players[E.other(p)];
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };
  const deckOk = (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty');

  /* Search the deck for a card (MagicPrompt: a tool; Zwoele Ming Power: a Place), show it, into the hand, shuffle. */
  const search = (kind, label, test) => ({
    check: deckOk,
    run(s, f) {
      const ok = s.players[f.p].deck.filter(test);
      if (!ok.length) { log(s, f, label + ': no ' + kind + ' in the deck.'); E.shuffleDeck(s, f.p); return; }
      f.stage = 'chosen'; E.ask(s, f.p, f.card.id, { options: ok.map((c) => c.uid), from: 'deck' });
    },
    after(s, f) {
      const pl = s.players[f.p], c = pl.deck.splice(pl.deck.findIndex((x) => x.uid === f.choice), 1)[0];
      pl.hand.push(c); E.shuffleDeck(s, f.p);
      log(s, f, label + ' finds ' + E.full(c) + ' and puts it into the hand.');
    }
  });
  P['magicprompt'] = search('tool', 'MagicPrompt', E.isTool);
  P['zwoele-ming-power'] = search('Place', 'Zwoele Ming Power', (c) => E.def(c).kind === 'place');

  P['roast-boekje'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) {
      const o = opp(s, f.p), c = o.hand.splice(Math.floor(E.rand(s) * o.hand.length), 1)[0];
      o.discard.push(c);
      log(s, f, 'Roast-boekje: ' + o.name + ' discards ' + E.nm(c) + ' (random).');
    }
  };
  P['night-vision'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) {
      log(s, f, s.players[f.p].name + ' looks at ' + opp(s, f.p).name + '’s hand.');
      f.stage = 'chosen'; E.ask(s, f.p, 'night-vision', { show: opp(s, f.p).hand.map((c) => c.uid), from: 'oppHand', optional: true });
    },
    after() {}
  };
  P['track-highscore'] = { check: deckOk, run(s, f) { draws(s, f, 1); } };
  P['boosterpackkie'] = {
    check: deckOk,
    run(s, f) { draws(s, f, 1); f.stage = 'kanhet'; E.rollDice(s, 1, 5, 'Boosterpackkie'); },
    after(s, f) { if (E.hits(f)) draws(s, f, 1); else log(s, f, 'Boosterpackkie: no extra card.'); }
  };

  /* Dobbeltje: 1–2 bad, 3–6 good (a "hit" is 3+, so a reroll keeps the good side). */
  P['a-mili'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 3, 'Dobbeltje'); },
    after(s, f) {
      const a = s.players[f.p].active;
      if (!a) return;
      if (E.hits(f)) { a.boosts.push(['Dobbeltje', 60]); log(s, f, E.nm(a) + '’s attacks do +60 this turn.'); }
      else if (E.putDamage(s, a, 10, f.p)) log(s, f, E.nm(a) + ' takes 10 damage.');
    }
  };
  /* Doorroken (Gandalf, 20 Dec 2026): one joint in three stages. Dikke Jonko → Affoe → Straffoe; each heals less and fetches
     the next stage from the deck (the search above, filtered to one card name). Straffoe, the last bit: a die (like Kan het?!). */
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const healThenFetch = (label, n, next, nextName) => {
    const fetch = search(nextName, label, (c) => c.id === next);
    return {
      check(s, p, res) { res.targets = own(s, p).map((m) => m.uid); return ''; },
      run(s, f) {
        const t = tgt(s, f);
        if (t) log(s, f, E.nm(t) + ' heals ' + E.heal(t, n) + '.');
        fetch.run(s, f);
      },
      after: fetch.after
    };
  };
  P['dikke-jonko'] = healThenFetch('Dikke Jonko', 40, 'affoe', 'Affoe');
  P['affoe'] = healThenFetch('Affoe', 20, 'straffoe', 'Straffoe');
  P['straffoe'] = {
    check(s, p, res) { if (!s.players[p].active) return 'No Active'; res.targets = own(s, p).map((m) => m.uid); return ''; },
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 4, 'Straffoe'); },
    after(s, f) {
      const t = tgt(s, f), a = s.players[f.p].active;
      if (E.hits(f)) { if (t) log(s, f, E.nm(t) + ' heals ' + E.heal(t, 10) + '.'); }
      else if (a && E.putDamage(s, a, 10, f.p)) log(s, f, E.nm(a) + ' takes 10 damage.');
    }
  };

  /* Minimap: the top 3 back in the order picked (first pick = the new top card), like Stepchart (Widestance). */
  function order(s, f) {
    const pl = s.players[f.p], left = f.top.filter((u) => f.order.indexOf(u) < 0);
    if (left.length > 1) { f.stage = 'chosen'; E.ask(s, f.p, f.order.length ? 'minimap2' : 'minimap', { options: left, from: 'deck' }); return; }
    const all = f.order.concat(left), cards = all.map((u) => pl.deck.find((c) => c.uid === u));
    pl.deck.splice(0, all.length);
    pl.deck.unshift.apply(pl.deck, cards);
    log(s, f, 'Minimap: ' + pl.name + ' puts the top ' + all.length + ' cards back in a new order.');
  }
  P['minimap'] = {
    check: (s, p) => (s.players[p].deck.length >= 2 ? '' : 'Fewer than 2 cards in your deck'),
    run(s, f) { f.top = s.players[f.p].deck.slice(0, 3).map((c) => c.uid); f.order = []; order(s, f); },
    after(s, f) { f.order.push(f.choice); order(s, f); }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
