/* Bench v2 engine: the Substance Piecies of 7 Dec 2026 (texts: deck.json; shape: see piecies.js). */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const anyOwn = (s, p, res) => { res.targets = own(s, p).map((m) => m.uid); return ''; };
  const hurtOwn = (s, p, res) => {
    const ok = own(s, p).filter((m) => m.damage > 0);
    if (!ok.length) return 'None of your Mosjes has damage';
    res.targets = ok.map((m) => m.uid); return '';
  };
  const heals = (s, f, t, n, lead) => log(s, f, (lead || '') + E.nm(t) + ' heals ' + E.heal(t, n) + '.');
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };


  /* Larry, Stripje Bennies, Grammetje Pieter (19 Dec 2026): go onto one of your Mosjes and work at the start of your
     next 3 turns (substance-ticks.js), then go to the discard pile. Larry and Grammetje roll each turn. */
  const lasting = (check) => ({ check, run(s, f) { E.putSub(s, f.p, tgt(s, f), f.card); f.keep = true; } });
  P['larry-zegeltje'] = lasting(anyOwn);

  P['pot-of-weed'] = {
    check: (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty'),
    run(s, f) { draws(s, f, 2); }
  };

  /* Gandalf, 7 Dec 2026: with Zo is Natuur, a Mosje on de Bank takes no damage from this. Keep it that way. */
  P['stripje-bennies'] = lasting((s, p, res) => (s.players[p].deck.length ? anyOwn(s, p, res) : 'Your deck is empty'));

  /* Tikker: tiredOn is its own field, so it never moves or clears a Redbouleh sugar crash. */
  P['tikker'] = {
    check: hurtOwn,
    run(s, f) {
      const t = tgt(s, f);
      heals(s, f, t, 120);
      t.tiredOn = s.turn + 2;
      log(s, f, E.nm(t) + ' can’t attack during your next turn.');
    }
  };

  P['grammetje-pieter'] = lasting(anyOwn);

  /* Sleutelpuntje: +60 now (18 Dec: +90, 19 Dec: +60); the 20 lands in finishTurn (setup.js), on that Mosje wherever it is by then. */
  P['sleutelpuntje'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) {
      const a = s.players[f.p].active;
      a.boosts.push(['Sleutelpuntje', 60]);
      E.laterDamage(a, 20, 'Sleutelpuntje');
      log(s, f, E.nm(a) + '’s attacks do +60 this turn; it takes ' + a.endDamage + ' damage at the end of the turn.');
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
