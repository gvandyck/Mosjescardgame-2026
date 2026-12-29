/* Bench v2: what each trophy looks like and is called (design board 8): one shape per trophy, the tier is the material
   (Brons, Zilver, Goud). Tier 0 = the pale shape of a trophy not placed yet. De Gouden Mos is drawn by css (the Obby
   mark in gold). MosjesTrophyArt: TIERS, name(id), about(id), step(id, tier), count(id, have, need), svg(id, tier). */
(function (g) {
  'use strict';
  const TIERS = ['Brons', 'Zilver', 'Goud', 'Platina'];   // Platina: sets (20 Dec) and the casino (29 Dec)
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const friend = (id) => (id.indexOf('set-') === 0 ? id.slice(4, 5).toUpperCase() + id.slice(5) : '');
  const NAME = { packs: 'Packs opened', wins: 'Wins', graded: 'Slabs graded', collection: 'Collection', toptier: 'Top Tier', tycoon: 'Market tycoon',
    'casino-won': 'Casino winner', 'casino-lost': 'Casino loser' };
  const ABOUT = { packs: 'Packs you opened.', wins: 'Vs bot and Auto battle wins.', graded: 'Slabs you had graded.',
    collection: 'Every card in the game.', toptier: 'Own a Top Tier card.', tycoon: 'Coins from selling to the shop.',
    'casino-won': 'Coins you won in the ObbyCasino.', 'casino-lost': 'Coins you lost in the ObbyCasino.' };
  const UNIT = { packs: 'packs', wins: 'wins', graded: 'slabs', tycoon: 'coins', 'casino-won': 'coins', 'casino-lost': 'coins', collection: 'cards', toptier: '' };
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
    'casino-won': 'M50 6a42 42 0 1 1 0 84 42 42 0 0 1 0-84ZM87.8 40.7A38.5 38.5 0 0 1 87.8 55.3L82.4 54.3A33 33 0 0 0 82.4 41.7ZM75.3 77.1A38.5 38.5 0 0 1 62.5 84.4L60.7 79.2A33 33 0 0 0 71.6 72.9ZM37.5 84.4A38.5 38.5 0 0 1 24.7 77.1L28.4 72.9A33 33 0 0 0 39.3 79.2ZM12.2 55.3A38.5 38.5 0 0 1 12.2 40.7L17.6 41.7A33 33 0 0 0 17.6 54.3ZM24.7 18.9A38.5 38.5 0 0 1 37.5 11.6L39.3 16.8A33 33 0 0 0 28.4 23.1ZM62.5 11.6A38.5 38.5 0 0 1 75.3 18.9L71.6 23.1A33 33 0 0 0 60.7 16.8ZM50 24L56.2 39.5L72.8 40.6L60 51.2L64.1 67.4L50 58.5L35.9 67.4L40 51.2L27.2 40.6L43.8 39.5Z',
    'casino-lost': 'M34.1 14L42.4 27L33.1 40.9L46.3 51.3L37.8 65.1L48.4 75.9L45.7 87A37 37 0 0 1 34.1 14ZM34 83.9A33.9 33.9 0 0 1 22 79.2L24.5 75.1A29 29 0 0 0 34.9 79.1ZM8.1 62.1A33.9 33.9 0 0 1 6.1 49.3L10.9 49.5A29 29 0 0 0 12.6 60.4ZM14 28.7A33.9 33.9 0 0 1 24 20.6L26.3 24.9A29 29 0 0 0 17.7 31.9ZM65.9 14L69.7 28.9L56.5 39.3L65.9 53.2L53.5 63.7L60.3 77.3L54.3 87A37 37 0 0 0 65.9 14ZM76 20.6A33.9 33.9 0 0 1 86 28.7L82.3 31.9A29 29 0 0 0 73.7 24.9ZM93.9 49.3A33.9 33.9 0 0 1 91.9 62.1L87.4 60.4A29 29 0 0 0 89.1 49.5ZM78 79.2A33.9 33.9 0 0 1 66 83.9L65.1 79.1A29 29 0 0 0 75.5 75.1Z',
    set: 'M50 6a34 34 0 1 1 0 68 34 34 0 0 1 0-68ZM34 70l-8 24 16-6 8 12 8-12 16 6-8-24c-5 3-10 4-16 4s-11-1-16-4Z'
  };
  const DISC = 'M50 6a34 34 0 1 1 0 68 34 34 0 0 1 0-68Z', RIBBON = 'M34 66l-10 30 17-7 9 13 9-13 17 7-10-30Z';   // a set medal, in two layers
  /* Per tier: 5 colours across the front, then the darkest one for the side. */
  const METAL = [['#ffe2c2', '#d98a4c', '#f4b67c', '#8d4b20', '#e9a669', '#4a230b'], ['#ffffff', '#bcc6da', '#f6f9ff', '#828da8', '#e9eef9', '#3c4459'],
    ['#fff6d2', '#ecb94f', '#ffecab', '#b27f17', '#ffe391', '#5c3f05'], ['#f2f8ff', '#86c0dd', '#f1e8ff', '#4d6c88', '#c3aef0', '#2b3d52']];   // Platina: pearl white with a Wavey blue-lilac sheen
  let n = 0;

  /* One shape as thick metal: its side (the shape again, a step lower each time), the front, and a thin light along the edge. */
  function solid(d, m, depth) {
    const id = 'trm' + (++n);
    let side = '';
    for (let i = depth; i > 0; i--) side += '<path class="tr-side" fill-rule="evenodd" transform="translate(' + (i * .55).toFixed(2) + ' ' + (i * .8).toFixed(2) + ')" fill="' + (i > depth * .6 ? m[5] : m[3]) + '" d="' + d + '"/>';
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' + m.slice(0, 5).map((c, i) => '<stop offset="' + i / 4 + '" stop-color="' + c + '"/>').join('') + '</linearGradient>' +
      '<clipPath id="' + id + 'c"><path clip-rule="evenodd" d="' + d + '"/></clipPath></defs>' + side +
      '<path fill-rule="evenodd" fill="url(#' + id + ')" d="' + d + '"/><path clip-path="url(#' + id + 'c)" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.6" d="' + d + '"/>';
  }
  function medal(m, letter) {
    const text = (x, y, fill) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" class="tr-letter" fill="' + fill + '">' + letter + '</text>';
    return solid(RIBBON, [m[1], m[3], m[1], m[5], m[3], m[5]], 4) + solid(DISC, m, 6) +
      '<circle cx="50" cy="40" r="26" fill="' + m[3] + '" fill-opacity=".28"/>' + text(50.8, 42.2, 'rgba(255,255,255,.7)') + text(50, 41, m[5]);
  }

  function svg(id, tier) {
    const m = METAL[tier - 1], shape = SHAPE[id] || SHAPE.set;
    return '<svg class="tr-art' + (m ? '' : ' ghost') + '" viewBox="-4 0 110 112" aria-hidden="true">' +
      (!m ? '<path fill-rule="evenodd" d="' + shape + '"/>' : friend(id) ? medal(m, friend(id)[0]) : solid(shape, m, 6)) + '</svg>';
  }

  g.MosjesTrophyArt = { TIERS, name, about, step, count, svg };
})(typeof window !== 'undefined' ? window : globalThis);
