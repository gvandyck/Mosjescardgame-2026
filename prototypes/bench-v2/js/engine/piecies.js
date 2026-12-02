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

  P['te-hard-gaan'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; a.boosts.push(['Te Hard Gaan', 20]); E.putDamage(s, a, 10, f.p); log(s, f, E.nm(a) + "'s attacks do +20 this turn; it takes 10 damage."); }
  };
  P['super-saiyan-mos'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; a.boosts.push(['Super Saiyan Mos', 30]); log(s, f, E.nm(a) + "'s attacks do +30 this turn."); }
  };
  P['laat-me-chillen'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) { const a = s.players[f.p].active; a.chillOn = s.turn + 1; log(s, f, E.nm(a) + ' takes 20 less damage from attacks next turn.'); }
  };
  P['kleine-taks'] = {
    check(s, p, res) {
      if (!opp(s, p).bench.length) return 'Your opponent has no Benched Mosjes';
      if (E.placeIs(s, 'zo-is-natuur')) return 'Zo is Natuur: no damage on Benched Mosjes';
      res.targetSide = 'opp'; res.targets = opp(s, p).bench.map((m) => m.uid); return '';
    },
    run(s, f) { const t = tgt(s, f); E.putDamage(s, t, 20, f.p); log(s, f, E.nm(t) + ' (Bench) takes 20 damage.'); }
  };
  P['rebouleh'] = {
    check(s, p, res) {
      const pl = s.players[p], basics = pl.hand.filter((c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic');
      if (!basics.length) return 'Needs a Basic Energy in your hand';
      if (!pl.bench.length) return 'Needs a Benched Mosje';
      res.targets = pl.bench.map((m) => m.uid); res.energyFromHand = basics.map((c) => c.uid); return '';
    },
    run(s, f) {
      const t = tgt(s, f), en = E.takeFromHand(s.players[f.p], f.a.energyUid);
      t.energy.push(en);
      const d = E.putDamage(s, t, 10, f.p);
      log(s, f, E.nm(en) + ' goes onto ' + E.nm(t) + (d ? '; it takes 10 damage.' : '.'));
    }
  };
  P['kan-het'] = {
    check(s, p, res) { res.targets = own(s, p).map((m) => m.uid); return ''; },
    run(s, f) { f.stage = 'kanhet'; E.rollDice(s, 1, 5, 'Kan het?!'); },
    after(s, f) {
      const t = tgt(s, f);
      if (!t) return;
      if (E.hits(f)) { const h = E.heal(t, 40); log(s, f, 'KAN HET! ' + E.nm(t) + ' heals ' + h + '.'); }
      else if (E.putDamage(s, t, 10, f.p)) log(s, f, 'Nope. ' + E.nm(t) + ' takes 10 damage.');
    }
  };
  const heal = (n, coert) => ({
    check(s, p, res) {
      const ok = own(s, p).filter((m) => m.damage > 0 && (n !== 30 || E.def(m).type === 'Physical'));
      if (!ok.length) return n === 30 ? 'None of your Physical Mosjes has damage' : 'None of your Mosjes has damage';
      res.targets = ok.map((m) => m.uid); return '';
    },
    run(s, f) { const t = tgt(s, f), h = E.heal(t, coert && E.isFriend(t, ['Coert']) ? coert : n); log(s, f, E.nm(t) + ' heals ' + h + '.'); }
  });
  P['protein-shake'] = heal(30);
  P['texas-pizza'] = heal(20, 40);
  P['harde-didde'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => E.hpLeft(m) <= 30);
      if (!ok.length) return 'None of their Mosjes has 30 HP or less left';
      res.targetSide = 'opp'; res.targets = ok.map((m) => m.uid); return '';
    },
    run(s, f) { const t = tgt(s, f); if (t && E.hpLeft(t) <= 30) { t.damage = E.maxHp(t); log(s, f, 'Harde Didde: ' + E.nm(t) + ' is done.'); } }
  };
  P['slecht-gezet'] = {
    check: (s) => (!s.place ? 'There is no Place in play' : E.placeLocked(s) ? 'Shhh, popo komt!: the Place can’t be destroyed now' : ''),
    run(s, f) { s.players[s.place.owner].discard.push({ uid: s.place.uid, id: s.place.id }); log(s, f, E.nm(s.place) + ' is destroyed.'); s.place = null; }
  };
  P['shhh-popo'] = {
    check: () => '',
    run(s, f) { s.lasting.push({ uid: f.card.uid, id: f.card.id, owner: f.p, until: s.turn + 2 }); f.keep = true; log(s, f, 'Shhh, popo komt!: no Places played or destroyed until the end of ' + s.players[f.p].name + "'s next turn."); }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
