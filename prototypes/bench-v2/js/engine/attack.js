/* Bench v2 engine: an attack, step by step (s.flow.kind = 'attack'). Each step may wait for a Snelle, a reroll or a choice;
   E.advance (flow.js) runs the next step once the queue is empty. RULES.md §7, §9. */
(function (E) {
  'use strict';

  E.declareAttack = function (s, a) {
    const p = s.current;
    const info = E.attackInfo(s, p)[a.index];
    if (!info || !info.ok) throw new Error(info ? info.reason : 'No such attack');
    const pl = s.players[p], opp = s.players[E.other(p)];
    const side = info.needs === 'oppBench' ? opp.bench : info.needs === 'ownBench' ? pl.bench : info.needs === 'ownAny' ? E.mostHurtFirst(pl) : [];
    if (side.length && !side.some((m) => m.uid === a.target)) a.target = side[0].uid;
    s.flow = { kind: 'attack', stage: 'trigger', index: a.index, target: a.target || null, attacker: pl.active.uid };
    pl.active.attackedOn = s.turn;   // Autoclicker
    const hyper = pl.active.hyperOn === s.turn && pl.active.extraAttack;
    if (hyper) pl.active.extraAttack = false;   /* Rebouleh: this attack doesn't end the turn */
    s.afterQueue = hyper ? null : 'endTurn';
    E.log(s, E.nm(pl.active) + ' attacks with ' + info.atk.name + (/!$/.test(info.atk.name) ? '' : '!'), { p });
  };

  const atkOf = (s, f) => E.def(s.players[s.current].active).attacks[f.index];

  E.ATTACK_STEPS = {
    trigger(s, f) {
      f.stage = 'roll';
      if (s.players[E.other(s.current)].active) E.offerReact(s, E.other(s.current), 'attack', {});
    },
    roll(s, f) {
      f.stage = 'damage';
      const atk = atkOf(s, f), dice = E.diceOf(s.players[s.current].active, atk);
      if (!dice) return;
      if (dice.reveal) { E.revealTop(s, f, atk); return; }   // God Pack (sets-attacks.js)
      const pl = s.players[s.current];
      if (pl.dosisOn === s.turn && !dice.combo) {
        f.plus = 2; pl.dosisOn = -1;
        E.log(s, 'Dubbele Dosis: +2 on every die of ' + atk.name + '.', { p: s.current });
      }
      E.rollDice(s, dice.n, dice.need, atk.name, dice.combo);
    },
    damage(s, f) {
      f.stage = 'apply';
      const p = s.current, att = s.players[p].active, def = s.players[E.other(p)].active;
      if (!att || !def) { f.calc = null; return; }
      f.calc = E.calcAttack(s, att, def, f.index, { hits: E.hits(f), protector: f.protector, minus: f.minus });
      if (!f.calc.noDamage && f.calc.total > 0 && f.calc.total >= E.hpLeft(def)) E.offerReact(s, E.other(p), 'lethal', {});
    },
    apply(s, f) {
      f.stage = 'effects';
      const p = s.current, def = s.players[E.other(p)].active;
      if (!f.calc || f.calc.noDamage || !def) return;
      if (f.nnk && f.calc.total >= E.hpLeft(def)) {
        def.damage = E.maxHp(def) - 10;
        E.log(s, E.mathLine(f.calc) + ', but Nog Niet Klaar: ' + E.nm(def) + ' stays in with 10 HP.', { p, big: true });
      } else {
        def.damage += f.calc.total;
        E.log(s, E.mathLine(f.calc) + ' damage to ' + E.nm(def) + '.', { p, big: true });
      }
      /* Redirected attack damage: it is not "put on" the attacker, so Afblijven! does not stop it. */
      const att = s.players[p].active;
      if (f.calc.back && att) {
        att.damage += f.calc.back;
        E.log(s, 'The Protector: ' + E.nm(att) + ' takes ' + f.calc.back + ' damage instead.', { p: E.other(p), big: true });
      }
      if (f.calc.total > 0) E.offerReact(s, E.other(p), 'damaged', {});
    },
    effects(s, f) {
      f.stage = 'ko';
      const p = s.current, att = s.players[p].active;
      if (att && att.uid === f.attacker) { sideEffects(s, p, atkOf(s, f), att, f); E.rugbybal(s, p, att, f.target); }
    },
    look(s, f) { f.stage = 'ko'; },
    ko(s) { s.flow = null; E.checkKOs(s); }
  };

  /* Basic Energy from the discard pile onto a Mosje (Aloha Tech Support, Grinden). */
  function fromDiscard(s, p, onto, label) {
    const pl = s.players[p];
    const i = pl.discard.findIndex((c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic');
    if (i < 0) { E.log(s, 'No Basic Energy in the discard pile to attach.', { p }); return; }
    const en = pl.discard.splice(i, 1)[0];
    onto.energy.push(en);
    E.log(s, label + ': ' + E.nm(en) + ' from the discard pile onto ' + E.nm(onto) + '.', { p });
  }
  /* Which attached Energy to lose: the one whose loss keeps the most of that Mosje's attacks payable (Special before Basic on a tie). */
  E.worstEnergy = function (m) {
    const atks = E.def(m).attacks;
    const keep = (i) => atks.filter((a) => E.canPayAttack(m.energy.filter((_, j) => j !== i), a.cost)).length;
    let best = 0;
    m.energy.forEach((e, i) => { if (keep(i) > keep(best) || (keep(i) === keep(best) && E.energySym(e) === 'S')) best = i; });
    return best;
  }

  function sideEffects(s, p, atk, att, f) {
    const pl = s.players[p], opp = s.players[E.other(p)], def = opp.active, hit = E.hits(f) > 0;
    const benchT = (side) => side.find((m) => m.uid === f.target) || side[0];
    const key = E.attackKey(E.def(att), atk);
    switch (key) {
      case 'Charge!': if (E.putDamage(s, att, 10, p)) E.log(s, 'Alyssa takes 10 damage from her own Charge!', { p }); break;
      case 'Ongevraagd Advies': if (def) { def.cantRetreatOn = s.turn + 1; E.log(s, E.nm(def) + " can't retreat next turn.", { p }); } break;
      case 'Binti Brandt': case 'Headshot': {
        const n = atk.name === 'Headshot' ? E.headshotN(s, p) : 5, t = benchT(opp.bench);
        if (t && E.putDamage(s, t, n, p)) E.log(s, E.nm(t) + ' (de Bank) takes ' + n + ' damage.', { p });
        break;
      }
      case 'Aloha Tech Support': if (pl.bench.length) fromDiscard(s, p, benchT(pl.bench), 'Aloha Tech Support'); break;
      case 'Grinden': fromDiscard(s, p, att, 'Grinden'); break;
      case 'Even Prepjes': {
        const i = ['ronald-kip', 'kannetje-melk'].map((id) => pl.deck.findIndex((c) => c.id === id)).find((x) => x >= 0);
        if (i === undefined) E.log(s, 'No Ronald Kip or Kannetje Melk in the deck.', { p });
        else { const en = pl.deck.splice(i, 1)[0]; att.energy.push(en); E.log(s, 'Even Prepjes: ' + E.nm(en) + ' from the deck onto ' + E.nm(att) + '.', { p }); E.specialOnAttach(s, p, en, att); }
        E.shuffleDeck(s, p);
        break;
      }
      case 'Muurtje Over': if (pl.bench.length) { const t = benchT(pl.bench); E.swapActive(pl, t.uid); E.log(s, E.nm(att) + ' switches with ' + E.nm(t) + '.', { p }); E.movedUp(s, p, t); } break;
      case 'Over Alle Daken': if (hit) { att.shieldOn = s.turn + 1; E.log(s, 'Over Alle Daken: no damage from attacks on ' + E.nm(att) + ' next turn.', { p }); } break;
      case 'Vol Gas': case 'Lichten Uit': case 'Hoogste Level': case 'Bossen':   // discard 1 Energy from this Mosje (Gandalf, 20 Dec: the big hits)
        if (att.energy.length) { const en = att.energy.splice(E.worstEnergy(att), 1)[0]; pl.discard.push(en); E.log(s, key + ': ' + E.nm(att) + ' discards ' + E.nm(en) + '.', { p }); }
        break;
      case 'Checklist': case 'Beatje Maken': { const n = E.draw(s, p, 2); E.log(s, pl.name + ' draws ' + n + '.', { p }); break; }
      case 'Butter Landing': case 'Kattenknuffel': {   // heal one of your Mosjes, the one picked (Gandalf, 20 Dec)
        if (key === 'Kattenknuffel' && !hit) break;
        const t = E.mosjesOf(pl).find((m) => m.uid === f.target) || att, h = E.heal(t, 20);
        if (h) E.log(s, E.nm(t) + ' heals ' + h + '.', { p });
        break;
      }
      case 'Scroll Gokken': if (hit) { att.nextBoost = { turn: s.turn + 2, n: 30 }; E.log(s, 'Scroll Gokken: ' + E.nm(att) + "'s attacks do +30 next turn.", { p }); } break;
      case 'Dubbel of Niks':
        if (hit && def && def.energy.length) { const en = def.energy.splice(E.worstEnergy(def), 1)[0]; opp.discard.push(en); E.log(s, 'Dubbel of Niks: ' + E.nm(def) + ' loses ' + E.nm(en) + '.', { p }); }
        break;
      case 'Bluf':
        if (opp.hand.length) { f.stage = 'look'; E.ask(s, p, 'look', { show: opp.hand.map((c) => c.uid), from: 'oppHand', optional: true }); }
        E.log(s, pl.name + ' looks at ' + opp.name + "'s hand.", { p });
        break;
      default: if (E.ATTACK_EXTRA && E.ATTACK_EXTRA[key]) E.ATTACK_EXTRA[key](s, p, f, att); break;
    }
  }
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
