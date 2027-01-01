/* Bench v2 Market board, All cards: the markup (Gandalf, 20 Dec 2026, direction B). Data in, HTML out.
   top(all): kind tabs (.seg, with counts), subtype chips, the tool row, friend faces.
   tools(): search, sort and the Filters button. bottom(all): active filters as chips, the grid, "Show more".
   all = MosjesMarketFilters.rows(...). State: MosjesMarketFilters.st. Styles: css/market-board.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const F = () => global.MosjesMarketFilters;
  const K = () => global.MosjesMarketKinds;
  const U = () => global.MosjesMarketUI;
  const press = (on) => ' aria-pressed="' + (on ? 'true' : 'false') + '"';
  const n = (x) => ' <em>' + x + '</em>';
  /* 12 on a phone, 24 on a desktop, then "Show more". */
  const PAGE = () => (global.matchMedia && global.matchMedia('(min-width: 900px)').matches ? 24 : 12);

  function chips(all) {
    const st = F().st, subs = K().SUBS[st.kind] || [];
    if (!subs.length) return '';
    const pool = all.filter((r) => F().passes(r, 'sub'));
    const list = subs.map(([id, l, t]) => [id, l, pool.filter((r) => t(r.d)).length]).filter((x) => x[0] !== 'other' || x[2] || st.sub === 'other');
    let html = '<div class="mk-chips" role="group" aria-label="Subtype"><button class="chip" data-sub=""' + press(!st.sub) + '>All</button>' +
      list.map(([id, l, c]) => '<button class="chip" data-sub="' + id + '"' + press(st.sub === id) + '>' + esc(l) + n(c) + '</button>').join('') + '</div>';
    if (st.kind === 'piecie' && st.sub === 'tool') {
      const tools = pool.filter((r) => K().isTool(r.d));
      html += '<div class="mk-chips mk-chips-2" role="group" aria-label="Tool kind"><span>Tool:</span><button class="chip" data-tool=""' + press(!st.tool) + '>All tools</button>' +
        K().TOOLS.map(([id, l, t]) => '<button class="chip" data-tool="' + id + '"' + press(st.tool === id) + '>' + l + n(tools.filter((r) => t(r.d)).length) + '</button>').join('') + '</div>';
    }
    return html;
  }
  /* Round faces: only friends with cards in what is shown now; tap again to clear. */
  function faces(all) {
    const st = F().st, pool = all.filter((r) => F().passes(r, 'friend'));
    const list = K().allFriends().map((f) => [f, pool.filter((r) => K().friends(r.d).indexOf(f) >= 0).length]).filter((x) => x[1] || x[0] === st.friend);
    if (!list.length) return '';
    return '<div class="mk-faces" role="group" aria-label="Friend">' + list.map(([f, c]) => {
      const m = all.find((r) => r.d.kind === 'mosje' && K().friends(r.d)[0] === f && global.UI.art(r.d)), src = m && global.UI.art(m.d);
      return '<button class="mk-face" data-friend="' + esc(f) + '"' + press(st.friend === f) + ' aria-label="' + esc(f + ', ' + c + ' cards') + '">' +
        (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" style="object-position:' + esc(m.d.artPos || '50% 20%') + '">' : '<i></i>') + '<span>' + esc(f) + ' <em>' + c + '</em></span></button>';
    }).join('') + '</div>';
  }
  function top(all) {
    const st = F().st;
    return '<div class="seg mk-kinds" role="group" aria-label="Card kind">' + K().KINDS.map(([k, l]) =>
      '<button data-kind="' + k + '"' + press(st.kind === k) + '>' + l + n(all.filter((r) => F().passes(r, 'kind') && F().inKind(r.d, k)).length) + '</button>').join('') + '</div>' +
      chips(all) + faces(all);
  }
  function tools() {
    const st = F().st, on = F().sheetOn();
    return '<div class="mk-tools"><label class="mk-search"><span aria-hidden="true">⌕</span><input type="search" data-q value="' + esc(st.q) + '" placeholder="Search a card, e.g. Jonko" aria-label="Search cards" autocomplete="off"></label>' +
      '<select class="mk-sort" data-sort aria-label="Sort">' + F().SORTS.map(([v, l]) => '<option value="' + v + '"' + (st.sort === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      '<button class="btn" data-filters aria-haspopup="dialog">Filters' + (on ? ' <i class="mk-dot" data-fcount>' + on + '</i>' : '') + '</button></div>';
  }
  function active() {
    const st = F().st, a = [];
    if (st.friend) a.push(['friend', st.friend]);
    ['sale', 'works', 'finish', 'grade'].forEach((k) => { if (String(st[k]) !== String(F().SHEET[k])) a.push([k, F().label(k, st[k])]); });
    if (+st.show !== 10) a.push(['show', 'Prices: ' + F().label('show', st.show)]);
    if (st.q) a.push(['q', '“' + st.q + '”']);
    if (!a.length) return '';
    return '<div class="mk-active">' + a.map(([k, l]) => '<button class="chip" data-clear="' + k + '" aria-label="' + esc('Remove filter ' + l) + '">' + esc(l) + ' ✕</button>').join('') +
      '<button class="btn small" data-clear="all">Clear all</button></div>';
  }
  function tile(r) {
    const d = r.d, c = r.c, s = r.s || { slabs: [], loose: 0 }, show = F().st.show, set = K().isSet(d) ? K().friends(d) : [];
    const meta = [K().kindLine(d), K().no(d)].concat(set.length ? [set.join(' / ') + ' only'] : []).join(' · ');
    const tags = (c.trending ? '<i class="hot">×1.5</i>' : '') + (s.slabs.length ? '<i class="slab">' + s.slabs.length + (s.slabs.length === 1 ? ' slab' : ' slabs') + '</i>' : '') +
      (s.loose ? '<i class="loose">' + s.loose + ' loose · ' + U().coinIcon + U().num(s.looseAt) + '</i>' : '') + (!s.slabs.length && !s.loose ? '<i class="none">none for sale</i>' : '') + global.MosjesTrackUI.tags(c.cardId);
    return '<div class="mk-cell"><button class="mk-tile" data-card="' + esc(c.cardId) + '" aria-label="' + esc(U().cardName(c.cardId) + ', grade ' + show + ' slab sells for ' + c.sell + ' coins') + '">' +
      '<span class="mk-tile-card">' + global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: '100cqw' }) + '</span></button>' +
      '<div class="mk-tile-t"><b>' + esc(d.name) + (d.epithet ? ' <span>· ' + esc(d.epithet) + '</span>' : '') + '</b><small>' + esc(meta) + '</small></div>' +
      '<div class="mk-tile-p"><span>Slab ' + esc(show) + '</span>' + U().coins(c.sell) + U().change(c.change) + '</div>' +
      '<div class="mk-tags">' + tags + '</div>' + global.MosjesTopTier.tag(c.cardId) + global.MosjesTrackUI.button(c.cardId) + '</div>';
  }
  function bottom(all) {
    const st = F().st, list = F().shown(all);
    if (!st.shown) st.shown = PAGE();
    const rest = list.length - st.shown;
    return active() + '<p class="mk-count" role="status">' + list.length + (list.length === 1 ? ' card' : ' cards') + '</p>' +
      (list.length ? '<div class="mk-grid">' + list.slice(0, st.shown).map(tile).join('') + '</div>' +
        (rest > 0 ? '<button class="btn mk-more" data-more>Show ' + Math.min(rest, PAGE()) + ' more · ' + list.length + ' cards</button>' : '')
        : st.kind === 'tracked' && !all.some((r) => F().inKind(r.d, 'tracked')) ? '<p class="mk-empty">You track no cards yet. Press Track under a card.</p>'
        : '<p class="mk-empty">No cards match these filters. <button class="btn small" data-clear="all">Clear all</button></p>');
  }

  /* Does this friend still have cards after a new kind tab? (else the face filter is dropped) */
  const friendIn = (all, f) => !f || all.some((r) => F().passes(r, 'friend') && K().friends(r.d).indexOf(f) >= 0);
  global.MosjesMarketAll = { top, tools, bottom, PAGE, friendIn };
})(window, window.Shell);
