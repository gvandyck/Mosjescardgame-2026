/* Bench v2 engine: the Piecies of 9 Dec 2026 that are not tools (texts: deck.json; shape: see piecies.js). "Play only with a Gandoe
   in play" is checked for every card in legal.js (playWith). The set tools are in piecies-2.js; their effects in sets.js. */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const opp = (s, p) => s.players[E.other(p)];
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };
  const deckOk = (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty');

  /* TUTOR (effects-lib.js): the question has the card's own id. */
  P['magicprompt'] = E.FX.searchPiecie({ from: 'MagicPrompt', what: 'card', kind: 'magicprompt', secret: true, test: () => true });
  P['zwoele-ming-power'] = E.FX.searchPiecie({ from: 'Zwoele Ming Power', what: 'Place', kind: 'zwoele-ming-power', test: (c) => E.def(c).kind === 'place' });

  P['roast-boekje'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) { E.FX.discardRandom(s, f.p, 2, 'Roast-boekje'); }
  };
  P['night-vision'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) {
      log(s, f, s.players[f.p].name + ' looks at ' + opp(s, f.p).name + '’s hand.');
      f.stage = 'chosen'; E.ask(s, f.p, 'night-vision', { show: opp(s, f.p).hand.map((c) => c.uid), from: 'oppHand', optional: true });
      if (E.hasMosje(s.players[f.p], 'fps-coert')) draws(s, f, 1);   // 30 Dec 2026: the FPS duo
    },
    after() {}
  };
  /* Lichten Aan! (Gandalf, 2 Jan 2027, after Swords of Revealing Light): you see their hand, and they can't attack during their next
     3 turns (E.lightsLeft, legal.js). The card stays in play until the end of the third (E.finishTurn). */
  E.LIGHTS_TURNS = 3;
  P['lichten-aan'] = {
    check: (s, p) => (E.lightsLeft(s, E.other(p)) ? 'The lights are still on' : ''),
    run(s, f) {
      const o = opp(s, f.p);
      s.lasting.push(E.altOn(f.card, { uid: f.card.uid, id: f.card.id, owner: f.p, until: s.turn + 2 * E.LIGHTS_TURNS - 1 })); f.keep = true;
      log(s, f, 'Lichten Aan!: ' + o.name + ' can’t attack during their next ' + E.LIGHTS_TURNS + ' turns.');
      if (!o.hand.length) return;
      log(s, f, s.players[f.p].name + ' looks at ' + o.name + '’s hand.');
      f.stage = 'chosen'; E.ask(s, f.p, 'lichten-aan', { show: o.hand.map((c) => c.uid), from: 'oppHand', optional: true });
    },
    after() {}
  };
  P['track-highscore'] = { check: deckOk, run(s, f) { draws(s, f, 1); } };
  P['boosterpackkie'] = {
    check: (s, p) => (s.players[p].active ? deckOk(s, p) : 'No Active'),
    run(s, f) {   // the God Pack: Coert, KasteLuck's attack until 25 Dec 2026
      const a = s.players[f.p].active, n = 30 * E.FX.showTop(s, f.p, 3, 30, 'Boosterpekkie');
      if (n) { a.boosts.push(['Boosterpekkie', n]); log(s, f, E.nm(a) + '’s attacks do +' + n + ' this turn.'); }
    }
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
  /* Doorroken (Gandalf, 20 Dec 2026): one joint in three stages. Dikke Jonko → Affoe → Baffoe (was Straffoe until 29 Dec, id stays straffoe); each heals less and fetches
     the next stage from the deck (the search above, filtered to one card name). Straffoe, the last bit: a die (like Kan het?!). */
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const healThenFetch = (id, label, n, next, nextName) => {
    const fetch = E.FX.searchPiecie({ from: label, what: nextName, kind: id, test: (c) => c.id === next });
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
  P['dikke-jonko'] = healThenFetch('dikke-jonko', 'Dikke Jonko', 60, 'affoe', 'Affoe');
  P['affoe'] = healThenFetch('affoe', 'Affoe', 40, 'straffoe', 'Baffoe');
  P['straffoe'] = {
    check(s, p, res) { if (!s.players[p].active) return 'No Active'; res.targets = own(s, p).map((m) => m.uid); return ''; },
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 4, 'Baffoe'); },
    after(s, f) {
      const t = tgt(s, f), a = s.players[f.p].active;
      if (E.hits(f)) { if (t) log(s, f, E.nm(t) + ' heals ' + E.heal(t, 40) + '.'); }
      else if (a && E.putDamage(s, a, 10, f.p)) log(s, f, E.nm(a) + ' takes 10 damage.');
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
