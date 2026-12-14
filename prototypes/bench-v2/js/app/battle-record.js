/* Bench v2: what one finished fight is written down as (battle tracking, Gandalf, 9 Dec 2026: "tracking all battles done, so we
   can later analyse what decks did well. include all fights"). Pure: no DOM, no save, no clock of its own, so the unit tests
   load it in a vm. Where it goes and who may read it: battle-store.js + firestore.rules (benchBattles). What is in it:
   docs/proto-bench-v2/BATTLES.md.
   Fights: Player vs Bot ('bot'), Auto battle ('auto'), Bot vs Bot ('watch'). Hot-seat is not on any screen and is not written down.
   A record is small on purpose (about 1.5 KB): the decks and the cards played are short text, "card-id:times,card-id:times". */
(function (G) {
  'use strict';
  let played = [{}, {}];   // cards each seat played from the hand in this fight: { cardId: times }
  const E = () => G.MosjesEngine;
  const MODES = ['bot', 'auto', 'watch', 'live'];

  /* { b: 2, a: 1 } → 'a:1,b:2' (sorted, so the same deck is always the same text). */
  const text = (cards) => Object.keys(cards || {}).filter((k) => cards[k] > 0).sort().map((k) => k + ':' + cards[k]).join(',');
  /* 'a:1,b:2' → { a: 1, b: 2 }. */
  const parse = (t) => {
    const out = {};
    String(t || '').split(',').filter(Boolean).forEach((p) => { const i = p.lastIndexOf(':'); if (i > 0) out[p.slice(0, i)] = (out[p.slice(0, i)] || 0) + (+p.slice(i + 1) || 0); });
    return out;
  };

  /* A new fight starts (UI.startGame). */
  function reset() { played = [{}, {}]; }
  /* One move into a pair of lists: a card that left the hand for the table is "played". Never throws. */
  function count(into, prev, a, actor) {
    try {
      if (!a || !prev || (actor !== 0 && actor !== 1)) return;
      const hand = prev.players[actor].hand;
      let c = a.uid ? hand.find((x) => x.uid === a.uid) : null;
      if (!c && a.type === 'respond' && a.use) c = hand.find((x) => x.id === a.use);
      if (c) into[actor][c.id] = (into[actor][c.id] || 0) + 1;
    } catch (e) { /* a record must never get in the way of a fight */ }
  }
  /* A move was made (UI.dispatch, Auto battle's skip). */
  const track = (prev, next, a, actor) => count(played, prev, a, actor);
  const playedNow = () => [Object.assign({}, played[0]), Object.assign({}, played[1])];

  /* The 30 cards a seat started with: a starter deck's id, 'random' (made from the seed, as in setup.js) or a card list. */
  function deckCards(spec, seed, p) {
    const list = spec && typeof spec === 'object' ? spec : spec === 'random' ? E().randomDeck(seed + ':' + p) : E().deckList(spec);
    return list && list.cards ? list.cards : {};
  }
  const labelOf = (spec) => String(spec && typeof spec === 'object' ? spec.id || 'custom' : spec || '?').slice(0, 60);
  /* How it ended: 'ko' (3 Knock Outs), 'nomosje' (no Mosje left), 'limit' (turn limit). From the engine's reason text. */
  function endOf(s) {
    const r = String(s.reason || '');
    return /^Turn limit/.test(r) ? 'limit' : /no Mosje left/.test(r) ? 'nomosje' : /^gave up/.test(r) ? 'giveup' : 'ko';
  }

  /* The record of a finished game s. ctx: { mode: 'bot'|'watch'|…, auto: UI.st.auto or null, decks: UI.st.decksUsed, uid, name }.
     null when this is not a fight to write down (hot-seat, a game that is not over, nobody signed in). */
  function build(s, ctx) {
    const mode = ctx.auto ? 'auto' : ctx.mode;
    if (!s || s.phase !== 'over' || MODES.indexOf(mode) < 0 || !ctx.uid || !ctx.decks || !Number.isFinite(s.startedAt)) return null;
    const seed = String(s.seed);
    const at = Math.floor(s.startedAt), pl = s.players;
    return {
      v: 1, uid: String(ctx.uid), name: String(ctx.name || '?').slice(0, 20), at, mode, seed: seed.slice(0, 40),
      n0: String(pl[0].name).slice(0, 40), n1: String(pl[1].name).slice(0, 40),
      l0: labelOf(ctx.decks[0]), l1: labelOf(ctx.decks[1]),
      d0: text(deckCards(ctx.decks[0], seed, 0)), d1: text(deckCards(ctx.decks[1], seed, 1)),
      winner: s.winner === 0 || s.winner === 1 ? s.winner : null, end: endOf(s), turns: s.turn,
      ko: [pl[0].ko.length, pl[1].ko.length], first: s.first === 1 ? 1 : 0,
      p0: text((ctx.played || played)[0]), p1: text((ctx.played || played)[1])
    };
  }

  G.MosjesBattleRecord = { reset, track, count, build, text, parse, played: playedNow, MODES };
})(typeof window !== 'undefined' ? window : globalThis);
