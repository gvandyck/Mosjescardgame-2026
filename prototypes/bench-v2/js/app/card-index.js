/* Bench v2: #card-index, ADMIN only (Gandalf, 7 Dec 2026: "a card index which shows all cards + its #number, simple list").
   Every card of data/deck.json by number, with its picture and a search box (15 Dec: the real art, so he can check that it
   fits the name; a tap opens the card in the super zoom, js/app/card-zoom.js). No pull chances. Looks: css/screens/card-index.css.
   Online it shows for an account on the admin list, also when its admin switch is off (Gandalf playtests that way): it only
   reads card data, the powers (godmode, Market tools) still need the switch. Local (tests, playtests): with ?godmode. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const KIND = { mosje: 'Mosje', piecie: 'Piecie', place: 'Place', snelle: 'Snelle', energy: 'Energy' };
  const canSee = () => (Save.mode === 'cloud' ? Save.cloud.onAdminList() : !!(global.MosjesGodmode && global.MosjesGodmode.on()));

  const artUrl = (c) => (global.UI && UI.art ? UI.art(c) : (c.art ? '../../' + c.art : null));   // as in collection.js
  /* The small picture of an art file, made by tools/make-card-thumbs.cjs (same name rule there). The zoom uses the full art. */
  const thumbUrl = (c) => (c.art ? 'img/card-thumbs/' + c.art.replace(/^assets\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.webp' : null);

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
      art: artUrl(c), thumb: thumbUrl(c)
    }));
  }
  const words = (r) => [r.no, r.name, r.epithet, r.kind, r.type, r.rarity, r.art ? 'has art' : 'no art', global.MosjesTopTier.tag(r.id) ? 'top tier' : ''].join(' ').toLowerCase();

  const thumb = (r) => (r.art
    ? '<button class="ci-thumb" data-card="' + esc(r.id) + '" aria-label="Zoom in on ' + esc(r.name) + '"><img src="' + esc(r.thumb) + '" data-full="' + esc(r.art) + '" alt="" loading="lazy" decoding="async"></button>'
    : 'No art');
  const row = (r) => '<tr data-words="' + esc(words(r)) + '"><td class="ci-no">' + r.no + '</td>' +
    '<td class="ci-art' + (r.art ? '' : ' none') + '">' + thumb(r) + '</td>' +
    '<td class="ci-name"><b>' + esc(r.name) + '</b>' + (r.epithet ? ' <span>' + esc(r.epithet) + '</span>' : '') + global.MosjesTopTier.tag(r.id) + '</td>' +
    '<td class="ci-kind">' + r.kind + '</td><td class="ci-type">' + esc(r.type) + '</td><td class="ci-rarity">' + r.rarity + '</td></tr>';

  function zoom(id) {
    const c = global.MOSJES_DECK.cards.find((x) => x.id === id);
    global.MosjesCardZoom.open(global.MosjesCards.renderCard(c, { art: artUrl(c), width: 'min(94vw, calc(84vh * 5 / 7))' }), c.name + ', zoomed in');
  }

  function render(el) {
    if (!canSee()) { Shell.go('dashboard'); return; }
    const list = rows(), noArt = list.filter((r) => !r.art).length;
    el.innerHTML = '<div class="shell-page ci-page">' +
      global.MosjesHead.bar({ title: 'Card index', cls: 'ci-bar', right: list.length + ' cards · ' + noArt + ' without art' }) +
      '<input class="ci-search" type="search" placeholder="Search name, number, kind…" aria-label="Search the cards" autocomplete="off">' +
      '<section class="glass ci-list"><table><thead><tr><th>#</th><th class="ci-art">Art</th><th>Name</th><th class="ci-kind">Kind</th><th class="ci-type">Type</th>' +
      '<th class="ci-rarity">Rarity</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table>' +
      '<p class="ci-empty" hidden>No card matches.</p></section></div>';
    const body = el.querySelector('.ci-list tbody');
    body.onclick = (ev) => { const b = ev.target.closest('.ci-thumb'); if (b) zoom(b.dataset.card); };
    /* No small picture yet (new art): the full art. That doesn't load either: say so, instead of an empty spot. */
    body.addEventListener('error', (ev) => {
      const full = ev.target.dataset.full;
      if (full) { delete ev.target.dataset.full; ev.target.src = full; return; }
      const td = ev.target.closest('.ci-art');
      if (td) { td.classList.add('none'); td.textContent = 'Art not found'; }
    }, true);
    const box = el.querySelector('.ci-search');
    box.oninput = () => {
      const q = box.value.toLowerCase().match(/\b(?:no|has) art\b|\S+/g) || [];   // "no art" is one term: "no" alone is in card names too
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
