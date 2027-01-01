/* Bench v2 friend match (live PvP, 14 Dec 2026): the pure part. No DOM, no Firebase, no save (unit tests load it in a vm).
   A match is one database document: who plays, both decks, and the moves in order. The engine is seeded, so both phones
   build the same game from the decks and the seed and replay the same moves (docs/proto-bench-v2/LIVE-PVP.md).
   Every move also stores the board after it (state): a game finished later, after an update changed a card, goes on from
   there instead of replaying old moves under new numbers.
   What another player writes is outside data: names and the stored board are cleaned, decks must be known cards. */
(function (G) {
  'use strict';
  const FINISHES = ['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'];
  const L = {};

  /* No tag or attribute can be made from a friend's text (the board puts ids and names into the page). */
  L.clean = (text) => String(text).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/`/g, '’');
  const reviver = (k, v) => (typeof v === 'string' ? L.clean(v) : v);

  L.seat = (match, uid) => (match.players || []).indexOf(uid);
  L.seedOf = (id, joinedAt) => id + '-' + joinedAt;

  const sorted = (o) => Object.keys(o || {}).sort().reduce((out, k) => { out[k] = o[k]; return out; }, {});
  /* The engine's deck for one side; null when it isn't a deck of known cards. Keys are sorted: the database hands a map
     back in its own order, and the order of the list decides the shuffle. */
  L.deckSpec = function (E, side, seat) {
    const cards = sorted(side && side.cards), finishes = {};
    const ids = Object.keys(cards);
    let total = 0;
    for (const id of ids) {
      const n = cards[id];
      if (!E.defs[id] || !Number.isInteger(n) || n < 1 || n > 60) return null;
      total += n;
      const f = side.finishes && side.finishes[id];
      if (Array.isArray(f)) finishes[id] = f.map((x) => (FINISHES.indexOf(x) >= 0 ? x : 'normal'));
    }
    if (!total || total > 120 || !ids.some((id) => E.defs[id].kind === 'mosje')) return null;
    return { id: 'live-' + seat, cards, finishes };
  };

  /* The board before the first move, or null (not joined yet, or a deck that can't be). */
  L.start = function (E, match) {
    if (!match.host || !match.guest || !match.joinedAt) return null;
    const decks = [L.deckSpec(E, match.host, 0), L.deckSpec(E, match.guest, 1)];
    if (!decks[0] || !decks[1]) return null;
    const g = E.newGame({ seed: L.seedOf(match.id, match.joinedAt), names: [L.clean(match.host.name), L.clean(match.guest.name)], decks });
    g.startedAt = match.joinedAt;
    return g;
  };

  /* A move as a short text, to see that the list in the database still starts with the moves played here. */
  L.moveKey = (m) => m.p + ':' + m.a;

  /* One stored move on board g → { action } or null when it can't be that player's move. */
  L.read = function (E, g, move) {
    if (!move || g.phase === 'over' || E.actor(g) !== move.p) return null;
    try {
      const action = JSON.parse(move.a);
      E.apply(g, action);   // throws when the engine refuses it
      return { action };
    } catch (e) { return null; }
  };

  /* The board as it stands in a match → { g, n, keys } or { error: 'deck' | 'move' | 'state' }.
     All moves made by this version: replayed one by one, so every move is checked. Otherwise: the stored board. */
  L.load = function (E, match, version) {
    const moves = match.moves || [];
    const keys = moves.map(L.moveKey);
    if (!moves.length || moves.every((m) => m.v === version)) {
      let g = L.start(E, match);
      if (!g) return { error: 'deck' };
      for (const m of moves) {
        const r = L.read(E, g, m);
        if (!r) return { error: 'move' };
        g = E.apply(g, r.action);
      }
      return { g, n: moves.length, keys };
    }
    try {
      const g = JSON.parse(match.state, reviver);
      if (!g || !Array.isArray(g.players) || g.players.length !== 2 || !Array.isArray(g.queue) || !Array.isArray(g.log)) return { error: 'state' };
      return { g, n: moves.length, keys };
    } catch (e) { return { error: 'state' }; }
  };

  L.endOf = (g) => (/^Turn limit/.test(g.reason || '') ? 'limit' : /no Mosje left/.test(g.reason || '') ? 'nomosje' : 'ko');

  /* What one move writes: g is the board after it. */
  L.after = function (E, match, g, action, actor, version) {
    const over = g.phase === 'over';
    return {
      moves: (match.moves || []).concat([{ p: actor, a: JSON.stringify(action), v: version }]),
      state: JSON.stringify(g),
      turnOf: over ? -1 : E.actor(g),
      turn: g.turn,
      status: over ? 'done' : 'playing',
      winner: over && (g.winner === 0 || g.winner === 1) ? g.winner : null,
      end: over ? L.endOf(g) : ''
    };
  };

  /* The next game of the same two: a fixed id, so both asking ends in one game. */
  L.rematchId = (id) => id + '-r';
  L.isRematch = (id) => /-r$/.test(id);

  /* Online: the game was on their screen in the last two and a half minutes (they say so every minute). */
  const ONLINE = 150000;
  /* Everyone else (their profiles) with who is online → [{ uid, name, online, look }], online first, then by name. */
  L.friends = (people, online, now) => people.map((p) => {
    const o = online[p.key] || {};
    return { uid: p.key, name: String(p.name || '?'), online: !!o.at && now - o.at < ONLINE, look: { pic: o.pic || '', frame: o.frame || '' } };
  }).sort((a, b) => b.online - a.online || a.name.localeCompare(b.name));

  /* One line of "Your games" → { seat, them, kind }. kind: 'asked' (a friend invites you) | 'invite' (yours, still open) |
     'ready' | 'yours' | 'theirs' | 'won' | 'lost' | 'draw'. */
  L.row = function (match, uid) {
    const seat = L.seat(match, uid);
    const other = seat === 0 ? match.guest : match.host;
    const them = other ? L.clean(other.name) : match.toName ? L.clean(match.toName) : '';
    let kind = 'theirs';
    if (match.status === 'open') kind = seat === 1 ? 'asked' : 'invite';
    else if (match.status === 'done') kind = match.winner === null || match.winner === undefined ? 'draw' : match.winner === seat ? 'won' : 'lost';
    else if (!(match.moves || []).length) kind = 'ready';
    else if (match.turnOf === seat) kind = 'yours';
    return { seat, them, kind };
  };

  /* "Your games" order: a friend's invite and your turn first, then ready, waiting, invites, finished; newest first within each. */
  const ORDER = { asked: -1, yours: 0, ready: 1, theirs: 2, invite: 3, won: 4, lost: 4, draw: 4 };
  L.sort = (matches, uid) => matches.slice().sort((a, b) => ORDER[L.row(a, uid).kind] - ORDER[L.row(b, uid).kind] || (b.updatedAt || 0) - (a.updatedAt || 0));

  G.MosjesLiveRules = L;
})(typeof window !== 'undefined' ? window : globalThis);
