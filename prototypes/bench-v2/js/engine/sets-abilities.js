/* Bench v2 engine: buttons of 9 Dec 2026 (legal.js E.abilities adds these): Mosje abilities (Cless, The Teacher),
   tools (Dancepad) and Places (Punto Banco, Homeschool). Each has a key; E.ABILITY_RUN[key] does it. A choice runs as
   s.flow kind 'ability' (E.FLOWS). */
(function (E) {
  'use strict';
  const draws = E.FX.draw;
  const friends = (pl, who) => E.mosjesOf(pl).filter((m) => E.isFriend(m, who));
  const hasTool = (m, id) => m.tools.some((t) => t.id === id);

  E.moreAbilities = function (s, p, main) {
    const pl = s.players[p], out = [];
    const add = (m, key, label, short, why, pay, own) => {
      const reason = !main ? E.notMain(s, p) : why || '';
      out.push(Object.assign({ uid: m.uid, id: m.id, key, ok: !reason, reason, label, short, pay }, own && own.targets ? { targets: own.targets(s, p), prompt: own.prompt } : {}));
    };
    const a = pl.active;
    if (a && hasTool(a, 'dancepad') && E.isFriend(a, ['Chris'])) add(a, 'dancepad', 'Dancepad: draw 1', 'Dancepad: draw 1', a.padOn === s.turn ? 'Already used this turn' : !pl.deck.length ? 'Your deck is empty' : '');
    E.mosjesOf(pl).forEach((m) => {
      if (m.id === 'cless-teacher') add(m, 'cless-teacher', 'Use ability: discard 1, draw 1', 'discard 1, draw 1', m.abilityOn === s.turn ? 'Already used this turn' : !pl.hand.length ? 'No cards in your hand' : '');
      const own = E.MOSJE_ABILITY[m.id];   // mosje-abilities.js
      if (own) add(m, own.key, 'Use ability: ' + own.name, own.name, m.abilityOn === s.turn ? 'Already used this turn' : own.why(s, p, m), own.pay && { n: own.pay, scope: m.uid }, own);
    });
    /* Minimap (1 Jan 2027, Gandalf: "every 2 turns you can switch one Bank mosje with active mosje for free"): once per player, not for each
       Minimap, and not your retreat. It works from de Bank too. */
    const map = E.mosjesOf(pl).find((m) => hasTool(m, 'minimap'));
    if (map && a) add(map, 'minimap', 'Minimap: free switch', 'Minimap, free switch', pl.mapOn === s.turn ? 'Already used this turn' : pl.mapOn === s.turn - 2 ? 'Used last turn: not this turn' : !pl.bench.length ? 'Nobody on de Bank' : '',
      undefined, { targets: () => pl.bench.map((m) => m.uid), prompt: 'Minimap: who moves up?' });
    const jef = friends(pl, ['Jeffrey'])[0], cless = friends(pl, ['Cless'])[0];
    if (E.placeIs(s, 'punto-banco') && jef) add(jef, 'punto-banco', 'Punto Banco: discard 1, draw 1', 'Punto Banco', pl.puntoOn === s.turn ? 'Already used this turn' : !pl.hand.length ? 'No cards in your hand' : '');
    if (E.placeIs(s, 'homeschool') && cless) add(cless, 'homeschool', 'Homeschool: look at the top card of your deck', 'Homeschool', pl.homeOn === s.turn ? 'Already used this turn' : !pl.deck.length ? 'Your deck is empty' : '');
    return out;
  };

  /* Start a choice: the answer comes back in f.choice, then E.ABILITY_AFTER[key]. */
  function ask(s, p, key, src, kind, opts) {
    s.flow = { kind: 'ability', stage: 'chosen', p, key, card: { uid: src.uid, id: src.id } };
    E.ask(s, p, kind, opts);
  }
  const mosOf = (s, info) => E.findMos(s, info.uid).mos;
  E.ABILITY_RUN = {
    dancepad(s, p, info) { mosOf(s, info).padOn = s.turn; draws(s, p, 1, 'Dancepad'); },
    minimap(s, p, info, act) {
      const pl = s.players[p], t = info.targets.indexOf(act.target) >= 0 ? act.target : info.targets[0];
      pl.mapOn = s.turn;
      const old = E.swapActive(pl, t);
      E.log(s, 'Minimap: ' + pl.name + ' switches ' + E.nm(old) + ' with ' + E.nm(pl.active) + ' for free.', { p });
      E.movedUp(s, p, pl.active);
    },
    'cless-teacher'(s, p, info) { mosOf(s, info).abilityOn = s.turn; ask(s, p, 'cless-teacher', mosOf(s, info), 'teacher', { options: s.players[p].hand.map((c) => c.uid), from: 'ownHand', optional: true }); },
    'punto-banco'(s, p) { s.players[p].puntoOn = s.turn; ask(s, p, 'punto-banco', s.place, 'punto', { options: s.players[p].hand.map((c) => c.uid), from: 'ownHand', optional: true }); },
    homeschool(s, p) {
      const top = s.players[p].deck[0];
      s.players[p].homeOn = s.turn;
      ask(s, p, 'homeschool', s.place, 'homeschool', { show: [top.uid], options: [top.uid], from: 'deck', optional: true });
    }
  };
  function discardDraw(s, f, from) {
    if (!f.choice) { E.log(s, from + ': ' + s.players[f.p].name + ' keeps the hand.', { p: f.p }); return; }
    const pl = s.players[f.p], c = E.takeFromHand(pl, f.choice);
    pl.discard.push(c);
    E.log(s, from + ': ' + pl.name + ' discards ' + E.nm(c) + '.', { p: f.p });
    draws(s, f.p, 1, from);
  }
  /* Tuk, The Healing Spirit (Gandalf, 24 Dec): Kattenknuffel is her ability. Pick a Mosje, roll 1 die: always a little healing, more on a hit. */
  const TUK_HEAL = { need: 4, miss: 10, hit: 30 };
  E.startTukHeal = function (s, p, tukUid, target) {
    const tuk = E.findMos(s, tukUid).mos;
    tuk.abilityOn = s.turn;
    s.flow = { kind: 'ability', stage: 'chosen', p, key: 'tuk-healing-spirit', target, card: { uid: tuk.uid, id: tuk.id } };
    E.rollDice(s, 1, TUK_HEAL.need, 'Kattenknuffel');
  };
  E.ABILITY_AFTER = {
    'tuk-healing-spirit'(s, f) {
      const m = E.findMos(s, f.target).mos;
      E.log(s, 'Tuk: ' + E.nm(m) + ' heals ' + E.heal(m, E.hits(f) ? TUK_HEAL.hit : TUK_HEAL.miss) + '.', { p: f.p });
    },
    'cless-teacher': (s, f) => discardDraw(s, f, 'Cless'),
    'punto-banco': (s, f) => discardDraw(s, f, 'Punto Banco'),
    homeschool(s, f) {
      const pl = s.players[f.p];
      if (f.choice) pl.deck.push(pl.deck.shift());
      E.log(s, 'Homeschool: ' + pl.name + ' looks at the top card' + (f.choice ? ' and puts it on the bottom.' : ' and leaves it.'), { p: f.p });
    }
  };

  /* Perfect Shot (30 Dec 2026): PUT_DAMAGE on de Bank, on the one you pick (one there: no question). */
  E.SHOT_N = 30;
  E.shotTargets = (s, p) => (E.handsOff(s, s.players[E.other(p)]) ? [] : s.players[E.other(p)].bench.filter((m) => !E.bankSafe(s, m, p)));
  function shoot(s, p, en) {
    const ts = E.shotTargets(s, p).map((m) => m.uid);
    if (ts.length > 1) { ask(s, p, 'perfect-shot', en, 'perfect-shot', { options: ts, from: 'field' }); return; }
    if (ts.length) { E.FX.benchDamage(s, p, ts[0], E.SHOT_N, 'Perfect Shot'); E.checkKOs(s); }
  }
  E.ABILITY_AFTER['perfect-shot'] = (s, f) => E.FX.benchDamage(s, f.p, f.choice, E.SHOT_N, 'Perfect Shot');

  /* Airdrop (1 Jan 2027, Gandalf; a Piecie before): FPS Coert's own, TUTOR for a tool. No tool in the deck: just an Energy. */
  const DROP = { from: 'Airdrop', what: 'tool', kind: 'airdrop', test: (c) => E.isTool(c) };
  function supply(s, p, en) {
    s.flow = { kind: 'ability', stage: 'chosen', p, key: 'airdrop', card: { uid: en.uid, id: en.id } };
    if (!E.FX.search(s, p, DROP)) s.flow = null;
  }
  E.ABILITY_AFTER['airdrop'] = (s, f) => E.FX.searchTake(s, f.p, f.choice, DROP);

  /* Hart van Goud (1 Jan 2027, Gandalf: only Michelle): 40 off her, and she takes 20 less damage while it is attached (damage.js). */
  E.HART_N = 40; E.HART_CUT = 20;
  const hart = (s, p, m) => { const n = E.heal(m, E.HART_N + (E.placeIs(s, 'ronnies-kitchen') ? 30 : 0)); if (n) E.log(s, 'Hart van Goud: ' + E.nm(m) + ' heals ' + n + '.', { p }); };

  /* Special Energy of 9 Dec when attached: Late Night clicks (ENERGY_BACK). True = handled. */
  E.setEnergyOnAttach = function (s, p, en, mos) {
    if (en.id === 'late-night-clicks' && E.isFriend(mos, ['Cless'])) { E.FX.energyBack(s, p, mos, 'Late Night clicks'); return true; }
    if (en.id === 'perfect-shot') { shoot(s, p, en); return true; }
    if (en.id === 'airdrop') { supply(s, p, en); return true; }
    if (en.id === 'hart-van-goud') { hart(s, p, mos); return true; }
    if (en.id === 'elites') { en.all = true; E.log(s, '1337: all the Energy for any attack ' + E.nm(mos) + ' makes this turn.', { p, big: true }); return true; }
    return false;
  };

  E.FLOWS = E.FLOWS || {};
  E.FLOWS.ability = {
    chosen(s, f) { f.stage = 'end'; E.ABILITY_AFTER[f.key](s, f); },
    end(s) { s.flow = null; E.checkKOs(s); }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
