/* Bench v2 engine: shared helpers (state lookup, RNG, log).
   Classic script: everything hangs off globalThis.MosjesEngine so it runs
   in the browser with no build step and in Node (tests) through vm. */
(function (E) {
  'use strict';

  /* Seeded RNG (mulberry32). The RNG state lives in the game state, so a seed replays the same game. */
  E.rand = function (s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  E.die = (s) => 1 + Math.floor(E.rand(s) * 6);
  E.shuffle = function (s, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(E.rand(s) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  E.seedFrom = function (text) {
    let h = 2166136261;
    for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h | 0;
  };

  /* Card definitions by id (set by setDeck). */
  E.defs = {};
  E.setDeck = function (deck) {
    E.deck = deck;
    E.defs = {};
    deck.cards.forEach((c) => { E.defs[c.id] = c; });
    E.faces = {};
    deck.cards.forEach((c) => { if (c.altOf) E.faces[c.id] = Object.assign({}, c, { id: c.altOf }); });
  };
  /* An Alt Art (29 Dec 2026) is in a game as its normal card, so every rule and the bot treat them the same: { id: the normal card,
     alt: the Alt Art's id }. Only what you see differs: E.def(card) then has the Alt Art's picture. */
  E.faces = {};
  E.cardOf = (id) => (E.faces[id] ? { id: E.faces[id].id, alt: id } : { id });
  E.altOn = (from, to) => { if (from.alt) to.alt = from.alt; return to; };   // a card that changes place keeps its picture
  E.faceId = (inst) => inst.alt || inst.id;   // the card you own and see
  E.def = (instOrId) => (typeof instOrId === 'string' ? E.defs[instOrId] : (instOrId.alt && E.faces[instOrId.alt]) || E.defs[instOrId.id]);

  E.other = (p) => 1 - p;
  E.clone = (s) => JSON.parse(JSON.stringify(s));
  E.mosjesOf = (pl) => (pl.active ? [pl.active] : []).concat(pl.bench);
  E.mostHurtFirst = (pl) => E.mosjesOf(pl).sort((a, b) => b.damage - a.damage);   // the heal attacks' default pick
  E.energyCount = (pl) => E.mosjesOf(pl).reduce((n, m) => n + E.energyOn(m), 0);

  /* Find a Mosje in play by uid: { p, mos, where: 'active' | 'bench', index } */
  E.findMos = function (s, uid) {
    for (let p = 0; p < 2; p++) {
      const pl = s.players[p];
      if (pl.active && pl.active.uid === uid) return { p, mos: pl.active, where: 'active', index: 0 };
      const i = pl.bench.findIndex((m) => m.uid === uid);
      if (i >= 0) return { p, mos: pl.bench[i], where: 'bench', index: i };
    }
    return null;
  };
  E.handCard = (pl, uid) => pl.hand.find((c) => c.uid === uid);
  E.takeFromHand = function (pl, uid) {
    const i = pl.hand.findIndex((c) => c.uid === uid);
    if (i < 0) throw new Error('Card not in hand: ' + uid);
    return pl.hand.splice(i, 1)[0];
  };

  /* Display name: "Jeffrey" for Mosjes, card name otherwise. */
  E.nm = (inst) => E.def(inst).name;
  E.full = (inst) => { const f = E.def(inst), d = (f.altOf && E.defs[f.altOf]) || f; return d.epithet ? d.name + ', ' + d.epithet : d.name; };
  E.shuffleDeck = (s, p) => { E.shuffle(s, s.players[p].deck); };

  /* Log entry: tagged with turn and player so the UI can build a recap of a turn. */
  E.log = function (s, text, opts) {
    const line = { n: s.log.length, t: s.turn, p: opts && opts.p !== undefined ? opts.p : s.current, text, big: !!(opts && opts.big) };
    if (opts && opts.roll) line.roll = opts.roll;   // dice on the table: E.rollOf (react.js), for the dice throw (js/ui/fx-dice.js)
    s.log.push(line);
  };

  E.draw = function (s, p, n) {
    const pl = s.players[p];
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      if (!pl.deck.length) { E.log(s, pl.name + "'s deck is empty: no draw.", { p }); break; }
      pl.hand.push(pl.deck.shift());
      drawn++;
    }
    /* Gevalletje Klakkeloos: count what the player of a Piecie draws while it works. */
    if (s.flow && s.flow.kind === 'piecie' && s.flow.p === p) s.flow.drew = (s.flow.drew || 0) + drawn;
    return drawn;
  };

  E.deckList = (id) => (E.deck.decks || []).find((d) => d.id === id);

  /* "A Coert", "a Ronald": the friend a Mosje is (FPS Coert and Flightsim Coert are Coerts, Parkour West is West). */
  E.friend = (m) => { const d = E.def(m); return d.friend || d.name; };
  E.isFriend = (m, names) => names.indexOf(E.friend(m)) >= 0;
  E.isTool = (inst) => { const d = E.def(inst); return d.kind === 'piecie' && /^Tool/.test(d.subtype || ''); };
  E.isPet = (inst) => /Pet/.test(E.def(inst).subtype || '');
  /* HP_UP: the tools that add HP (the pop-up and the bot read it). "HP left" = that minus the damage. */
  E.TOOL_HP = { 'dumbbells': 20, 'chestpress': 20, 'glute-day': 40 };
  E.maxHp = (m) => m.tools.reduce((n, t) => n + (E.TOOL_HP[t.id] || 0), E.def(m).hp + E.RAID.hp * (m.ice || 0));   // m.ice: Tarkovia: Icebreaker (sets.js)
  E.hpLeft = (m) => E.maxHp(m) - m.damage;
  /* PLACES (Gandalf, 2 Jan 2027): each player has one Place on their own side (s.places[p]), and it works only for that
     player ("Own side only"). s.place is a board of a friend match from before this rule (or from a friend who has not
     reloaded yet): its one Place counts for its owner. */
  const oldPlace = (s, p) => (s.place && (s.place.owner === 1 ? 1 : 0) === p ? s.place : null);
  E.placeOf = (s, p) => oldPlace(s, p) || (s.places && s.places[p]) || null;
  E.placeIs = (s, id, p) => { const c = E.placeOf(s, p); return !!c && c.id === id; };   // does player p have Place id?
  E.snelleAllowed = (s, p) => !E.placeIs(s, 'dooie-boel', E.other(p));   // "Your opponent can't play Snelle."
  E.onBench = (s, m) => s.players.some((pl) => pl.bench.indexOf(m) >= 0);
  /* Afblijven! (7 Dec 2026): until its player's next turn only attack damage can touch their Mosjes: nothing is put on
     them (not by their own cards either) and no tool is destroyed or taken. */
  E.handsOff = (s, pl) => pl.handsOffUntil >= s.turn;
  E.handsOffMos = (s, m) => s.players.some((pl) => E.handsOff(s, pl) && E.mosjesOf(pl).indexOf(m) >= 0);
  /* Damage that lands at the end of the turn (Sloepoe, Blikje Monsteros). */
  E.laterDamage = (m, n, from) => { m.endFrom = m.endDamage ? m.endFrom + ' + ' + from : from; m.endDamage = (m.endDamage || 0) + n; };
  /* Can player p put no damage on Mosje m because it is on de Bank? → the card that says so: its owner has Zo is Natuur, or an Active
     Ronald, Dr. Phil-osoof (both only against the opponent: your own cards still hurt your own Bank). */
  E.bankSafe = function (s, m, p) {
    if (!E.onBench(s, m)) return '';
    const q = E.other(p), o = s.players[q];
    if (o.bench.indexOf(m) >= 0 && E.placeIs(s, 'zo-is-natuur', q)) return 'Zo is Natuur';
    return o.active && o.active.id === 'ronald-dr-phill-osoof' && o.bench.indexOf(m) >= 0 ? E.full(o.active) : '';
  };
  /* Put damage on a Mosje (not an attack), by a card of player p. Returns the damage put on. */
  E.putDamage = function (s, m, n, p) {
    if (E.handsOffMos(s, m)) {
      E.log(s, 'Afblijven!: no damage on ' + E.nm(m) + '.', { p });
      return 0;
    }
    if (E.toploaded && E.toploaded(s, m)) {
      E.log(s, 'Toploader: no damage on ' + E.nm(m) + ' from their Piecies.', { p });
      return 0;
    }
    const safe = E.bankSafe(s, m, p);
    if (safe) {
      E.log(s, safe + ': no damage on ' + E.nm(m) + ' (de Bank).', { p });
      return 0;
    }
    m.damage += n;
    return n;
  };
  E.heal = (m, n) => { const h = Math.min(n, m.damage); m.damage -= h; return h; };
  /* Swap the Active with a Benched Mosje (retreat, switch, Bodyguard). */
  E.swapActive = function (pl, benchUid) {
    const i = pl.bench.findIndex((m) => m.uid === benchUid);
    if (i < 0) throw new Error('Pick a Mosje on de Bank');
    const old = pl.active;
    pl.active = pl.bench[i];
    pl.bench[i] = old;
    E.leaveActive(old);
    pl.active.movedUp = true;
    return old;
  };

  /* Type triangle: Physical > Digital > Creative > Physical */
  E.BEATS = { Physical: 'Digital', Digital: 'Creative', Creative: 'Physical' };
  E.beats = (a, b) => E.BEATS[a] === b;
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
