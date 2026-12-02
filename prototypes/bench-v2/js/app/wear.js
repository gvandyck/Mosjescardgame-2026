/* Bench v2: cards wear when you play them (Gandalf, 2 Dec 2026).
   - Every card of YOURS that went onto the table in a match (Mosje on the field, Energy or tool attached, Piecie, Snelle or Place used)
     has a 1 in 10 chance to lose 1 point on one part (centering, corners, surface or print). Cards you didn't play keep their condition.
   - Counts in any game that uses your deck or your cards: Player vs Bot and hot-seat (you are seat 0), also with a Random deck
     (only cards you own). Bot vs Bot never. A game you leave early doesn't count.
   - Which copy plays: with your own deck (deck-builder, 2 Dec) the copies in your deck; otherwise (a Random deck) your most worn loose copy.
   UI.dispatch calls MosjesWear.track(prev, next, action, actor) for every move; UI.startGame calls reset(). */
(function (global) {
  'use strict';
  const CHANCE = 0.1;
  let played = {};   // uid → card id, for seat 0
  const W = { CHANCE, rng: Math.random };

  W.reset = function () { played = {}; };
  W.played = () => Object.assign({}, played);

  function scanField(s) {
    const pl = s.players[0];
    [pl.active].concat(pl.bench).forEach((m) => {
      if (!m) return;
      played[m.uid] = m.id;
      (m.energy || []).concat(m.tools || []).forEach((c) => { played[c.uid] = c.id; });
    });
    if (s.place && s.place.owner === 0) played[s.place.uid] = s.place.id;
  }
  W.track = function (prev, next, a, actor) {
    if (actor === 0 && a) {
      const hand = prev.players[0].hand;
      if (a.uid) { const c = hand.find((x) => x.uid === a.uid); if (c) played[c.uid] = c.id; }
      if (a.type === 'respond' && a.use) { const c = hand.find((x) => x.id === a.use && !played[x.uid]); if (c) played[c.uid] = c.id; }
    }
    scanField(next);
  };

  /* After a match, in a Save.changeMe: wear the played cards. Returns [{ id, copy, part, from, to }] for the end screen. */
  W.apply = function (p, rng, myDeck) {
    rng = rng || W.rng;
    const Copies = global.MosjesCopies, used = {}, out = [];
    Copies.upgradeAll(p);   // an old save: flaws first (condition v2), so a hit is exactly 1 grade
    Object.keys(played).forEach((uid) => {
      const id = played[uid], list = Copies.list(p, id);
      // the most worn copy not yet used this match (several copies of one card in a deck = several copies)
      const deck = myDeck && global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id).map((u) => list.findIndex((c) => c.uid === u)).filter((k) => k >= 0) : [];
      const order = deck.concat(list.map((c, i) => i).filter((k) => deck.indexOf(k) < 0).sort((x, y) => Copies.gradeOf(list[x].scores) - Copies.gradeOf(list[y].scores)));
      const i = order.find((k) => !(used[id] || []).includes(k));
      if (i === undefined) return;   // you don't own (enough of) this card: a random deck, nothing to wear
      (used[id] = used[id] || []).push(i);
      if (rng() >= CHANCE) return;
      const part = Copies.PARTS[Math.floor(rng() * 4)], s = list[i].scores;
      if (s[part] <= 1) return;
      out.push({ id, copy: i, part, from: s[part], to: s[part] - 1 });
      s[part] -= 1;
    });
    return out;
  };

  global.MosjesWear = W;
})(window);
