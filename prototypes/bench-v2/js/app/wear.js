/* Bench v2: cards wear when you play them (Gandalf, 2 Dec 2026).
   - Every card of YOURS that went onto the table in a match (Mosje on the field, Energy or tool attached, Piecie, Snelle or Place used)
     has a 1 in 10 chance to lose half a point on one part (corners, surface or print). Cards you didn't play keep their condition.
     Half a point since 26 Dec 2026 (Gandalf: a whole point in one game was too much).
   - Centering never gets worse after printing (card wear v4, Gandalf 19 Dec 2026): the 1 in 10 stays, so each of the
     other three parts is a bit more likely than before.
   - Counts in any game that uses your deck or your cards: Player vs Bot and hot-seat (you are seat 0), also with a Random deck
     (only cards you own). Bot vs Bot never. A game you leave early doesn't count.
   - Which copy plays: with your own deck (deck-builder, 2 Dec) the copies in your deck; otherwise (a Random deck) your most worn loose copy.
   - A friend match (live PvP) wears your cards too, in either seat (note() + apply() with its own list).
   - A card in a play sleeve takes no damage: its sleeve wears instead (js/app/sleeves.js, Gandalf 31 Dec 2026).
   UI.dispatch calls MosjesWear.track(prev, next, action, actor) for every move; UI.startGame calls reset(). */
(function (global) {
  'use strict';
  const CHANCE = 0.1, DROP = 0.5;
  const WEARS = ['corners', 'surface', 'print'];   // never centering: that is set when the card is printed
  let played = {};   // uid → card id, for seat 0
  const W = { CHANCE, DROP, WEARS, rng: Math.random };

  W.reset = function () { played = {}; };
  W.played = () => Object.assign({}, played);

  const own = (c) => c.alt || c.id;   // an Alt Art wears itself, not its normal card
  function scanField(into, s, seat) {
    const pl = s.players[seat];
    [pl.active].concat(pl.bench).forEach((m) => {
      if (!m) return;
      into[m.uid] = own(m);
      (m.energy || []).concat(m.tools || []).forEach((c) => { into[c.uid] = own(c); });
    });
    const place = global.MosjesEngine.placeOf(s, seat);
    if (place) into[place.uid] = own(place);
  }
  /* One move (prev → next) into a list of played cards, for one seat. prev null: only what lies on the board. */
  W.note = function (into, seat, prev, next, a, actor) {
    if (actor === seat && a && prev) {
      const hand = prev.players[seat].hand;
      if (a.uid) { const c = hand.find((x) => x.uid === a.uid); if (c) into[c.uid] = own(c); }
      if (a.type === 'respond' && a.use) { const c = hand.find((x) => x.id === a.use && !into[x.uid]); if (c) into[c.uid] = own(c); }
    }
    scanField(into, next, seat);
  };
  W.track = (prev, next, a, actor) => W.note(played, 0, prev, next, a, actor);

  /* An old copy (condition v2) only counts whole points, so half a point would cost it a whole one. Give it the half-step
     scores (v3) first, with the same grade: its one lowest part goes up to the grade it already had (8·9·9·9 = 8.5). */
  function toHalfSteps(s) {
    if (s.v === 3) return;
    const parts = global.MosjesCopies.PARTS, g = global.MosjesCopies.gradeOf(s);
    parts.forEach((k) => { s[k] = Math.max(s[k], g); });
    s.v = 3;
  }

  /* After a match, in a Save.changeMe: wear the played cards. Returns [{ id, copy, part, from, to }] for the end screen. */
  /* `cards` (uid → card id): a friend match brings its own list (js/app/live/live-reward.js). */
  W.apply = function (p, rng, myDeck, cards) {
    cards = cards || played;
    rng = rng || W.rng;
    const Copies = global.MosjesCopies, used = {}, out = [];
    const Sleeves = global.MosjesSleeves, held = Sleeves && Sleeves.battle(p);   // null: this player has no sleeves
    Copies.upgradeAll(p);   // an old save: flaws first (condition v2)
    Object.keys(cards).forEach((uid) => {
      const id = cards[uid], list = Copies.list(p, id);
      // the most worn copy not yet used this match (several copies of one card in a deck = several copies)
      const deck = myDeck && global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id).map((u) => list.findIndex((c) => c.uid === u)).filter((k) => k >= 0) : [];
      const order = deck.concat(list.map((c, i) => i).filter((k) => deck.indexOf(k) < 0).sort((x, y) => Copies.gradeOf(list[x].scores) - Copies.gradeOf(list[y].scores)));
      const i = order.find((k) => !(used[id] || []).includes(k));
      if (i === undefined) return;   // you don't own (enough of) this card: a random deck, nothing to wear
      (used[id] = used[id] || []).push(i);
      if (held && held.hit(list[i].uid)) return;   // the sleeve took it
      if (rng() >= CHANCE) return;
      const part = WEARS[Math.floor(rng() * WEARS.length)], s = list[i].scores;
      if (s[part] <= 1) return;
      toHalfSteps(s);
      const from = s[part], to = Math.max(1, from - DROP);
      s[part] = to;
      out.push({ id, copy: i, part, from, to });
    });
    if (held) out.sleeves = held.sum();   // for the end screen
    return out;
  };

  global.MosjesWear = W;
})(window);
