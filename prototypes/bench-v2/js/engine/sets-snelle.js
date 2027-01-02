/* Bench v2 engine: the Snelle of 9 Dec 2026 (texts: deck.json). Loads after react.js. New triggers: snelle (a Snelle that answers
   a Snelle), ownDice (Lucky Cóin, your own attack roll), ownPiecie (Dubbele Temmings), drew (Gevalletje Klakkeloos). */
(function (E) {
  'use strict';
  const T = E.TRIGGERS, S = E.SNELLE;
  const hasFriend = (pl, who) => E.mosjesOf(pl).some((m) => E.isFriend(m, who));
  const draws = E.FX.draw;
  const healActive = (s, p, n, from) => {
    const m = s.players[p].active;
    if (m) E.log(s, from + ': ' + E.nm(m) + ' heals ' + E.heal(m, n) + '.', { p });
  };
  /* After damage from an attack: only a Mosje that is still in (not Knocked Out by it) can be helped. */
  const stillIn = (pl) => pl.active && E.hpLeft(pl.active) > 0;

  T.attack['blaze-grenade'] = (s, pl) => !!pl.active && E.def(pl.active).type === 'Digital';   // 30 Dec 2026: any Digital Mosje (was a West or a Coert)
  T.piecie['kanji-flashcards'] = (s, pl) => hasFriend(pl, ['Cless']);
  T.damaged['thuiszorg'] = (s, pl) => stillIn(pl) && E.isFriend(pl.active, ['Michelle']);
  T.damaged['bijna-welloe'] = (s, pl) => stillIn(pl) && E.hpLeft(pl.active) <= 30;
  /* Ginyu Scam (Gandalf, 2 Jan 2027; a wink to Captain Ginyu): all damage on your Active trades places with all damage on the Mosje
     that just attacked it. Never a Knock Out: 10 HP stays. Offered only when yours has more damage, so there is something to gain.
     Their Afblijven! stops it; your own doesn't, because yours only ends up with less. */
  const upTo = (m, n) => Math.min(n, Math.max(m.damage, E.maxHp(m) - 10));
  E.ginyu = (mine, theirs) => ({ mine: upTo(mine, theirs.damage), theirs: upTo(theirs, mine.damage) });   // the bot and the Respond? box read it
  T.damaged['ginyu-scam'] = (s, pl) => {
    const foe = s.players[s.current];
    return stillIn(pl) && stillIn(foe) && pl.active.damage > foe.active.damage && !E.handsOff(s, foe);
  };
  T.snelle = {
    'those-eyelashes-tho': (s, pl) => hasFriend(pl, ['West']),
    'frenssen': (s, pl, ctx) => ctx.id === 'jensen',
    'blensen': (s, pl, ctx) => ctx.id === 'frenssen'
  };
  T.ownDice = { 'lucky-coin': (s, pl) => !!(s.flow && s.flow.kind === 'attack' && pl.active && E.isFriend(pl.active, ['Jeffrey'])) };
  T.ownPiecie = { 'dubbele-temminks': null };
  T.drew = { 'gevalletje-klakkeloos': null };

  S['blaze-grenade'] = (s) => { s.flow.minus = (s.flow.minus || 0) + 60; };   // 18 Dec 2026: tripled (was 20)
  S['kanji-flashcards'] = (s, p) => draws(s, p, 1, 'Kanji Flashcards');
  S['thuiszorg'] = (s, p) => healActive(s, p, 60, 'Thuiszorg');
  S['bijna-welloe'] = (s, p) => healActive(s, p, 60, 'Bijna Welloe');
  S['ginyu-scam'] = (s, p) => {
    const a = s.players[p].active, t = s.players[s.current].active;
    if (!a || !t) return;
    const g = E.ginyu(a, t);
    a.damage = g.mine; t.damage = g.theirs;
    E.log(s, 'Ginyu Scam: ' + E.nm(a) + ' and ' + E.nm(t) + ' trade all damage. ' + E.nm(a) + ' has ' + E.hpLeft(a) + ' HP left, ' + E.nm(t) + ' has ' + E.hpLeft(t) + '.', { p, big: true });
  };
  /* Lucky Cóin: pick 1 die to roll again (the same question as DJ 80/20). */
  S['lucky-coin'] = (s, p) => { s.queue.unshift({ type: 'reroll', player: p, src: 'lucky-coin' }); };
  S['dubbele-temminks'] = (s) => { (s.flow.more = s.flow.more || []).push('Dubbele Temmings'); };
  S['gevalletje-klakkeloos'] = (s, p) => draws(s, p, s.flow.drew || 0, 'Gevalletje Klakkeloos');
  /* The cancelling ones never run on their own: resolveChain cancels the Snelle below them. */
  const CANCELS = { 'those-eyelashes-tho': 1, 'frenssen': 1, 'blensen': 1 };

  /* Resolve a chain of Snelle, top first. A cancelling Snelle that is not itself cancelled stops the one right below it. */
  E.resolveChain = function (s, chain) {
    for (let i = chain.length - 1; i >= 0; i--) {
      const c = chain[i];
      if (CANCELS[c.id]) {
        if (i > 0) E.log(s, E.def(c.id).name + ': ' + E.def(chain[i - 1].id).name + ' is cancelled.', { p: c.p, big: true });
        i--;
        continue;
      }
      S[c.id](s, c.p, c.a);
    }
  };

  /* Lucky Cóin (a Jeffrey's attack): after the dice of an attack are rolled. */
  E.setDice = function (s, p, f) {
    if (f.kind !== 'attack') return;
    E.offerReact(s, p, 'ownDice', {});
  };

  /* Dubbele Temmings, Dubbele Dosis (from): the Piecie works once more, if it still can (its check, the same target). */
  E.again = function (s, f, from) {
    const card = E.PIECIES[f.card.id], res = { targets: null };
    const why = card.check(s, f.p, res, f.card);
    if (why || (res.targets && f.a.target && res.targets.indexOf(f.a.target) < 0)) {
      E.log(s, from + ': ' + E.nm(f.card) + ' can’t work a second time' + (why ? ' (' + why + ').' : '.'), { p: f.p });
      return false;
    }
    E.log(s, from + ': ' + E.nm(f.card) + ' works again!', { p: f.p, big: true });
    f.stage = 'done'; f.choice = null; f.dice = null;
    card.run(s, f);
    return true;
  };

  /* Jisca, The Maestro: once during your turn, after you play a Piecie, roll 1 die. 5–6: draw 1. */
  E.afterPiecie = function (s, p) {
    if (s.phase === 'over') return;
    E.mosjesOf(s.players[p]).filter((m) => m.id === 'jisca-maestro' && m.abilityOn !== s.turn).forEach((m) => {
      m.abilityOn = s.turn;
      const d = E.die(s);
      E.log(s, 'Jisca, The Maestro rolls ' + d + (d >= 5 ? '.' : ': no card.'), { p });
      if (d >= 5) draws(s, p, 1, 'Jisca');
    });
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
