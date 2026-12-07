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
  const hurts = (s, f, t, n) => { if (E.putDamage(s, t, n, f.p)) log(s, f, E.nm(t) + ' takes ' + n + ' damage.'); };
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };

  /* Dice cards use stage 'kanhet': effects.js then calls after() once the dice are final (rerolls done). */
  const dice = (need, label, after) => ({ check: anyOwn, run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, need, label); }, after });

  /* Larry / Zegeltje: 1–2 bad, 3–4 fine, 5–6 great. A "hit" (3+) is what a reroll keeps. */
  P['larry-zegeltje'] = dice(3, 'Larry / Zegeltje', (s, f) => {
    if (f.choice) {
      const pl = s.players[f.p], c = E.takeFromHand(pl, f.choice);
      pl.discard.push(c);
      log(s, f, pl.name + ' discards ' + E.nm(c) + '.');
      return;
    }
    const t = tgt(s, f), d = f.dice[0], hand = s.players[f.p].hand;
    if (!t) return;
    if (d >= 5) { heals(s, f, t, 40); draws(s, f, 2); return; }
    if (d >= 3) { heals(s, f, t, 20); return; }
    hurts(s, f, t, 30);
    if (!hand.length) return;
    f.stage = 'chosen';
    E.ask(s, f.p, 'larry', { options: hand.map((c) => c.uid), from: 'ownHand' });
  });

  P['pot-of-weed'] = {
    check: (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty'),
    run(s, f) { draws(s, f, 2); }
  };

  /* Gandalf, 7 Dec 2026: with Zo is Natuur, a Mosje on de Bank takes no damage from this (3 cards for free). Keep it that way. */
  P['stripje-bennies'] = {
    check: (s, p, res) => (s.players[p].deck.length ? anyOwn(s, p, res) : 'Your deck is empty'),
    run(s, f) { hurts(s, f, tgt(s, f), 20); draws(s, f, 3); }
  };

  /* Tikker: tiredOn is its own field, so it never moves or clears a Redbouleh sugar crash. */
  P['tikker'] = {
    check: hurtOwn,
    run(s, f) {
      const t = tgt(s, f);
      heals(s, f, t, 40);
      t.tiredOn = s.turn + 2;
      log(s, f, E.nm(t) + ' can’t attack during your next turn.');
    }
  };

  P['grammetje-pieter'] = dice(4, 'Grammetje Pieter', (s, f) => {
    const t = tgt(s, f);
    if (!t) return;
    if (E.hits(f)) heals(s, f, t, 30); else hurts(s, f, t, 20);
  });

  /* Sleutelpuntje: +30 now; the 20 lands in finishTurn (setup.js), on that Mosje wherever it is by then. */
  P['sleutelpuntje'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) {
      const a = s.players[f.p].active;
      a.boosts.push(['Sleutelpuntje', 30]);
      E.laterDamage(a, 20, 'Sleutelpuntje');
      log(s, f, E.nm(a) + '’s attacks do +30 this turn; it takes ' + a.endDamage + ' damage at the end of the turn.');
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
