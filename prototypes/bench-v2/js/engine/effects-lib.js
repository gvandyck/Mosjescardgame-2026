/* Bench v2 engine: the shared card effects, one function per effect (docs/proto-bench-v2/EFFECT-LIBRARY.md, Gandalf 24 Dec 2026:
   "this way we always know which cards use the same ability/effect and we can code more consistently"). A card passes its name,
   its numbers and its target. from = the name the log shows. An effect that asks the player something returns true while it
   waits; its caller runs it again with the answer in f.choice (f = s.flow). Loads after core.js. */
(function (E) {
  'use strict';
  const FX = E.FX = {};
  const log = (s, p, text) => E.log(s, text, { p });
  const isBasic = FX.isBasic = (c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic';
  const pull = (list, uid) => list.splice(list.findIndex((c) => c.uid === uid), 1)[0];

  /* DRAW */
  FX.draw = (s, p, n, from) => { const got = E.draw(s, p, n); log(s, p, from + ': ' + s.players[p].name + ' draws ' + got + '.'); };

  /* PUT_DAMAGE on one of their Mosjes on de Bank (the one picked, else the first). Not an attack: no Weakness, no reductions. */
  FX.benchDamage = function (s, p, uid, n, from) {
    const bench = s.players[E.other(p)].bench, t = bench.find((m) => m.uid === uid) || bench[0];
    if (t && E.putDamage(s, t, n, p)) log(s, p, (from ? from + ': ' : '') + E.nm(t) + ' (de Bank) takes ' + n + ' damage.');
  };

  /* ENERGY_BACK: 1 Basic Energy from your discard pile onto a Mosje. */
  FX.energyBack = function (s, p, onto, from) {
    const pl = s.players[p], c = pl.discard.find(isBasic);
    if (!c) { log(s, p, 'No Basic Energy in the discard pile to attach.'); return; }
    onto.energy.push(pull(pl.discard, c.uid));
    log(s, p, from + ': ' + E.nm(c) + ' from the discard pile onto ' + E.nm(onto) + '.');
  };

  /* ENERGY_STRIP: 1 Energy off one of their Mosjes: the one picked, else the one it misses most. */
  FX.energyStrip = function (s, p, m, uid, from) {
    if (!m.energy.length) return;
    const i = m.energy.findIndex((e) => e.uid === uid), en = m.energy.splice(i >= 0 ? i : E.worstEnergy(m), 1)[0];
    s.players[E.other(p)].discard.push(en);
    log(s, p, from + ': ' + E.nm(m) + ' loses ' + E.nm(en) + '.');
  };

  /* LOCK: this Mosje of theirs can't attack during their next turn (it ends when it leaves the Active spot). */
  FX.noAttack = function (s, p, m, from) {
    m.oleOn = s.turn + 1; m.oleFrom = from;
    log(s, p, from + ': ' + E.nm(m) + ' can’t attack during ' + s.players[E.other(p)].name + '’s next turn.');
  };

  /* DISCARD_OPP: they discard n random cards. */
  FX.discardRandom = function (s, p, n, from) {
    const o = s.players[E.other(p)];
    for (let i = 0; i < n && o.hand.length; i++) {
      const c = o.hand.splice(Math.floor(E.rand(s) * o.hand.length), 1)[0];
      o.discard.push(c);
      log(s, p, from + ': ' + o.name + ' discards ' + E.nm(c) + ' (random).');
    }
  };

  /* TUTOR: search your deck for a card, put it into your hand, shuffle. o: { from, what: 'tool', test, kind (the question) }.
     secret: the text doesn't say "show it", so the log doesn't name the card, and the choice has each card once, by kind. */
  const ORDER = ['mosje', 'piecie', 'snelle', 'place', 'energy'];
  const once = (cards) => cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i)
    .sort((a, b) => ORDER.indexOf(E.def(a).kind) - ORDER.indexOf(E.def(b).kind) || (E.nm(a) < E.nm(b) ? -1 : 1));
  FX.search = function (s, p, o) {
    const ok = s.players[p].deck.filter(o.test);
    if (!ok.length) { log(s, p, o.from + ': no ' + o.what + ' in the deck.'); E.shuffleDeck(s, p); return false; }
    E.ask(s, p, o.kind, { options: (o.secret ? once(ok) : ok).map((c) => c.uid), from: 'deck' });
    return true;
  };
  FX.searchTake = function (s, p, uid, o) {
    const pl = s.players[p], c = pull(pl.deck, uid);
    pl.hand.push(c);
    E.shuffleDeck(s, p);
    if (o.secret) log(s, p, o.from + ': ' + pl.name + ' puts 1 card from the deck into the hand.');
    else log(s, p, o.from + ' finds ' + E.full(c) + ' and puts it into the hand.');
  };
  /* A Piecie that is only a search (piecies.js shape). */
  FX.searchPiecie = (o) => ({
    check: (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty'),
    run(s, f) { if (FX.search(s, f.p, o)) f.stage = 'chosen'; },
    after(s, f) { FX.searchTake(s, f.p, f.choice, o); }
  });

  /* TUTOR, brought to you: search your deck for up to o.take cards and show them. They wait in pl.orders and come into your hand at
     the start of your next turn (E.deliver, called by E.startTurn). The questions are o.kind and o.kind + '2'. */
  const names = (cards) => cards.map(E.full).join(' and ');
  FX.order = function (s, p, f, o) {
    const pl = s.players[p];
    if (!f.took) f.took = []; else if (f.choice) f.took.push(f.choice);
    const left = once(pl.deck.filter((c) => f.took.indexOf(c.uid) < 0)), first = !f.took.length && !f.asked;
    if (f.took.length < o.take && left.length && (first || f.choice)) {
      f.asked = true;
      E.ask(s, p, o.kind + (first ? '' : '2'), { options: left.map((c) => c.uid), from: 'deck', optional: !first });
      return true;
    }
    const cards = f.took.map((u) => pull(pl.deck, u));
    f.took = null; f.asked = false;   // Dubbele Temmings may run it again
    (pl.orders = pl.orders || []).push({ on: s.turn + 2, from: o.from, cards });
    E.shuffleDeck(s, p);
    log(s, p, pl.name + ' orders ' + names(cards) + '. Delivery at the start of the next turn.');
    return false;
  };
  E.deliver = function (s, p) {
    const pl = s.players[p], due = (pl.orders || []).filter((x) => x.on <= s.turn);
    if (!due.length) return;
    pl.orders = pl.orders.filter((x) => x.on > s.turn);
    due.forEach((x) => {
      pl.hand.push.apply(pl.hand, x.cards);
      E.log(s, x.from + ': ' + names(x.cards) + (x.cards.length > 1 ? ' arrive.' : ' arrives.'), { p, big: true });
    });
  };

  /* TUTOR, attached straight away: a tool from your deck onto one of your Mosjes it fits (max 2 tools, 1 Pet: E.toolFits). */
  FX.fittingTools = (s, p) => s.players[p].deck.filter((c) => E.isTool(c) && E.mosjesOf(s.players[p]).some((m) => E.toolFits(m, c)));
  FX.toolFromDeck = function (s, p, f, from) {
    const pl = s.players[p];
    if (!f.asked) {
      const ok = FX.fittingTools(s, p);
      if (!ok.length) { E.shuffleDeck(s, p); log(s, p, from + ': no tool in the deck that fits.'); return false; }
      f.asked = true;
      E.ask(s, p, 'sleuteltje', { options: ok.map((c) => c.uid), from: 'deck' });
      return true;
    }
    if (!f.keyTool) {
      const tool = pl.deck.find((c) => c.uid === f.choice), fits = E.mosjesOf(pl).filter((m) => E.toolFits(m, tool));
      f.keyTool = tool.uid; f.choice = fits[0].uid;
      if (fits.length > 1) { E.ask(s, p, 'sleuteltje-mosje', { options: fits.map((m) => m.uid), from: 'field' }); return true; }
    }
    const mos = E.findMos(s, f.choice).mos, tool = pull(pl.deck, f.keyTool);
    mos.tools.push(tool);
    E.shuffleDeck(s, p);
    log(s, p, from + ': ' + E.nm(tool) + ' from the deck onto ' + E.nm(mos) + '.');
    E.toolAttached(s, p, mos, tool);
    return false;
  };

  /* SCRY: the top 3 cards of your deck back in the order picked (first pick = the new top card). kind: the question's name. */
  FX.reorderTop = function (s, p, f, from, kind) {
    const pl = s.players[p];
    if (f.top) f.order.push(f.choice); else { f.top = pl.deck.slice(0, 3).map((c) => c.uid); f.order = []; }
    const left = f.top.filter((u) => f.order.indexOf(u) < 0);
    if (left.length > 1) { E.ask(s, p, f.order.length ? kind + '2' : kind, { options: left, from: 'deck' }); return true; }
    const all = f.order.concat(left), cards = all.map((u) => pl.deck.find((c) => c.uid === u));
    pl.deck.splice(0, all.length);
    pl.deck.unshift.apply(pl.deck, cards);
    log(s, p, from + ': ' + pl.name + ' puts the top ' + all.length + ' cards back in a new order.');
    return false;
  };

  /* SWITCH: their Active with the one picked on their Bank. */
  FX.switchOpp = function (s, p, uid, from) {
    const q = E.other(p), o = s.players[q], t = o.bench.find((m) => m.uid === uid);
    if (!t) return;
    const old = E.swapActive(o, uid);
    log(s, p, from + ': ' + E.nm(t) + ' becomes the Active of ' + o.name + ', ' + E.nm(old) + ' goes to de Bank.');
    E.movedUp(s, q, t);
  };

  /* PLACE_DESTROY: the Place in play goes to its owner's discard pile. */
  FX.destroyPlace = function (s, p) {
    const old = s.place;
    s.players[old.owner].discard.push({ uid: old.uid, id: old.id });
    log(s, p, E.nm(old) + ' is destroyed.');
    s.place = null;
  };

  /* Play Place c (already out of the hand or deck). PLACE_REPLACE: a Place still in play is destroyed first; who may do that:
     E.mayReplacePlace (legal.js). It is this turn's Place for every card that asks. */
  FX.putPlace = function (s, p, c) {
    const pl = s.players[p];
    if (s.place) FX.destroyPlace(s, p);
    s.place = { uid: c.uid, id: c.id, owner: p };
    pl.placed = true;
    log(s, p, pl.name + ' plays the Place ' + E.nm(c) + '.');
    E.mosjesOf(pl).filter((m) => m.id === 'alyssa-fissa-fissa').forEach((m) => {   // Alyssa, Fissa Fissa! (9 Dec)
      const h = E.heal(m, 30);
      if (h) log(s, p, 'Fissa Fissa!: ' + E.nm(m) + ' heals ' + h + '.');
    });
  };

  /* SCRY: look at the top o.look cards, o.take of them into your hand, the rest on the bottom (in the same order). kind: the
     question's name. They don't see which cards. */
  FX.topPicks = function (s, p, f, o, kind, from) {
    const pl = s.players[p];
    if (f.top) f.took.push(f.choice); else { f.top = pl.deck.slice(0, o.look).map((c) => c.uid); f.took = []; }
    const left = f.top.filter((u) => f.took.indexOf(u) < 0);
    if (f.took.length < o.take && left.length) { E.ask(s, p, kind + (f.took.length ? '2' : ''), { options: left, from: 'deck' }); return true; }
    const top = pl.deck.splice(0, f.top.length);
    f.took.forEach((u) => pl.hand.push(pull(top, u)));
    pl.deck.push.apply(pl.deck, top);
    log(s, p, from + ': ' + pl.name + ' puts ' + f.took.length + ' of the top ' + f.top.length + ' cards into the hand, the rest on the bottom.');
    return false;
  };

  /* DAMAGE_UP_PER: show the top 3 cards, a hit for each Mosje or Special Energy, then they go to the bottom. Returns the hits. */
  FX.isPull = (c) => E.def(c).kind === 'mosje' || (E.def(c).kind === 'energy' && E.def(c).energy === 'special');
  FX.showTop = function (s, p, n, per, from) {
    const pl = s.players[p], top = pl.deck.splice(0, n), hits = top.filter(FX.isPull).length;
    pl.deck.push.apply(pl.deck, top);
    E.log(s, from + ' shows ' + top.map(E.full).join(' · ') + ': ' + hits + '× +' + per + '. They go to the bottom of the deck.', { p, big: true });
    return hits;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
