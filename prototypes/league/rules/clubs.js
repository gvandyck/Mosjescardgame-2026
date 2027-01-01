/* League try-out: who plays. Your three decks and the seven other clubs, all with decks from the game
   (js/app/bot-decks.js + one starter deck). The friends' results are made up by the bot; nobody's save is read. */
(function (G) {
  'use strict';
  const bot = (id) => G.MosjesBotDecks.find((d) => d.id === id);
  const deck = (id) => bot(id) || { id, name: 'Sterke Jongens', cards: G.MosjesEngine.deckList(id).cards };
  const YOURS = ['gandoe-michelle', 'jeffrey-martin', 'youri-chris'];
  const CLUBS = [
    { name: 'You', you: true, decks: YOURS }, { name: 'Coert', decks: ['coert-west'] }, { name: 'Michelle', decks: ['aad-tuk'] },
    { name: 'West', decks: ['martin-west'] }, { name: 'Cless & Binti', bot: true, decks: ['cless-binti'] },
    { name: 'Jisca & Alyssa', bot: true, decks: ['jisca-alyssa'] }, { name: 'Ronald & Ming', bot: true, decks: ['ronald-ming'] },
    { name: 'Sterke Jongens', bot: true, decks: ['sterke-jongens'] }
  ];
  /* How each deck is played (style.js). Yours is where you start: you can change it. */
  const PLAYS = { 'gandoe-michelle': 'defend', 'jeffrey-martin': 'attack', 'youri-chris': 'chain', 'coert-west': 'attack', 'aad-tuk': 'heal', 'martin-west': 'defend',
    'cless-binti': 'attack', 'jisca-alyssa': 'chain', 'ronald-ming': 'heal', 'sterke-jongens': 'attack' };
  const def = (id) => G.MosjesEngine.defs[id];
  /* The Mosjes in a deck, most copies first. */
  const mosjes = (id) => Object.entries(deck(id).cards).filter(([c]) => def(c).kind === 'mosje').sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ id: c, n, def: def(c) }));
  /* How many of a deck's Mosje cards hit the weakness of most of the other deck's Mosjes. */
  function matchUp(mine, theirs) {
    const weak = {}, t = mosjes(theirs), m = mosjes(mine);
    t.forEach((x) => { weak[x.def.weakness] = (weak[x.def.weakness] || 0) + x.n; });
    const main = Object.keys(weak).sort((a, b) => weak[b] - weak[a])[0], all = m.reduce((n, x) => n + x.n, 0);
    return { weak: main, hit: m.filter((x) => x.def.type === main).reduce((n, x) => n + x.n, 0), all };
  }
  G.League = Object.assign(G.League || {}, { CLUBS, YOURS, PLAYS, deck, mosjes, matchUp, def });
})(typeof window !== 'undefined' ? window : globalThis);
