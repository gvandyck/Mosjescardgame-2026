/* Bench v2: #card-index, ADMIN only (Gandalf, 7 Dec 2026: "a card index which shows all cards + its #number, simple list").
   Every card of data/deck.json by number, with its picture and a search box (15 Dec: the real art, so he can check that it
   fits the name; a tap opens the card in the super zoom, js/app/card-zoom.js). No pull chances. Looks: css/screens/card-index.css.
   Online it shows for an account on the admin list, also when its admin switch is off (Gandalf playtests that way): it only
   reads card data, the powers (godmode, Market tools) still need the switch. Local (tests, playtests): with ?godmode.
   17 Dec: a "Needs changes" tick per card (js/app/card-ticks.js). 20 Dec: a note per card, also from the zoom, a "With notes"
   filter, and "Copy notes" under the list: every ticked or noted card as text for a Claude chat (js/app/card-notes.js).
   20 Dec: a "Needs changes" filter too (both on = either), and "Marked first": ticked or noted cards on top, each part by number. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const Ticks = global.MosjesCardTicks, Notes = global.MosjesCardNotes;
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
  const words = (r) => [Notes.get(r.id), r.no, r.name, r.epithet, r.kind, r.type, r.rarity, r.art ? 'has art' : 'no art', global.MosjesTopTier.tag(r.id) ? 'top tier' : ''].join(' ').toLowerCase();

  const thumb = (r) => (r.art
    ? '<button class="ci-thumb" data-card="' + esc(r.id) + '" aria-label="Zoom in on ' + esc(r.name) + '"><img src="' + esc(r.thumb) + '" data-full="' + esc(r.art) + '" alt="" loading="lazy" decoding="async"></button>'
    : 'No art');
  const TICK = '<i aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.4 3.4L13 4.8"/></svg></i>Needs changes';
  const PEN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13l.6-2.8L10.8 3a1.4 1.4 0 012 2l-7.2 7.2z"/></svg>';
  const full = (r) => r.no + ' ' + r.name + (r.epithet ? ' · ' + r.epithet : '');
  const noteBtn = (r) => '<button class="btn ci-note-btn" data-note="' + esc(r.id) + '" aria-pressed="' + !!Notes.get(r.id) + '" aria-label="' +
    esc(full(r)) + ': note">' + PEN + '<span>' + (Notes.get(r.id) ? 'Edit note' : 'Note') + '</span></button>';
  const check = (r) => '<div class="ci-acts"><button class="btn ci-tick" data-tick="' + esc(r.id) + '" aria-pressed="' + Ticks.has(r.id) + '" aria-label="' +
    esc(full(r)) + ': Needs changes">' + TICK + '</button>' + noteBtn(r) + '</div>';
  const noteText = (r) => '<p class="ci-note"' + (Notes.get(r.id) ? '' : ' hidden') + '>' + esc(Notes.get(r.id)) + '</p>';
  const row = (r) => '<tr data-id="' + esc(r.id) + '" data-words="' + esc(words(r)) + '"><td class="ci-no">' + r.no + '</td>' +
    '<td class="ci-art' + (r.art ? '' : ' none') + '">' + thumb(r) + '</td>' +
    '<td class="ci-name"><b>' + esc(r.name) + '</b>' + (r.epithet ? ' <span>' + esc(r.epithet) + '</span>' : '') + global.MosjesTopTier.tag(r.id) + noteText(r) + '</td>' +
    '<td class="ci-kind">' + r.kind + '</td><td class="ci-type">' + esc(r.type) + '</td><td class="ci-rarity">' + r.rarity + '</td><td class="ci-check">' + check(r) + '</td></tr>';

  /* The note of one card in a pop-up: Save, Clear note (empties it), Cancel. after(text) redraws the row. */
  async function editNote(r, after) {
    const had = Notes.get(r.id);
    const yes = await global.MosjesConfirm.open({
      title: full(r), ok: 'Save note',
      html: '<label class="ci-note-lbl" for="ci-note-in">What should change on this card?</label>' +
        '<textarea id="ci-note-in" class="ci-note-in" rows="4" maxlength="1000" placeholder="e.g. new art, attack too weak">' + esc(had) + '</textarea>' +
        (had ? '<button class="btn link ci-note-clear">Clear note</button>' : ''),
      onOpen(el) {
        el.classList.add('ci-note-pop');
        const ta = el.querySelector('textarea'), clr = el.querySelector('.ci-note-clear');
        const save = () => el.querySelector('[data-c=yes]').click();
        if (clr) clr.addEventListener('click', () => { ta.value = ''; save(); });
        ta.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) save(); });
        setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });   // after the dialog focused Save
        noteBox = ta;
      }
    });
    if (yes) after(Notes.set(r.id, noteBox.value));
  }
  let noteBox = null;

  function zoom(r, after) {
    const c = global.MOSJES_DECK.cards.find((x) => x.id === r.id);
    global.MosjesCardZoom.open(global.MosjesCards.renderCard(c, { art: artUrl(c), width: 'min(94vw, calc(76vh * 5 / 7))' }), c.name + ', zoomed in',
      { label: PEN + (Notes.get(r.id) ? 'Edit note' : 'Add note'), run: () => editNote(r, after) });
  }

  function render(el) {
    if (!canSee()) { Shell.go('dashboard'); return; }
    const list = rows(), noArt = list.filter((r) => !r.art).length;
    el.innerHTML = '<div class="shell-page ci-page">' +
      global.MosjesHead.bar({ title: 'Card index', cls: 'ci-bar', right: list.length + ' cards · ' + noArt + ' without art' }) +
      '<div class="ci-find"><input class="ci-search" type="search" placeholder="Search name, number, kind, note…" aria-label="Search the cards" autocomplete="off">' +
      '<div class="ci-chips"><button class="chip ci-ticked" aria-pressed="false"></button><button class="chip ci-only" aria-pressed="false"></button>' +
      '<button class="chip ci-first" aria-pressed="false">Marked first</button></div></div>' +
      '<section class="glass ci-list"><table><thead><tr><th>#</th><th class="ci-art">Art</th><th>Name</th><th class="ci-kind">Kind</th><th class="ci-type">Type</th>' +
      '<th class="ci-rarity">Rarity</th><th class="ci-check">Changes</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table>' +
      '<p class="ci-empty" hidden>No card matches.</p></section>' +
      '<div class="ci-end"><button class="btn big primary ci-copy"></button><button class="btn link ci-clear">Clear all ticks</button></div></div>';
    const body = el.querySelector('.ci-list tbody');
    const copy = el.querySelector('.ci-copy'), clear = el.querySelector('.ci-clear');
    const only = el.querySelector('.ci-only'), ticked = el.querySelector('.ci-ticked'), first = el.querySelector('.ci-first'), byId = (id) => list.find((r) => r.id === id);
    const count = () => {   // every ticked or noted card counts, also the ones the search hides
      const n = Notes.of(list).length, notes = list.filter((r) => Notes.get(r.id)).length;
      copy.textContent = 'Copy notes (' + n + ')';
      copy.disabled = !n;
      clear.disabled = !Ticks.of(list).length;
      only.textContent = 'With notes (' + notes + ')';
      ticked.textContent = 'Needs changes (' + Ticks.of(list).length + ')';
    };
    /* A note changed: its row shows it (marker + text), and search and the filter know it. */
    const noted = (r) => (t) => {
      const tr = body.querySelector('tr[data-id="' + CSS.escape(r.id) + '"]');
      tr.querySelector('.ci-note-btn').setAttribute('aria-pressed', !!t);
      tr.querySelector('.ci-note-btn span').textContent = t ? 'Edit note' : 'Note';
      const p = tr.querySelector('.ci-note'); p.textContent = t; p.hidden = !t;
      tr.dataset.words = words(r).toLowerCase();
      count(); filter();
    };
    body.onclick = (ev) => {
      const t = ev.target.closest('.ci-tick'), n = ev.target.closest('.ci-note-btn'), b = ev.target.closest('.ci-thumb');
      if (t) { t.setAttribute('aria-pressed', Ticks.toggle(t.dataset.tick)); count(); }
      else if (n) editNote(byId(n.dataset.note), noted(byId(n.dataset.note)));
      else if (b) zoom(byId(b.dataset.card), noted(byId(b.dataset.card)));
    };
    copy.onclick = () => global.UI.copyText(Notes.text(Notes.of(list)));   // says "Copied", or shows the text to copy by hand
    const on = (b) => b.getAttribute('aria-pressed') === 'true';
    const flip = (b) => () => { b.setAttribute('aria-pressed', !on(b)); filter(); };
    only.onclick = flip(only); ticked.onclick = flip(ticked); first.onclick = flip(first);
    const marked = (id) => Ticks.has(id) || !!Notes.get(id);
    clear.onclick = async () => {
      if (!(await global.MosjesConfirm.open({ title: 'Clear all ' + Ticks.of(list).length + ' ticks?', ok: 'Clear', cancel: 'Keep' }))) return;
      Ticks.clear();
      body.querySelectorAll('.ci-tick').forEach((t) => t.setAttribute('aria-pressed', 'false'));
      count();
    };
    /* No small picture yet (new art): the full art. That doesn't load either: say so, instead of an empty spot. */
    body.addEventListener('error', (ev) => {
      const full = ev.target.dataset.full;
      if (full) { delete ev.target.dataset.full; ev.target.src = full; return; }
      const td = ev.target.closest('.ci-art');
      if (td) { td.classList.add('none'); td.textContent = 'Art not found'; }
    }, true);
    const box = el.querySelector('.ci-search');
    /* The order: by number, or the marked cards first (each part by number). Rows are moved, not redrawn. */
    const order = () => {
      const want = on(first) ? list.filter((r) => marked(r.id)).concat(list.filter((r) => !marked(r.id))) : list;
      want.forEach((r) => body.appendChild(body.querySelector('tr[data-id="' + CSS.escape(r.id) + '"]')));
    };
    const filter = () => {
      order();
      const q = box.value.toLowerCase().match(/\b(?:no|has) art\b|\S+/g) || [];   // "no art" is one term: "no" alone is in card names too
      let shown = 0;
      el.querySelectorAll('.ci-list tbody tr').forEach((tr) => {
        const id = tr.dataset.id, any = on(only) || on(ticked);
        tr.hidden = !q.every((w) => tr.dataset.words.includes(w)) || (any && !((on(only) && Notes.get(id)) || (on(ticked) && Ticks.has(id))));
        if (!tr.hidden) shown++;
      });
      el.querySelector('.ci-empty').hidden = shown > 0;
    };
    box.oninput = filter;
    count();
  }

  /* The one way in: a link in the top bar (js/app/top-bar.js). */
  const link = (here) => (canSee() ? '<a class="btn ghost ci-link' + (here ? ' here" aria-current="page' : '') + '" href="#card-index">Card index</a>' : '');

  global.MosjesCardIndex = { canSee, link };
  Shell.route('card-index', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
