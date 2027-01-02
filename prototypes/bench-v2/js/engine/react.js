/* Bench v2 engine: Snelle (reactions, RULES.md §9), dice with rerolls (DJ 80/20, Je Weet Niet) and choices.
   One Snelle per trigger, no chains. Their Dooie Boel: you have no Snelle. */
(function (E) {
  'use strict';

  /* trigger → the Snelle that answer it, with any extra condition. */
  const TRIGGERS = E.TRIGGERS = {
    attack: { 'protector': null, 'bodyguard': (s, pl) => pl.bench.length > 0 },
    piecie: { 'jensen': null, 'jammertje-gepakt': (s, pl, ctx) => !!ctx.tool },
    dice: { 'je-weet-niet': null },
    lethal: { 'nog-niet-klaar': null },
    damaged: { 'aansteker': null },
    ko: { 'ff-haaltje-nemen': null }
  };

  /* AS Val (1 Jan 2027): p can't play Snelle while an FPS Coert with this silenced gun attacks them. */
  E.silenced = (s, p) => { const a = s.players[s.current].active; return s.current !== p && !!s.flow && s.flow.kind === 'attack' && !!a && a.id === 'fps-coert' && a.tools.some((t) => t.id === 'as-val'); };
  /* Ask player p whether to play a Snelle for this trigger (only the ones they hold and can pay). */
  E.offerReact = function (s, p, trigger, ctx) {
    if (!E.snelleAllowed(s, p)) return false;   // their Dooie Boel
    if (s.players[p].noSnelleUntil >= s.turn) return false;   /* Op Slot */
    if (E.silenced(s, p)) return false;
    const pl = s.players[p], set = TRIGGERS[trigger], options = [];
    Object.keys(set).forEach((id) => {
      if (!pl.hand.some((c) => c.id === id)) return;
      if (E.energyCount(pl) < E.snelleCost(s, id, pl) || !E.canToss(pl, pl.hand.find((c) => c.id === id))) return;
      if (set[id] && !set[id](s, pl, ctx || {})) return;
      options.push(id);
    });
    if (!options.length) return false;
    const q = { type: 'react', kind: trigger, player: p, options };
    if (ctx && ctx.chain) { q.chain = ctx.chain; s.queue.unshift(q); } else s.queue.push(q);   /* a Snelle answering a Snelle goes first */
    return true;
  };
  /* Blensen!: free when a Jensen! was played this turn (9 Dec). */
  E.snelleCost = (s, id, pl) => (id === 'blensen' && s.jensenOn === s.turn ? 0 : (E.def(id).cost || 0) * E.doseN(pl, id));

  /* What the head-of-queue react offers. { player, kind, options: [{ id, card, cost, discard }], card, cost } (card/cost = the first). */
  E.reactInfo = function (s) {
    const q = s.queue[0];
    if (!q || q.type !== 'react') return null;
    const pl = s.players[q.player];
    const options = q.options.map((id) => ({ id, card: pl.hand.find((c) => c.id === id), cost: E.snelleCost(s, id, pl), discard: E.discardCost(id, pl) }));
    return { player: q.player, kind: q.kind, options, card: options[0].card, cost: options[0].cost };
  };

  /* a: { use: false | true (the first option) | cardId, pay: [energy uids], toss: [hand uids] (costs.js), target (Bodyguard: Benched Mosje) } */
  E.respond = function (s, a) {
    const q = s.queue[0];
    if (!q || q.type !== 'react') throw new Error('Nothing to respond to');
    const p = q.player, pl = s.players[p];
    if (!a.use) { s.queue.shift(); E.log(s, pl.name + ' passes.', { p }); if (q.chain) E.resolveChain(s, q.chain); return; }
    const id = a.use === true ? q.options[0] : a.use;
    if (q.options.indexOf(id) < 0) throw new Error('You can’t play that now');
    const card = pl.hand.find((c) => c.id === id);
    if (id === 'bodyguard' && a.target && !pl.bench.some((m) => m.uid === a.target)) throw new Error('Pick a Mosje on de Bank');
    const toss = E.tossPick(pl, card, a.toss);
    s.queue.shift();
    E.pay(s, p, a.pay, E.snelleCost(s, id, pl), 'all');
    E.toss(s, p, card, toss);
    pl.discard.push(E.takeFromHand(pl, card.uid));
    E.log(s, pl.name + ' plays ' + E.nm(card) + (/!$/.test(E.nm(card)) ? '' : '!'), { p, big: true });
    const x2 = E.useDose(s, p, card);
    delete card.x2;   // a Snelle is done at once
    if (id === 'jensen') s.jensenOn = s.turn;
    /* 9 Dec: a Snelle can be answered by a Snelle (Those Eyelashes Tho..., Frenssen!, Blensen!). chain = the Snelle so far, bottom first. */
    const chain = (q.chain || []).concat([{ id, p, a: { target: a.target, x2 } }]);
    if (E.offerReact(s, E.other(p), 'snelle', { id, chain })) return;
    E.resolveChain(s, chain);
  };

  const SNELLE = E.SNELLE = {
    'protector': (s) => { s.flow.protector = true; },
    'bodyguard': (s, p, a) => {
      const pl = s.players[p];
      const t = a.target || pl.bench.slice().sort((x, y) => E.hpLeft(y) - E.hpLeft(x))[0].uid;
      const old = E.swapActive(pl, t);
      E.log(s, E.nm(pl.active) + ' jumps in for ' + E.nm(old) + ' and takes the attack.', { p });
      E.movedUp(s, p, pl.active);
    },
    'jensen': (s) => { s.flow.cancelled = 'jensen'; },
    'jammertje-gepakt': (s) => { s.flow.cancelled = 'jammertje'; },
    'je-weet-niet': (s, p) => {
      const f = s.flow;
      f.dice = f.combo ? E.comboRoll(s, [], f.comboMax) : f.dice.map(() => E.die(s));
      E.log(s, 'Je Weet Niet: ' + s.players[s.current].name + ' rolls again: ' + f.dice.join(' · ') + '.' + shadyNote(f, f.dice), { p, big: true, roll: E.rollOf(f, 0) });
    },
    'nog-niet-klaar': (s) => { s.flow.nnk = true; },
    'aansteker': (s, p) => {
      const att = s.players[s.current].active;
      if (!att) return;
      if (E.putDamage(s, att, 20, p)) E.log(s, 'Brander: 20 damage on ' + E.nm(att) + '.', { p });
    },
    'ff-haaltje-nemen': (s, p, a) => { const n = E.draw(s, p, 2 * E.x2(a)); E.log(s, s.players[p].name + ' draws ' + n + '.', { p }); }   // Gandalf, 2 Jan 2027 (1 since 19 Dec 2026)
  };

  /* Shady Dice (Jeffrey, The Silent Gambler, Active or on de Bank; Gandalf, 25 Dec 2026): each 3 that player rolls counts as a 4.
     f.dice keeps the numbers as rolled; f.shady says how to read them. Two Jeffreys do the same as one. */
  E.shadyDice = (s, p) => E.mosjesOf(s.players[p]).some((m) => m.id === 'jeffrey-silent-gambler');
  E.dieAs = (shady, d) => (shady && d === 3 ? 4 : d);
  const shadyNote = (f, dice) => (f.shady && f.need === 4 && dice.indexOf(3) >= 0 ? ' Shady Dice: a 3 counts as a 4.' : '');

  /* Roll n dice for the current player's flow (hit = need+). The opponent may answer with Je Weet Niet, then DJ 80/20 may roll 1 again. */
  /* Full Combo: roll on until a 3 or lower, at most max dice (5, Gandalf 6 Dec). dice = the rolls so far, to go on from. */
  E.comboRoll = function (s, dice, max) {
    const cap = max || 40;
    const shady = E.shadyDice(s, s.current);
    while (dice.length < cap && !(dice.length && E.dieAs(shady, dice[dice.length - 1]) <= 3)) dice.push(E.die(s));
    return dice;
  };
  E.rollDice = function (s, n, need, label, combo) {
    const f = s.flow, p = s.current;
    f.dice = []; f.roller = p; f.need = need; f.shady = E.shadyDice(s, p); f.combo = !!combo; f.comboMax = combo === true ? 40 : +combo || 0;
    if (combo) E.comboRoll(s, f.dice, f.comboMax);
    else for (let i = 0; i < n; i++) f.dice.push(E.die(s));
    E.log(s, label + ' ' + (n > 1 ? 'dice' : 'die') + ': ' + f.dice.join(' · ') + '.' + shadyNote(f, f.dice), { p, big: true, roll: E.rollOf(f, 0) });
    if (f.sixes >= f.dice.length) return;   // every die is a 6 (Draaitafels on 1 die): a reroll changes nothing
    E.offerReact(s, E.other(p), 'dice', {});
    const dj = E.mosjesOf(s.players[p]).find((m) => m.id === 'dj-8020' && m.abilityOn !== s.turn);
    if (dj) s.queue.push({ type: 'reroll', player: p, dj: dj.uid });
    if (E.setDice) E.setDice(s, p, f);   // Lucky Cóin (sets-snelle.js)
  };
  /* f.sixes: that many dice count as a 6 (DIE_SET, damage.js), always the lowest ones, so also after a reroll. */
  const lowest = (f) => f.dice.map((d, i) => i).sort((a, b) => f.dice[a] - f.dice[b]).slice(0, f.sixes || 0);
  E.dieHits = (f, i) => E.dieAs(f.shady, f.dice[i]) >= f.need || lowest(f).indexOf(i) >= 0;
  E.hits = (f) => (f.dice || []).filter((d, i) => E.dieHits(f, i)).length;

  /* What lies on the table after a throw, kept with its log line: who threw, every die, which ones hit, and which were just thrown (from, to). */
  /* card + shady: what a card does for each number, so the throw can say that (UI.diceSays, dice-help.js). Attacks count hits. */
  E.rollOf = (f, from, to) => ({ p: f.roller, card: f.kind !== 'attack' && f.card ? f.card.id : null, shady: !!f.shady, dice: f.dice.slice(), hits: f.dice.map((d, i) => E.dieHits(f, i)), need: f.need, from, to: to === undefined ? f.dice.length : to });

  /* Who rolls 1 die again: DJ 80/20 or Lucky Cóin (q.src). */
  E.rerollName = (q) => (q.src ? E.def(q.src).name : 'DJ 80/20');
  /* DJ 80/20: a: { die: index | null (keep) } */
  E.reroll = function (s, a) {
    const q = s.queue[0];
    if (!q || q.type !== 'reroll') throw new Error('Nothing to roll again');
    s.queue.shift();
    if (a.die === null || a.die === undefined) return;
    const f = s.flow, i = +a.die;
    if (!(i >= 0 && i < f.dice.length)) throw new Error('No such die');
    if (f.combo && i !== f.dice.length - 1) throw new Error('Full Combo: only the last die can be rolled again');
    const dj = q.dj && E.findMos(s, q.dj);
    if (dj) dj.mos.abilityOn = s.turn;
    const was = f.dice[i];
    f.dice[i] = E.die(s);
    if (f.combo && E.dieAs(f.shady, f.dice[i]) >= f.need) E.comboRoll(s, f.dice, f.comboMax);
    E.log(s, E.rerollName(q) + ' rolls the ' + was + ' again: ' + f.dice[i] + (f.combo && f.dice.length > i + 1 ? ', the combo goes on: ' + f.dice.slice(i + 1).join(' · ') : '') + '.' + shadyNote(f, f.dice.slice(i, f.combo ? undefined : i + 1)), { p: q.player, big: true, roll: E.rollOf(f, i, f.combo ? undefined : i + 1) });
  };

  /* A choice for player p (Mouse, TemPiecie, Jantje jantje jantje..., Stookerino, Bluf). options: card uids to pick from;
     show: every card to show (a whole hand); optional: may pick nothing. The answer lands in s.flow.choice. */
  E.ask = function (s, p, kind, opts) {
    s.queue.push(Object.assign({ type: 'choose', kind, player: p, options: [], show: null, optional: false, from: null }, opts));
  };
  E.choose = function (s, a) {
    const q = s.queue[0];
    if (!q || q.type !== 'choose') throw new Error('Nothing to choose');
    if (a.uid === null || a.uid === undefined) { if (!q.optional && q.options.length) throw new Error('Pick a card'); }
    else if (q.options.indexOf(a.uid) < 0) throw new Error('Pick one of the cards shown');
    s.queue.shift();
    s.flow.choice = a.uid === undefined ? null : a.uid;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
