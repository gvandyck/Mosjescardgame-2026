/* League try-out: how the bot plays a deck (Gandalf, 1 Jan 2027: "playstyles (defensive, agressive, chain, heal)").
   Each style first looks for its own kind of move; when there is none, the game's quick bot (js/bot.js) decides. A style also changes
   which Mosje it wants in front. No clock and no luck of its own: the quick result and the live board play the same moves.
   L.play(styles of seat 0 and 1) before a fight · L.next(s, p) → the move · L.STYLES: names and texts */
(function (G) {
  'use strict';
  const L = G.League, E = G.MosjesEngine, B = G.MosjesBot, quick = B.next, front = B.asActive;
  const STYLES = {
    attack: { name: 'Aggressive', text: 'Hits as hard as it can every turn. Plays boosts at once and never steps back to be safe.' },
    defend: { name: 'Defensive', text: 'Puts up shields, and swaps a Mosje out before it gets Knocked Out.' },
    chain: { name: 'Chain', text: 'Looks for combos from the combo guide, and plays them when they pay off.' },
    heal: { name: 'Heal', text: 'Heals early, and lets hurt Mosjes rest on de Bank.' }
  };
  const SHIELD = ['bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'senor-wests-sombrero', 'firewall', 'knijpkat', 'chestpress'];
  const POWER = ['boxing-gloves', 'yoke-pedals', 'racestuur', 'koksmes', 'malibu-cola'];
  const HEAL = { 'texas-pizza': (m) => E.pizzaHeals(m), 'protein-shake': () => 90, 'chefs-special': () => 30, 'larry-zegeltje': () => 30,
    'kannetje-melk': () => 30, 'ronald-kip': () => 60, varkenspootjes: (m) => (E.isFriend(m, ['Binti']) ? 90 : 0) };
  /* The cards that make a style work, to show how well a deck fits it. */
  const FITS = {
    attack: Object.keys(B.BOOSTS).concat(POWER, ['kleine-taks', 'harde-didde', 'blikje-monsteros', 'shadowboxen', 'jeffreys-plates', 'fles-fireman', 'minimap', 'rugbybal', 'boosterpackkie', 'dubbele-dosis']),
    defend: SHIELD.concat(['bodyguard', 'protector', 'blaze-grenade', 'laat-me-chillen', 'jensen', 'rugby-training', 'obby-keuken', 'martin-senor-west', 'parkour-west', 'michelle-iron-tuk', 'ronald-dr-phill-osoof']),
    heal: Object.keys(HEAL).concat(['thuiszorg', 'bijna-welloe', 'knijpkat', 'senor-wests-sombrero', 'tuk-healing-spirit', 'ronald-master-chef', 'ronnies-kitchen', 'perron', 'bank-chilling', 'alyssa-fissa-fissa'])
  };
  /* How many cards of this deck fit the style; for Chain: how many combos of the guide it can make. */
  const fit = (k, cards) => (k === 'chain' ? B.COMBOS.filter((c) => c.cards.filter((id) => cards[id]).length > 1).length
    : FITS[k].reduce((n, id) => n + (cards[id] || 0), 0));
  /* Is this card good for the style? For Chain: it makes a combo with another card of the deck. */
  const suits = (k, id, cards) => (k === 'chain' ? B.COMBOS.some((c) => c.cards.includes(id) && c.cards.some((x) => x !== id && cards[x])) : FITS[k].includes(id));
  let styles = ['', ''];

  const SEE = {                                          // the Mosje it wants in front
    attack: (s, p, m) => B.power(s, p, m) * 1.5 + E.hpLeft(m) / 20,
    defend: (s, p, m) => B.power(s, p, m) + (B.inDanger(s, p, m) ? 0 : 50) + E.hpLeft(m) / 8,
    heal: (s, p, m) => front(s, p, m) + E.hpLeft(m) / 5
  };
  B.asActive = (s, p, m) => (SEE[styles[p]] || front)(s, p, m);

  const card = (s, p, a) => (a.uid && E.handCard(s.players[p], a.uid)) || {};
  const on = (s, a) => a.target && E.findMos(s, a.target).mos;
  /* Does the Active still pay for its attack after this move? */
  function keeps(s, p, a, att) {
    const pay = a.pay || [], act = s.players[p].active;
    return !pay.length || !att || E.canPayAttack(act.energy.filter((e) => pay.indexOf(e.uid) < 0), att.atk.cost);
  }
  const plays = (s, p, ids, att) => B.moves(s, p).filter((a) => ids.indexOf(card(s, p, a).id) >= 0 && (a.type === 'play' || a.type === 'attach') && keeps(s, p, a, att));
  const press = (s, p, keys) => B.moves(s, p).filter((a) => a.type === 'ability' && keys.indexOf(a.key) >= 0);
  const step = (s, p, good) => B.moves(s, p).filter((a) => a.type === 'retreat' && good(on(s, a)));
  const best = (list, fn) => B.top(list, fn) || null;

  const FIRST = {
    attack(s, p, me, foe, att) {
      if (!att) return null;
      const hit = plays(s, p, Object.keys(B.BOOSTS), att).filter((a) => E.hpLeft(me.active) - (me.active.endDamage || 0) > (B.BOOSTS[card(s, p, a).id].self || 0) + 10);
      if (hit.length && !att.calc.ko && !att.calc.noDamage) return hit[0];
      const tool = plays(s, p, POWER, att).filter((a) => on(s, a) === me.active);
      if (tool.length) return tool[0];
      return best(plays(s, p, ['kleine-taks', 'harde-didde'], att), (a) => -E.hpLeft(on(s, a)));
    },
    defend(s, p, me, foe, att) {
      const shield = plays(s, p, SHIELD, att).filter((a) => B.spare(s, p, a.pay || []) || (on(s, a) === me.active && B.threat(s, p, me.active) >= 50)).filter((a) => !on(s, a).tools.some((t) => SHIELD.indexOf(t.id) >= 0));
      if (shield.length) return best(shield, (a) => (on(s, a) === me.active ? 50 : 0) + on(s, a).energy.length);
      if (att && att.calc.ko) return null;
      const risk = B.threat(s, p, me.active);
      if (risk >= 20) {
        const block = plays(s, p, ['laat-me-chillen'], att).concat(press(s, p, ['ole', 'alle-daken']));
        if (block.length) return block[0];
      }
      if (risk < E.hpLeft(me.active) * 0.7) return null;
      return best(step(s, p, (m) => B.threat(s, p, m) < E.hpLeft(m) * 0.6 && (B.power(s, p, m) > 0 || !att)), (a) => B.asActive(s, p, on(s, a)));
    },
    heal(s, p, me, foe, att) {
      const n = (a) => Math.min(on(s, a).damage, (HEAL[card(s, p, a).id] || (() => 30))(on(s, a)));
      const all = plays(s, p, Object.keys(HEAL), att).filter((a) => !(card(s, p, a).id === 'texas-pizza' && on(s, a) === me.active && att && (att.calc.ko || E.hpLeft(me.active) > 50))).concat(B.moves(s, p).filter((a) => a.type === 'ability' && E.findMos(s, a.uid).mos.id === 'tuk-healing-spirit'));
      const good = all.filter((a) => n(a) >= 20 && n(a) >= 0.3 * (HEAL[card(s, p, a).id] || (() => 30))(on(s, a)));
      if (good.length) return best(good, n);
      if ((att && att.calc.ko) || E.hpLeft(me.active) > E.maxHp(me.active) * 0.65) return null;
      return best(step(s, p, (m) => B.power(s, p, m) > 0 && E.hpLeft(m) > E.hpLeft(me.active) + 20), (a) => B.asActive(s, p, on(s, a)));
    },
    /* Plays each combo that can start, and its own plan, on a few guessed boards until their turn is over; the best one wins. */
    chain(s, p) {
      const list = B.lines(s, p).slice(0, 8);
      if (!list.length) return null;
      const base = quick(s, p) || { type: 'endTurn' };
      if (base.type === 'bench' || base.type === 'attach') return null;   // Mosjes and Energy first
      const seed = [s.turn, p, E.actor(s), s.players[p].hand.length, s.players[p].deck.length].join(), boards = [0, 1, 2].map((i) => JSON.stringify(B.world(s, p, seed + i)));
      const value = (a, rest) => boards.reduce((v, w) => v + tryOut(JSON.parse(w), p, a, rest), 0) / boards.length;
      const plain = value(base, []), top = best(list.map((l) => ({ a: l.a, v: value(l.a, l.rest) })), (x) => x.v);
      return top.v > plain + 0.02 ? top.a : null;
    }
  };
  function tryOut(s, p, a, rest) {
    const start = s.turn, steps = rest.slice();
    let m = a;
    try {
      for (let i = 0; i < 150; i++) {
        E.applyTo(s, m); s.log.length = 0;
        if (s.phase === 'over' || (s.turn >= start + 2 && !s.queue.length)) break;
        const q = E.actor(s);
        m = null;
        while (!m && steps.length && q === p && s.turn === start && E.inMain(s, p)) m = B.stepMove(s, p, steps.shift());
        m = m || quick(s, q) || { type: 'endTurn' };
      }
      return B.score(s, p);
    } catch (e) { return 0; }
  }

  function next(s, p) {
    const k = styles[p], me = s.players[p], foe = s.players[E.other(p)];
    if (FIRST[k] && !s.queue.length && E.inMain(s, p) && me.active && foe.active) {
      const att = B.bestAttack(s, p), wins = att && att.calc.ko && (me.ko.length >= 2 || !foe.bench.length);
      const a = !wins && FIRST[k](s, p, me, foe, att);
      if (a) return a;
    }
    return quick(s, p);
  }
  Object.assign(L, { STYLES, fit, suits, next, play: (two) => { styles = two || ['', '']; } });
})(typeof window !== 'undefined' ? window : globalThis);
