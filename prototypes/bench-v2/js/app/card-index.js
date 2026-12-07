/* Bench v2: #card-index, ADMIN only (Gandalf, 7 Dec 2026: "a card index which shows all cards + its #number, simple list").
   Every card of data/deck.json by number, with a search box. No pull chances. Looks: css/screens/card-index.css.
   Online it shows for an account on the admin list, also when its admin switch is off (Gandalf playtests that way): it only
   reads card data, the powers (godmode, Market tools) still need the switch. Local (tests, playtests): with ?godmode. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const KIND = { mosje: 'Mosje', piecie: 'Piecie', place: 'Place', snelle: 'Snelle', energy: 'Energy' };
  const canSee = () => (Save.mode === 'cloud' ? Save.cloud.onAdminList() : !!(global.MosjesGodmode && global.MosjesGodmode.on()));

  function rows() {
    const P = global.MOSJES_PACKS;
    const group = (id) => (P.rarities.find((r) => r.id === P.rarity[id]) || {}).name || '–';   // the price group
    return global.MOSJES_DECK.cards.slice().sort((a, b) => a.number - b.number).map((c) => ({
      id: c.id,
      no: '#' + String(c.number).padStart(3, '0'),
      name: c.name, epithet: c.epithet || '',
      kind: KIND[c.kind] || c.kind,
      type: c.kind === 'mosje' ? c.type : '',
      rarity: group(c.id),
      art: !!c.art
    }));
  }
  const words = (r) => [r.no, r.name, r.epithet, r.kind, r.type, r.rarity, r.art ? 'has art' : 'no art', global.MosjesTopTier.tag(r.id) ? 'top tier' : ''].join(' ').toLowerCase();

  const row = (r) => '<tr data-words="' + esc(words(r)) + '"><td class="ci-no">' + r.no + '</td>' +
    '<td class="ci-name"><b>' + esc(r.name) + '</b>' + (r.epithet ? ' <span>' + esc(r.epithet) + '</span>' : '') + global.MosjesTopTier.tag(r.id) + '</td>' +
    '<td class="ci-kind">' + r.kind + '</td><td class="ci-type">' + esc(r.type) + '</td><td class="ci-rarity">' + r.rarity + '</td>' +
    '<td class="ci-art' + (r.art ? '' : ' none') + '">' + (r.art ? 'Art' : 'No art') + '</td></tr>';

  function render(el) {
    if (!canSee()) { Shell.go('dashboard'); return; }
    const list = rows(), noArt = list.filter((r) => !r.art).length;
    el.innerHTML = '<div class="shell-page ci-page">' +
      global.MosjesHead.bar({ title: 'Card index', cls: 'ci-bar', right: list.length + ' cards · ' + noArt + ' without art' }) +
      '<input class="ci-search" type="search" placeholder="Search name, number, kind…" aria-label="Search the cards" autocomplete="off">' +
      '<section class="glass ci-list"><table><thead><tr><th>#</th><th>Name</th><th class="ci-kind">Kind</th><th class="ci-type">Type</th>' +
      '<th class="ci-rarity">Rarity</th><th class="ci-art">Art</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table>' +
      '<p class="ci-empty" hidden>No card matches.</p></section></div>';
    const box = el.querySelector('.ci-search');
    box.oninput = () => {
      const q = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      el.querySelectorAll('.ci-list tbody tr').forEach((tr) => {
        tr.hidden = !q.every((w) => tr.dataset.words.includes(w));
        if (!tr.hidden) shown++;
      });
      el.querySelector('.ci-empty').hidden = shown > 0;
    };
  }

  /* The one way in: a link in the top bar (js/app/top-bar.js). */
  const link = (here) => (canSee() ? '<a class="btn ghost ci-link' + (here ? ' here" aria-current="page' : '') + '" href="#card-index">Card index</a>' : '');

  global.MosjesCardIndex = { canSee, link };
  Shell.route('card-index', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
