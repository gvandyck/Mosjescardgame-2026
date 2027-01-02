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
  /* Doorroken (Gandalf, 20 Dec 2026): one joint in three stages. Dikke Jonko → Affoe → Straffoe; each heals less and fetches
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
  P['affoe'] = healThenFetch('affoe', 'Affoe', 20, 'straffoe', 'Straffoe');
  P['straffoe'] = {
    check(s, p, res) { if (!s.players[p].active) return 'No Active'; res.targets = own(s, p).map((m) => m.uid); return ''; },
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 4, 'Straffoe'); },
    after(s, f) {
      const t = tgt(s, f), a = s.players[f.p].active;
      if (E.hits(f)) { if (t) log(s, f, E.nm(t) + ' heals ' + E.heal(t, 10) + '.'); }
      else if (a && E.putDamage(s, a, 10, f.p)) log(s, f, E.nm(a) + ' takes 10 damage.');
    }
  };

  /* Minimap: their Active switches with one of theirs on de Bank (SWITCH; it was "the top 3 cards back in any order" until 24 Dec 2026). */
  P['minimap'] = {
    check(s, p, res) {
      if (!opp(s, p).active || !opp(s, p).bench.length) return 'Your opponent has no Mosjes on de Bank';
      if (E.handsOff(s, opp(s, p))) return 'Afblijven!: their Mosjes can’t be touched';
      res.targetSide = 'opp'; res.targets = opp(s, p).bench.map((m) => m.uid); return '';
    },
    run(s, f) { E.FX.switchOpp(s, f.p, f.a.target, 'Minimap'); }
  };
  /* Call of the Welloes (Gandalf, 2 Jan 2027; a wink to Call of the Haunted): one of your Knocked Out Mosjes comes back from their
     Knock Out row onto your Bank, fresh, with this card on it as a tool. They lose that Knock Out. The two are linked: the Mosje
     goes down → the card is discarded with it (checkKOs); the card leaves it → E.welloeLink Knocks the Mosje Out. */
  P['call-of-the-welloes'] = {
    check(s, p, res) {
      if (!opp(s, p).ko.length) return 'None of your Mosjes is Knocked Out';
      if (s.players[p].bench.length >= 3) return 'De Bank is full';
      res.targets = null; return '';
    },
    run(s, f) { f.stage = 'chosen'; E.ask(s, f.p, 'call-of-the-welloes', { options: opp(s, f.p).ko.map((c) => c.uid), from: 'ko' }); },
    after(s, f) {
      const row = opp(s, f.p).ko, m = E.toPlay(row.splice(row.findIndex((c) => c.uid === f.choice), 1)[0]);
      m.tools.push(f.card); m.calledBy = f.card.uid; f.keep = true;
      s.players[f.p].bench.push(m);
      log(s, f, 'Call of the Welloes: ' + E.full(m) + ' comes back from the Welloe pile onto de Bank.');
    }
  };
  E.welloeLink = function (s) {
    s.players.forEach((pl, p) => E.mosjesOf(pl).forEach((m) => {
      if (!m.calledBy || m.tools.some((t) => t.uid === m.calledBy)) return;
      m.calledBy = null; m.damage = Math.max(m.damage, E.maxHp(m));
      E.log(s, 'Call of the Welloes is gone: ' + E.nm(m) + ' goes back to the Welloe pile.', { p });
    }));
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
