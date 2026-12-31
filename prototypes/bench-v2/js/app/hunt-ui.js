/* Bench v2 "Hunting for" (Gandalf, 31 Dec 2026: "a list players can add/change/edit" under the Shop's Looks and Auto opener, and
   on the Market). It is the list of js/app/track.js (what "Track" was before), so nothing new is saved.
   MosjesHuntUI: door() = the row in the Shop's side column; open() = the list in a pop-up: a card opens the sheet with its
   versions (js/app/track-ui.js), × takes it off, "Add cards" is the picker with the Collection's search, filters and sort;
   edit() = the button on the Market's tab (js/app/market-all.js). Pop-up: the shared confirm dialog. Looks: css/hunt.css. */
(function (global, Shell, Save, Track) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const CF = () => global.MosjesCollFilter;
  const CS = () => global.MosjesCollSort;
  const Q = () => global.MosjesHuntSearch;
  const def = (id) => global.MosjesEngine.def(id);
  const plural = (n) => n + (n === 1 ? ' card' : ' cards');
  const ids = () => Track.list().filter(def).sort((a, b) => (def(a).number || 999) - (def(b).number || 999));
  const face = (d) => global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--ask-w)', finish: 'normal' });

  const small = () => { const n = ids().length; return n ? plural(n) : ''; };
  const door = () => '<section class="glass hunt-door" data-hunt-door><div><b>Hunting for</b><small data-hunt-n>' + small() + '</small></div><button type="button" class="btn" data-hunt-open>Open</button></section>';
  const edit = () => '<button type="button" class="btn hunt-edit" data-hunt-open>' + (ids().length ? 'Edit list' : 'Add cards') + '</button>';

  /* "Slabs and loose · Any version" · "Slabs · Holo, Wavey" */
  function what(id) {
    const t = Track.get(id), all = global.MosjesTrackUI.finishes(id), on = all.filter((f) => t.off.indexOf(f) < 0);
    return (t.slabs && t.loose ? 'Slabs and loose' : t.slabs ? 'Slabs' : 'Loose cards') + ' · ' + (on.length === all.length ? 'Any version' : on.map((f) => global.MosjesCopies.NAMES[f] || f).join(', '));
  }
  const row = (id) => '<li class="hunt-row"><button type="button" class="hunt-go" data-hunt-edit="' + esc(id) + '" aria-label="' + esc('Change ' + U().cardName(id)) + '">' + face(def(id)) +
    '<span><b>' + esc(U().cardName(id)) + '</b><small>' + esc(what(id)) + '</small></span></button><button type="button" class="x-close" data-hunt-drop="' + esc(id) + '" aria-label="' + esc('Stop hunting ' + U().cardName(id)) + '">×</button></li>';

  /* The list. → { edit: card id } | { pick: true } | null (closed) */
  async function list() {
    let next = null;
    const yes = await global.MosjesConfirm.open({ title: 'Hunting for', ok: 'Add cards', cancel: 'Close', html: '<div class="ask-body"><ul class="hunt-list"></ul></div>', onOpen(el) {
      el.classList.add('ask-pop', 'hunt-pop');
      const ul = el.querySelector('.hunt-list'), draw = () => { ul.innerHTML = ids().map(row).join(''); };
      draw();
      ul.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-hunt-drop],[data-hunt-edit]');
        if (!b) return;
        if (b.dataset.huntEdit) { next = { edit: b.dataset.huntEdit }; global.MosjesConfirm.close(false); return; }
        Track.set(b.dataset.huntDrop, null).then(() => { draw(); (ul.querySelector('[data-hunt-drop]') || el.querySelector('[data-c=yes]')).focus({ preventScroll: true }); });
      });
    } });
    return next || (yes ? { pick: true } : null);
  }

  /* The picker: a tap puts a card on the list or takes it off, nothing changes until Save. */
  const FILTERS = [['all', 'All'], ['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy'], ['substance', 'Substance'], ['missing', 'Missing']];
  const SORTS = [['number', '#'], ['rarity', 'Rarity'], ['name', 'Name']];
  const abc = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
  const BY = { number: () => 0, rarity: (a, b) => CS().pullRank(b.id) - CS().pullRank(a.id), name: (a, b) => abc(U().cardName(a.id), U().cardName(b.id)) };
  async function pick() {
    const CARDS = global.MosjesMarketPrices.cards().map((c) => def(c.id)).filter(Boolean).sort((a, b) => (a.number || 999) - (b.number || 999));
    const me = Save.me(), before = ids(), on = new Set(before);
    let kinds = [], types = [], sort = 'number', turned = false;
    const only = () => kinds.filter((k) => k !== 'substance' && k !== 'missing');
    Q().clear();
    const yes = await global.MosjesConfirm.open({ title: 'Choose cards', ok: 'Save', cancel: 'Back', html: '<div class="ask-body"><div class="hunt-tools"></div><div class="ask-cards"></div></div>', onOpen(el) {
      el.classList.add('ask-pop', 'hunt-pop');
      const tools = el.querySelector('.hunt-tools'), grid = el.querySelector('.ask-cards'), ok = el.querySelector('[data-c=yes]');
      const total = () => { ok.textContent = 'Save · ' + plural(on.size); };
      const chips = () => '<div class="coll-chips" role="group" aria-label="Show">' + FILTERS.map(([k, l]) => { const p = k === 'all' ? !kinds.length : kinds.includes(k);
        return '<button type="button" class="chip' + (p ? ' on' : '') + '" data-filter="' + k + '" aria-pressed="' + p + '">' + l + '</button>'; }).join('') + '</div>' +
        CF().bar(CF().types(CARDS, only()), types) + CS().bar(SORTS, sort, turned);
      function shown() {
        const pool = kinds.includes('missing') ? CARDS.filter((c) => !global.MosjesOwned.has(me, c.id)) : CARDS;
        const list = CF().pick(pool, only(), types, kinds.includes('substance')).filter(Q().hit);
        return Q().nameFirst(list.map((c, i) => [c, i]).sort((a, b) => (turned ? -1 : 1) * (BY[sort](a[0], b[0]) || (sort === 'number' ? (a[0].number || 999) - (b[0].number || 999) : 0)) || (a[0].number || 999) - (b[0].number || 999)).map((x) => x[0]));
      }
      function cards() {
        const list = shown();
        grid.innerHTML = list.length ? list.map((c) => '<button type="button" class="ask-pick" data-hunt-card="' + esc(c.id) + '" aria-pressed="' + on.has(c.id) + '">' + face(c) + '<span class="hunt-n">' + esc(U().cardName(c.id)) + '</span></button>').join('')
          : '<p class="ask-none">No cards found.</p>';
      }
      const redraw = () => { tools.querySelector('.hunt-chips').innerHTML = chips(); cards(); grid.scrollTop = 0; };
      tools.innerHTML = Q().bar() + '<div class="hunt-chips">' + chips() + '</div>';
      cards(); total();
      Q().listen(tools, () => { cards(); grid.scrollTop = 0; });
      el.querySelector('.ask-body').addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        const x = b.dataset;
        if (x.huntCard) {
          if (on.has(x.huntCard)) on.delete(x.huntCard);
          else if (on.size >= Track.MAX) { global.UI.toast('Your list is full: ' + Track.MAX + ' cards', 3000); return; }
          else on.add(x.huntCard);
          b.setAttribute('aria-pressed', String(on.has(x.huntCard)));
          total();
          return;
        }
        let again = '';
        if (x.filter) { kinds = x.filter === 'all' ? [] : CF().toggle(kinds, x.filter); types = types.filter((t) => CF().types(CARDS, only()).includes(t)); again = '[data-filter="' + x.filter + '"]'; }
        else if (x.cardtype != null) { types = x.cardtype ? CF().toggle(types, x.cardtype) : []; again = '[data-cardtype="' + x.cardtype + '"]'; }
        else if (x.sort) { turned = CS().next(x.sort, sort, turned); sort = x.sort; again = '[data-sort="' + x.sort + '"]'; }
        else return;
        redraw();
        const f = tools.querySelector(again);
        if (f) f.focus({ preventScroll: true });
      });
    } });
    if (!yes) return;
    const change = {};
    before.forEach((id) => { if (!on.has(id)) change[id] = null; });
    on.forEach((id) => { if (before.indexOf(id) < 0) change[id] = {}; });
    await Track.setMany(change);
  }

  /* One pop-up at a time: from the list to a card or the picker, and back to the list. Another page ends it. */
  async function open() {
    const here = Shell.current();
    await Track.load();
    for (let to = await list(); to && Shell.current() === here; to = await list()) {
      if (to.edit) await global.MosjesTrackUI.open(to.edit); else await pick();
      if (Shell.current() !== here) return;
    }
  }

  global.document.addEventListener('click', (ev) => {
    if (ev.target.closest && ev.target.closest('[data-hunt-open]') && Save.current()) open();
  });
  Track.onChange(() => global.document.querySelectorAll('[data-hunt-n]').forEach((el) => { el.textContent = small(); }));

  global.MosjesHuntUI = { door, edit, open };
})(window, window.Shell, window.MosjesSave, window.MosjesTrack);
