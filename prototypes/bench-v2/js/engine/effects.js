/* Bench v2 engine: Piecie effects, attacks and Snelle reactions. RULES.md §7–§9, deck.json texts. */
(function (E) {
  'use strict';

  /* Returns true when the card stays in play (tools), so it isn't discarded. */
  E.piecieEffect = function (s, p, card, a) {
    const pl = s.players[p];
    const target = a.target ? E.findMos(s, a.target) : null;
    switch (card.id) {
      case 'te-hard-gaan':
        pl.active.boost += 20;
        pl.active.damage += 10;
        E.log(s, E.nm(pl.active) + "'s attacks do +20 this turn; it takes 10 damage.", { p });
        return false;
      case 'kleine-taks':
        target.mos.damage += 20;
        E.log(s, E.nm(target.mos) + ' (Bench) takes 20 damage.', { p });
        return false;
      case 'rebouleh': {
        const en = E.takeFromHand(pl, a.energyUid);
        target.mos.energy.push(en);
        target.mos.damage += 10;
        E.log(s, E.nm(en) + ' goes onto ' + E.nm(target.mos) + '; it takes 10 damage.', { p });
        return false;
      }
      case 'kan-het': {
        const roll = E.die(s);
        if (roll >= 5) {
          const healed = Math.min(40, target.mos.damage);
          target.mos.damage -= healed;
          E.log(s, 'Kan het?! Rolled ' + roll + ': KAN HET! ' + E.nm(target.mos) + ' heals ' + healed + '.', { p, big: true });
        } else {
          target.mos.damage += 10;
          E.log(s, 'Kan het?! Rolled ' + roll + ': nope. ' + E.nm(target.mos) + ' takes 10 damage.', { p, big: true });
        }
        return false;
      }
      case 'bowie-stormey':
        target.mos.tools.push(card);
        E.log(s, 'Bowie & Stormey move in with ' + E.nm(target.mos) + '.', { p });
        return true;
      default:
        throw new Error('No effect for ' + card.id);
    }
  };

  /* Declare an attack. If the defender can play The Protector, wait for their answer first. */
  E.declareAttack = function (s, a) {
    const p = s.current;
    const info = E.attackInfo(s, p)[a.index];
    if (!info || !info.ok) throw new Error(info ? info.reason : 'No such attack');
    const opp = s.players[E.other(p)];
    if (info.needs === 'oppBench' && opp.bench.length && !opp.bench.some((m) => m.uid === a.target)) a.target = opp.bench[0].uid;
    s.pendingAttack = { index: a.index, target: a.target || null };
    s.afterQueue = 'endTurn';
    E.log(s, E.nm(s.players[p].active) + ' attacks with ' + info.atk.name + '!', { p });
    const prot = opp.hand.find((c) => c.id === 'the-protector');
    if (prot && E.energyCount(opp) >= (E.def(prot).cost || 0)) {
      s.queue.push({ type: 'react', kind: 'protector', player: E.other(p) });
      return;
    }
    E.resolveAttack(s, false);
  };

  E.respond = function (s, a) {
    const q = s.queue[0];
    if (!q || q.type !== 'react') throw new Error('Nothing to respond to');
    const pl = s.players[q.player];
    s.queue.shift();
    let used = false;
    if (a.use) {
      const id = q.kind === 'protector' ? 'the-protector' : 'ff-haaltje-nemen';
      const card = pl.hand.find((c) => c.id === id);
      if (!card) throw new Error('You don’t have that card');
      E.pay(s, q.player, a.pay, E.def(card).cost || 0, 'all');
      pl.discard.push(E.takeFromHand(pl, card.uid));
      used = true;
      E.log(s, pl.name + ' plays ' + E.nm(card) + '!', { p: q.player, big: true });
      if (q.kind === 'haaltje') { E.draw(s, q.player, 2); E.log(s, pl.name + ' draws 2.', { p: q.player }); }
    } else {
      E.log(s, pl.name + ' passes.', { p: q.player });
    }
    if (q.kind === 'protector') E.resolveAttack(s, used);
  };

  E.resolveAttack = function (s, protector) {
    const p = s.current, pl = s.players[p], opp = s.players[E.other(p)];
    const pa = s.pendingAttack;
    s.pendingAttack = null;
    const att = pl.active, def = opp.active;
    const atk = E.def(att).attacks[pa.index];
    let diceHits;
    if (atk.name === 'Hocus Pocus') {
      const dice = [E.die(s), E.die(s), E.die(s)];
      diceHits = dice.filter((d) => d >= 4).length;
      E.log(s, 'Hocus Pocus dice: ' + dice.join(' · ') + ' (' + diceHits + '× 4+).', { p, big: true });
    }
    const calc = E.calcAttack(s, att, def, pa.index, { diceHits, protector });
    def.damage += calc.total;
    E.log(s, E.mathLine(calc) + ' damage to ' + E.nm(def) + '.', { p, big: true });
    sideEffects(s, p, atk, att, def, pa);
    E.checkKOs(s);
  };

  function sideEffects(s, p, atk, att, def, pa) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    if (atk.name === 'Charge!') { att.damage += 10; E.log(s, 'Alyssa takes 10 damage from her own Charge!', { p }); }
    if (atk.name === 'Ongevraagd Advies') { def.cantRetreatOn = s.turn + 1; E.log(s, E.nm(def) + " can't retreat next turn.", { p }); }
    if (atk.name === 'Binti Brandt' && opp.bench.length) {
      const t = opp.bench.find((m) => m.uid === pa.target) || opp.bench[0];
      t.damage += 20;
      E.log(s, E.nm(t) + ' (Bench) takes 20 damage.', { p });
    }
    if (atk.name === 'Aloha Tech Support' && pl.bench.length) {
      const i = pl.discard.findIndex((c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic');
      if (i < 0) { E.log(s, 'No Basic Energy in the discard pile to attach.', { p }); return; }
      const t = pl.bench.find((m) => m.uid === pa.target) || pl.bench[0];
      const en = pl.discard.splice(i, 1)[0];
      t.energy.push(en);
      E.log(s, 'Aloha Tech Support: ' + E.nm(en) + ' from the discard pile onto ' + E.nm(t) + '.', { p });
    }
  }
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
