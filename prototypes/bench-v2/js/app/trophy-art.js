/* Bench v2: what each trophy looks like and is called (design board 8): one shape per trophy, the tier is the material
   (Brons, Zilver, Goud). Tier 0 = the pale shape of a trophy not placed yet. De Gouden Mos is drawn by css (the Obby
   mark in gold). MosjesTrophyArt: TIERS, name(id), about(id), step(id, tier), count(id, have, need), svg(id, tier). */
(function (g) {
  'use strict';
  const TIERS = ['Brons', 'Zilver', 'Goud', 'Platina'];   // Platina: set trophies only (20 Dec)
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const friend = (id) => (id.indexOf('set-') === 0 ? id.slice(4, 5).toUpperCase() + id.slice(5) : '');
  const NAME = { packs: 'Packs opened', wins: 'Wins', graded: 'Slabs graded', collection: 'Collection', toptier: 'Top Tier', tycoon: 'Market tycoon' };
  const ABOUT = { packs: 'Packs you opened.', wins: 'Vs bot and Auto battle wins.', graded: 'Slabs you had graded.',
    collection: 'Every card in the game.', toptier: 'Own a Top Tier card.', tycoon: 'Coins from selling to the shop.' };
  const UNIT = { packs: 'packs', wins: 'wins', graded: 'slabs', tycoon: 'coins', collection: 'cards', toptier: '' };
  const WORDS = { collection: ['Any version', 'All as Holo', 'All as Confetti'], toptier: ['In Holo', 'In Confetti', 'In Wavey'] };
  const SET = ['All 10s', 'All shiny 10s', 'All Confetti 10s', 'All Wavey 10s'];

  const name = (id) => NAME[id] || friend(id) + ' set';
  const about = (id) => ABOUT[id] || 'A grade 10 of every ' + friend(id) + ' Mosje.';
  /* What one tier asks. */
  function step(id, tier) {
    if (WORDS[id]) return WORDS[id][tier - 1];
    if (!NAME[id]) return SET[tier - 1];
    return num(g.MosjesSinks.flex.trophies.at[id][tier - 1]) + ' ' + UNIT[id];
  }
  const count = (id, have, need) => (id === 'toptier' ? (have >= need ? 'You have it' : 'Not yet') : num(have) + ' of ' + num(need) + ' ' + (UNIT[id] || (need === 1 ? 'Mosje' : 'Mosjes')));

  const SHAPE = {
    wins: 'M28 10h44v10h16c0 20-8 30-20 32-3 8-8 13-12 14v14h14v10H30V80h14V66c-4-1-9-6-12-14C20 50 12 40 12 20h16ZM22 30c1 7 4 11 8 12-1-4-2-8-2-12ZM72 30c0 4-1 8-2 12 4-1 7-5 8-12Z',
    packs: 'M26 10l6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6v80l-6-6-6 6-6-6-6 6-6-6-6 6-6-6-6 6ZM50 32l5 12 13 1-10 9 3 13-12-7-12 7 3-13-10-9 13-1Z',
    graded: 'M26 6h48c5 0 8 3 8 8v72c0 5-3 8-8 8H26c-5 0-8-3-8-8V14c0-5 3-8 8-8ZM27 15v15h46V15ZM27 38v47h46V38Z',
    collection: 'M8 24l26-7 17 62-26 7ZM36 12h28v68H36ZM66 17l26 7-17 62-26-7Z',
    toptier: 'M10 28l22 18 18-32 18 32 22-18-8 48H18ZM18 82h64v10H18Z',
    tycoon: 'M50 8c18 0 30 5 30 11s-12 11-30 11-30-5-30-11 12-11 30-11ZM20 29c5 5 16 8 30 8s25-3 30-8v10c0 6-12 11-30 11s-30-5-30-11ZM20 49c5 5 16 8 30 8s25-3 30-8v10c0 6-12 11-30 11s-30-5-30-11ZM20 69c5 5 16 8 30 8s25-3 30-8v12c0 6-12 11-30 11s-30-5-30-11Z',
    set: 'M50 6a34 34 0 1 1 0 68 34 34 0 0 1 0-68ZM34 70l-8 24 16-6 8 12 8-12 16 6-8-24c-5 3-10 4-16 4s-11-1-16-4Z'
  };
  const METAL = [['#ffd9b0', '#c9773a', '#f0aa6a', '#7e411a', '#e29a5c'], ['#ffffff', '#b9c3d6', '#f4f7ff', '#7f8aa3', '#e6ebf7'],
    ['#fff3c4', '#e6b24a', '#ffe9a0', '#a87610', '#ffe08a'], ['#f2f8ff', '#86c0dd', '#f1e8ff', '#3f5a73', '#c3aef0']];   // Platina: pearl white with a Wavey blue-lilac sheen
  let n = 0;

  function svg(id, tier) {
    const gid = 'trm' + (++n), metal = METAL[tier - 1];
    const grad = metal ? '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      metal.map((c, i) => '<stop offset="' + i / 4 + '" stop-color="' + c + '"/>').join('') + '</linearGradient></defs>' : '';
    const letter = metal && friend(id) ? '<text x="50" y="42" text-anchor="middle" dominant-baseline="central" class="tr-letter" fill="' + metal[3] + '">' + friend(id)[0] + '</text>' : '';
    return '<svg class="tr-art' + (metal ? '' : ' ghost') + '" viewBox="0 0 100 104" aria-hidden="true">' + grad +
      '<path fill-rule="evenodd"' + (metal ? ' fill="url(#' + gid + ')"' : '') + ' d="' + (SHAPE[id] || SHAPE.set) + '"/>' + letter + '</svg>';
  }

  g.MosjesTrophyArt = { TIERS, name, about, step, count, svg };
})(typeof window !== 'undefined' ? window : globalThis);
