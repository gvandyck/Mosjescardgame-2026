/* Bench v2 engine: buttons of 9 Dec 2026 (legal.js E.abilities adds these): Mosje abilities (Cless, The Teacher; Coert, KasteLuck),
   tools (Dancepad, Tezloezoe) and Places (Punto Banco, Homeschool). Each has a key; E.ABILITY_RUN[key] does it. A choice runs as
   s.flow kind 'ability' (E.FLOWS); Turblow's search as kind 'turblow'. */
(function (E) {
  'use strict';
  const draws = (s, p, n, from) => { const got = E.draw(s, p, n); E.log(s, from + ': ' + s.players[p].name + ' draws ' + got + '.', { p }); };
  const friends = (pl, who) => E.mosjesOf(pl).filter((m) => E.isFriend(m, who));
  const hasTool = (m, id) => m.tools.some((t) => t.id === id);
  const isBasic = (c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic';
  const pullable = (c) => E.def(c).kind === 'mosje' || (E.def(c).kind === 'energy' && E.def(c).energy === 'special');

  E.moreAbilities = function (s, p, main) {
    const pl = s.players[p], out = [];
    const add = (m, key, label, short, why) => {
      const reason = !main ? E.notMain(s, p) : why || '';
      out.push({ uid: m.uid, id: m.id, key, ok: !reason, reason, label, short });
    };
    const a = pl.active;
    if (a && hasTool(a, 'dancepad') && E.isFriend(a, ['Chris'])) add(a, 'dancepad', 'Dancepad: draw 1', 'Dancepad: draw 1', a.padOn === s.turn ? 'Already used this turn' : !pl.deck.length ? 'Your deck is empty' : '');
    E.mosjesOf(pl).forEach((m) => {
      if (hasTool(m, 'tezloezoe') && E.isFriend(m, ['Coert'])) add(m, 'tezloezoe', 'Tezloezoe: attach 1 Basic Energy from your discard pile', 'Tezloezoe: Energy',
        m.tezOn === s.turn ? 'Already used this turn' : !pl.discard.some(isBasic) ? 'No Basic Energy in your discard pile' : '');
      if (m.id === 'cless-teacher') add(m, 'cless-teacher', 'Use ability: discard 1, draw 1', 'discard 1, draw 1', m.abilityOn === s.turn ? 'Already used this turn' : !pl.hand.length ? 'No cards in your hand' : '');
      if (m.id === 'coert-kasteluck') add(m, 'lucky-pull', 'Use ability: Lucky Pull', 'Lucky Pull', m.abilityOn === s.turn ? 'Already used this turn' : !pl.deck.length ? 'Your deck is empty' : '');
    });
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
    tezloezoe(s, p, info) {
      const pl = s.players[p], m = mosOf(s, info), en = pl.discard.splice(pl.discard.findIndex(isBasic), 1)[0];
      m.tezOn = s.turn; m.energy.push(en);
      E.log(s, 'Tezloezoe: ' + E.nm(en) + ' from the discard pile onto ' + E.nm(m) + '.', { p });
    },
    'cless-teacher'(s, p, info) { mosOf(s, info).abilityOn = s.turn; ask(s, p, 'cless-teacher', mosOf(s, info), 'teacher', { options: s.players[p].hand.map((c) => c.uid), from: 'ownHand', optional: true }); },
    'punto-banco'(s, p) { s.players[p].puntoOn = s.turn; ask(s, p, 'punto-banco', s.place, 'punto', { options: s.players[p].hand.map((c) => c.uid), from: 'ownHand', optional: true }); },
    'lucky-pull'(s, p, info) {
      const top = s.players[p].deck[0];
      mosOf(s, info).abilityOn = s.turn;
      ask(s, p, 'lucky-pull', mosOf(s, info), 'luckypull', { show: [top.uid], options: pullable(top) ? [top.uid] : [], from: 'deck', optional: true });
    },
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
    'lucky-pull'(s, f) {
      const pl = s.players[f.p];
      if (!f.choice) { E.log(s, 'Lucky Pull: ' + pl.name + ' looks at the top card and leaves it.', { p: f.p }); return; }
      const c = pl.deck.splice(pl.deck.findIndex((x) => x.uid === f.choice), 1)[0];
      pl.hand.push(c);
      E.log(s, 'Lucky Pull: ' + pl.name + ' shows ' + E.full(c) + ' and puts it into the hand.', { p: f.p });
    },
    homeschool(s, f) {
      const pl = s.players[f.p];
      if (f.choice) pl.deck.push(pl.deck.shift());
      E.log(s, 'Homeschool: ' + pl.name + ' looks at the top card' + (f.choice ? ' and puts it on the bottom.' : ' and leaves it.'), { p: f.p });
    }
  };

  /* Special Energy of 9 Dec when attached: Turblow (search a tool for that Aad), Late Night clicks (draw 1). True = handled. */
  E.setEnergyOnAttach = function (s, p, en, mos) {
    if (en.id === 'late-night-clicks' && E.isFriend(mos, ['Cless'])) { draws(s, p, 1, 'Late Night clicks'); return true; }
    if (en.id !== 'turblow' || !E.isFriend(mos, ['Aad'])) return false;
    const ok = s.players[p].deck.filter((c) => E.isTool(c) && E.toolFits(mos, c));
    if (!ok.length) { E.shuffleDeck(s, p); E.log(s, 'Turblow: no tool in the deck that fits ' + E.nm(mos) + '.', { p }); return true; }
    s.flow = { kind: 'turblow', stage: 'chosen', p, mos: mos.uid, card: { uid: en.uid, id: en.id } };
    E.ask(s, p, 'turblow', { options: ok.map((c) => c.uid), from: 'deck' });
    return true;
  };

  E.FLOWS = E.FLOWS || {};
  E.FLOWS.ability = {
    chosen(s, f) { f.stage = 'end'; E.ABILITY_AFTER[f.key](s, f); },
    end(s) { s.flow = null; E.checkKOs(s); }
  };
  E.FLOWS.turblow = {
    chosen(s, f) {
      const pl = s.players[f.p], f2 = E.findMos(s, f.mos), tool = pl.deck.splice(pl.deck.findIndex((c) => c.uid === f.choice), 1)[0];
      s.flow = null;
      if (!f2) { pl.discard.push(tool); return; }
      f2.mos.tools.push(tool);
      E.shuffleDeck(s, f.p);
      E.log(s, 'Turblow: ' + E.nm(tool) + ' from the deck onto ' + E.nm(f2.mos) + '.', { p: f.p });
      E.toolAttached(s, f.p, f2.mos, tool);
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
