/* Bench v2 engine: Blikje Monsteros and five more Piecies of 7 Dec 2026 (texts: deck.json; shape: see piecies.js). */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const opp = (s, p) => s.players[E.other(p)];
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };
  const heals = (s, f, t, n) => log(s, f, E.nm(t) + ' heals ' + E.heal(t, n) + '.');
  const pick = (list, res, why) => { if (!list.length) return why; res.targets = list.map((m) => m.uid); return ''; };

  /* Blikje Monsteros: the other energy drink (Gandalf: "a variant of Redbouleh"). Same rules for who can drink;
     no sugar crash, you pay 20 damage at the end of the turn instead. */
  P['blikje-monsteros'] = {
    check: (s, p, res) => P['rebouleh'].check(s, p, res),
    run(s, f) {
      const m = s.players[f.p].active;
      m.hyperOn = s.turn; m.extraAttack = true;
      E.laterDamage(m, 20, 'Blikje Monsteros');
      log(s, f, E.nm(m) + ' may attack twice this turn; it takes ' + m.endDamage + ' damage at the end of the turn.');
      if (E.isFriend(m, ['Youri'])) draws(s, f, 1);
    }
  };

  P['broodje-doner'] = {
    check: (s, p, res) => pick(own(s, p).filter((m) => m.damage > 0 && E.energyOn(m) >= 3), res, 'None of your Mosjes has damage and 3 Energy'),
    run(s, f) { heals(s, f, tgt(s, f), 120); }
  };

  /* Chef's Special: with a Ronald of your own in play you also see their hand. */
  P['chefs-special'] = {
    check: (s, p, res) => pick(own(s, p).filter((m) => m.damage > 0), res, 'None of your Mosjes has damage'),
    run(s, f) {
      const o = opp(s, f.p), chef = own(s, f.p).some((m) => E.isFriend(m, ['Ronald']));
      const piecies = o.hand.filter((c) => E.def(c).kind === 'piecie').length;
      heals(s, f, tgt(s, f), chef ? Math.min(150, Math.max(30, 30 * piecies)) : 30);
      if (!chef || !o.hand.length) return;
      log(s, f, s.players[f.p].name + ' looks at ' + o.name + '’s hand.');
      f.stage = 'chosen';
      E.ask(s, f.p, 'chefs', { show: o.hand.map((c) => c.uid), from: 'oppHand', optional: true });
    },
    after() {}
  };

  E.DIKKE_TAKS_N = 50;   // 24 Dec 2026: was 30; the bot reads it
  P['dikke-taks'] = {
    check: (s, p) => (E.mosjesOf(opp(s, p)).length ? '' : 'Your opponent has no Mosjes'),
    run(s, f) {
      E.mosjesOf(opp(s, f.p)).forEach((m) => { if (E.putDamage(s, m, E.DIKKE_TAKS_N, f.p)) log(s, f, E.nm(m) + ' takes ' + E.DIKKE_TAKS_N + ' damage.'); });
      draws(s, f, 1);
    }
  };

  /* Dubbele Dosis: every die of the next attack roll of this turn counts as a 6 (E.sixes, damage.js; not Full Combo). */
  const helped = (m) => E.def(m).attacks.some((a) => { const d = E.diceOf(m, a); return d && !d.combo && !d.reveal; });
  P['dubbele-dosis'] = {
    check(s, p) {
      if (s.turn === 1) return 'The first player can’t attack on turn 1';
      if (!own(s, p).some(helped)) return 'None of your Mosjes has a dice attack it helps';
      if (s.players[p].dosisOn === s.turn) return 'Dubbele Dosis is already working';
      return '';
    },
    run(s, f) { s.players[f.p].dosisOn = s.turn; log(s, f, 'Dubbele Dosis: every die of the next attack roll this turn counts as a 6.'); }
  };

  /* Warm Kannetje Melk, the sour twin of Kannetje Melk (Gandalf, 7 Dec 2026). The same attack lock as Lichten Uit,
     so retreating gets rid of it. No two Mosjes have attacks of equal cost; on a tie the later one counts. */
  E.dearestAttack = (m) => E.def(m).attacks.reduce((best, a) => (a.cost.length >= best.cost.length ? a : best));
  E.WARM_MELK_N = 30;   // 18 Dec 2026: tripled (was 10); the bot reads it
  P['warm-kannetje-melk'] = {
    check(s, p) {
      const m = opp(s, p).active;
      if (!m) return 'Your opponent has no Active';
      if (E.handsOff(s, opp(s, p))) return 'Afblijven!: their Mosjes can’t be touched';
      if (m.lock && m.lock.turn === s.turn + 1 && m.lock.name === E.dearestAttack(m).name) return 'That attack is already blocked';
      return '';
    },
    run(s, f) {
      const m = opp(s, f.p).active, name = E.dearestAttack(m).name;
      if (E.putDamage(s, m, E.WARM_MELK_N, f.p)) log(s, f, E.nm(m) + ' takes ' + E.WARM_MELK_N + ' damage.');
      m.lock = { name, turn: s.turn + 1, from: 'Warm Kannetje Melk' };
      log(s, f, E.nm(m) + ' can’t use ' + name + ' during its next turn.');
    }
  };

  /* Afblijven!: see E.handsOff (core.js). From now until your next turn starts. */
  P['afblijven'] = {
    check: (s, p) => (E.handsOff(s, s.players[p]) ? 'Afblijven! is already working' : ''),
    run(s, f) {
      const pl = s.players[f.p];
      pl.handsOffUntil = s.turn + 1;
      log(s, f, 'Afblijven!: until ' + pl.name + '’s next turn only attack damage can touch their Mosjes.');
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
