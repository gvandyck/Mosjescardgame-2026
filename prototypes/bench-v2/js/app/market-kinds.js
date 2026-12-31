/* Bench v2 Market board, All cards (Gandalf, 20 Dec 2026, direction B): what kind of card each card is.
   Pure: a card definition in, words and true/false out. Used by js/app/market-filters.js (tabs, chips, friend faces).
   Kinds: All · Mosjes · Piecies · Snelle · Places · Energy. Each kind has its own subtype chips; a card with more subtypes
   (Malibu Cola: Tool · Food · Substance) counts under each. Picking Tool shows a second row (Gear / Pet / Food).
   A set card belongs to its friend: onlyFriend / playWith, a Place from the engine's own tables (E.FRIEND_PLACE,
   E.GUARD_PLACE); Snelle name the friend only in their text ("one of your Michelles"). */
(function (global) {
  'use strict';
  const E = () => global.MosjesEngine;
  const P = () => global.MosjesMarketPrices;
  const parts = (d) => String(d.subtype || '').split('·').map((s) => s.trim()).filter(Boolean);
  const has = (d, s) => parts(d).indexOf(s) >= 0;
  const txt = (d) => String(d.text || '');
  const isTool = (d) => d.kind === 'piecie' && has(d, 'Tool');
  const boost = (d) => !!(E().FRIEND_PLACE || {})[d.id] || /\bdo \+\d/.test(txt(d));
  const guard = (d) => !!(E().GUARD_PLACE || {})[d.id] || /less damage/.test(txt(d));
  const cancels = (d) => /\bcancel\b/i.test(txt(d));
  const protects = (d) => !cancels(d) && /less damage|would take damage|would be Knocked Out|remove \d+ damage|switch your Active/i.test(txt(d));
  const drawsDice = (d) => !cancels(d) && !protects(d) && /\bdraw\b|\broll/i.test(txt(d));
  const basic = (d) => d.kind === 'energy' && !!d.type;
  /* The chips per kind: [id, label, test]. "Other" chips only show when a card is in them. */
  const SUBS = {
    mosje: [['Physical', 'Physical', (d) => d.type === 'Physical'], ['Digital', 'Digital', (d) => d.type === 'Digital'], ['Creative', 'Creative', (d) => d.type === 'Creative']],
    piecie: [['substance', 'Substance', (d) => has(d, 'Substance')], ['tool', 'Tool', isTool], ['food', 'Food', (d) => has(d, 'Food')],
      ['trick', 'Trick', (d) => has(d, 'Trick')], ['attack', 'Attack', (d) => has(d, 'Attack')], ['gear', 'Gear (not a tool)', (d) => has(d, 'Gear') && !isTool(d)]],
    snelle: [['protect', 'Protect', protects], ['cancel', 'Cancel', cancels], ['draw', 'Draw & dice', drawsDice], ['other', 'Other', (d) => !cancels(d) && !protects(d) && !drawsDice(d)]],
    place: [['boost', 'Boost attacks', boost], ['guard', 'Less damage', (d) => !boost(d) && guard(d)], ['other', 'Other rules', (d) => !boost(d) && !guard(d)]],
    energy: [['basic', 'Energy', basic], ['special', 'Special Energy', (d) => !basic(d)]]
  };
  const TOOLS = [['gear', 'Gear', (d) => has(d, 'Gear')], ['pet', 'Pet', (d) => has(d, 'Pet')], ['food', 'Food', (d) => has(d, 'Food')]];
  const KINDS = [['all', 'All'], ['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['snelle', 'Snelle'], ['place', 'Places'], ['energy', 'Energy'], ['hunt', 'Hunting for']];

  /* Every friend's name (from the Mosjes): Tuk is Michelle, DJ 80/20 Gandoe, Martin West (prices.js friendOf). */
  let names = null;
  const allFriends = () => names || (names = Array.from(new Set(P().cards().map((c) => P().friendOf(c.id)).filter(Boolean))).sort());
  /* The friends a card is for: a Mosje is its friend; a set card lists them. [] = any Mosje can use it. */
  function friends(d) {
    if (d.kind === 'mosje') { const f = P().friendOf(d.id); return f ? [f] : []; }
    const set = [].concat(d.onlyFriend || [], d.playWith || []);
    if (set.length) return Array.from(new Set(set));
    if (d.kind === 'place') {
      const fp = (E().FRIEND_PLACE || {})[d.id], gp = (E().GUARD_PLACE || {})[d.id];
      return (fp && fp.who) || gp || [];
    }
    if (d.kind === 'snelle' || d.kind === 'energy') return allFriends().filter((n) => new RegExp('\\b(an?|your|his|her) ' + n + 's?\\b').test(txt(d)));
    return [];
  }
  /* A set card: one friend (two for a "play with both" card such as Minimap). A Place for five friends is not one. */
  const isSet = (d) => d.kind !== 'mosje' && (!!(d.onlyFriend || d.playWith) || friends(d).length === 1);
  /* "Physical Mosje" · "Piecie · Tool · Gear" · "Snelle" · "Place" · "Special Energy" */
  const sub = (d) => (d.substance ? ' · Substance' : '');   // a Piecie has it in its subtype
  const kindLine = (d) => d.kind === 'mosje' ? (d.type || '') + ' Mosje' : d.kind === 'piecie' ? 'Piecie' + (d.subtype ? ' · ' + d.subtype : '')
    : d.kind === 'snelle' ? 'Snelle' + sub(d) : d.kind === 'place' ? 'Place' : basic(d) ? 'Energy' : 'Special Energy' + sub(d);
  const no = (d) => '#' + (d.no || String(d.number || 0).padStart(3, '0'));
  /* What search looks through: name, epithet, effect text, subtype, number. */
  const words = (d) => [d.name, d.epithet, txt(d), d.subtype, kindLine(d), no(d), d.no || String(d.number || ''),
    d.ability && (d.ability.text || d.ability), (d.attacks || []).map((a) => (a.name || '') + ' ' + (a.text || '')).join(' ')].filter(Boolean).join(' ').toLowerCase();

  global.MosjesMarketKinds = { KINDS, SUBS, TOOLS, friends, allFriends, isSet, kindLine, no, words, isTool };
})(window);
