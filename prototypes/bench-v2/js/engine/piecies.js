/* Bench v2 engine: every Piecie. E.PIECIES[id] = { check(s, p, res, inst) → reason or '' (fills res.targets / res.targetSide),
   run(s, f) → what it does (f = the piecie flow: f.card, f.a, f.p) }. A run may set f.keep (tools, lasting cards)
   or f.stage ('kanhet', 'chosen') to wait for dice or a choice. Texts: deck.json. */
(function (E) {
  'use strict';
  const P = E.PIECIES = {};
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const opp = (s, p) => s.players[E.other(p)];
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const HANDS_OFF = 'Afblijven!: their Mosjes can’t be touched';

  P['te-hard-gaan'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; a.boosts.push(['Te Hard Gaan', 40]); const hurt = E.putDamage(s, a, 10, f.p); log(s, f, E.nm(a) + "'s attacks do +40 this turn" + (hurt ? '; it takes 10 damage.' : '.')); }
  };
  P['super-saiyan-mos'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; a.boosts.push(['Super Saiyan Mos', 60]); log(s, f, E.nm(a) + "'s attacks do +60 this turn."); }
  };
  P['laat-me-chillen'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; const on = s.turn + 1; a.chillN = a.chillOn === on ? (a.chillN || 1) + 1 : 1; a.chillOn = on; log(s, f, E.nm(a) + ' takes ' + E.chillCut(a) + ' less damage from attacks next turn.'); }
  };
  E.KLEINE_TAKS_N = 30;   // Gandalf, 2 Jan 2027: free and half the damage (was 60 for 1 Energy); the bot reads it
  P['kleine-taks'] = {
    check(s, p, res) {
      if (E.handsOff(s, opp(s, p))) return HANDS_OFF;
      res.targetSide = 'opp'; res.targets = E.mosjesOf(opp(s, p)).filter((m) => !E.bankSafe(s, m, p)).map((m) => m.uid);
      return res.targets.length ? '' : 'Your opponent has no Mosjes';
    },
    run(s, f) {
      const t = tgt(s, f);
      if (E.putDamage(s, t, E.KLEINE_TAKS_N, f.p)) log(s, f, E.nm(t) + (E.onBench(s, t) ? ' (de Bank)' : '') + ' takes ' + E.KLEINE_TAKS_N + ' damage.');
    }
  };
  /* Rebouleh (Gandalf 5 Dec 2026, "hyper" like a Red Bull): your Active may attack twice this turn; sugar crash: it can't attack
     during your next turn. Any attack, the same one twice too. */
  /* ownX2: after Dubbele Dosis it does its own doubling (one more attack), instead of running a second time. */
  E.drinkUp = (m, s, f) => { m.hyperOn = s.turn; m.extraAttack = true; m.extraMore = f.card.x2 ? 1 : 0; };
  E.hyperN = (m) => (m.extraMore ? '3 times' : 'twice');
  P['rebouleh'] = {
    ownX2: true,
    check(s, p) {
      const m = s.players[p].active;
      if (!m) return 'Needs an Active Mosje';
      if (s.turn === 1) return 'The first player can’t attack on turn 1';
      if (m.hyperOn === s.turn) return E.nm(m) + ' is already hyper';
      if (m.crashOn === s.turn) return E.nm(m) + ' has a sugar crash this turn';
      if (m.tiredOn === s.turn || m.pizzaOn === s.turn) return E.nm(m) + ' can’t attack this turn';
      return '';
    },
    run(s, f) {
      const m = s.players[f.p].active;
      E.drinkUp(m, s, f); m.crashOn = s.turn + 2;
      log(s, f, E.nm(m) + ' is hyper: it may attack ' + E.hyperN(m) + ' this turn, then can’t attack during your next turn.');
    }
  };

  P['kan-het'] = {
    check(s, p, res) { res.targets = own(s, p).map((m) => m.uid); return ''; },
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 5, 'Kan het?!'); },
    after(s, f) {
      const t = tgt(s, f);
      if (!t) return;
      if (E.hits(f)) { const h = E.heal(t, 120); log(s, f, 'KAN HET! ' + E.nm(t) + ' heals ' + h + '.'); }
      else if (E.putDamage(s, t, 10, f.p)) log(s, f, 'Nope. ' + E.nm(t) + ' takes 10 damage.');
    }
  };
  const heal = (n, type) => ({
    check(s, p, res) {
      const ok = own(s, p).filter((m) => m.damage > 0 && (!type || E.def(m).type === type));
      if (!ok.length) return type ? 'None of your ' + type + ' Mosjes has damage' : 'None of your Mosjes has damage';
      res.targets = ok.map((m) => m.uid); return '';
    },
    run(s, f) { const t = tgt(s, f), h = E.heal(t, n); log(s, f, E.nm(t) + ' heals ' + h + '.'); }
  });
  P['protein-shake'] = heal(90, 'Physical');
  /* Texas Pizza (Gandalf, 24 Dec 2026): first eat, then fight. It was "60, a Coert 120" and free of that. pizzaOn is its own
     field, so it never moves a Tikker or a sugar crash. */
  E.pizzaHeals = (m) => (E.isFriend(m, ['Coert', 'Gandoe']) ? m.damage : 90);   // the bot reads it
  P['texas-pizza'] = {
    check: heal(90).check,
    run(s, f) {
      const t = tgt(s, f);
      log(s, f, E.nm(t) + ' heals ' + E.heal(t, E.pizzaHeals(t)) + ' and can’t attack this turn.');
      t.pizzaOn = s.turn;
    }
  };
  E.HARDE_DIDDE_N = 20;   // Gandalf, 2 Jan 2027: was 60 (24 Dec 2026), before that 30
  P['harde-didde'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => E.hpLeft(m) <= E.HARDE_DIDDE_N);
      if (!ok.length) return 'None of their Mosjes has ' + E.HARDE_DIDDE_N + ' HP or less left';
      if (E.handsOff(s, opp(s, p))) return HANDS_OFF;
      res.targetSide = 'opp'; res.targets = ok.map((m) => m.uid); return '';
    },
    run(s, f) { const t = tgt(s, f); if (t && E.hpLeft(t) <= E.HARDE_DIDDE_N) { t.damage = E.maxHp(t); log(s, f, 'Harde Didde: ' + E.nm(t) + ' is done.'); } }
  };
  P['slecht-gezet'] = {
    check: (s, p) => (!E.placeOf(s, E.other(p)) ? 'Your opponent has no Place in play' : E.placeLocked(s) ? 'Shhh, popo komt!: the Place can’t be destroyed now' : ''),
    run: (s, f) => E.FX.destroyPlace(s, f.p, E.other(f.p))
  };
  P['shhh-popo'] = {
    check: () => '',
    run(s, f) { s.lasting.push(E.altOn(f.card, { uid: f.card.uid, id: f.card.id, owner: f.p, until: s.turn + 2 })); f.keep = true; log(s, f, 'Shhh, popo komt!: no Places played or destroyed until the end of ' + s.players[f.p].name + "'s next turn."); }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
