/* Bench v2 app shell: #collection, screen 3 (Collection + the Slab Vault row, read-only).
   Design: canvas board "Collection" (phone 390); desktop made from it. Cards: only data/deck.json.
   Gandalf, 29 Nov: a new player is GIVEN one starter deck (for now the 30-card deck) and that is their
   collection; no deck builder yet; an extra Energy filter. Rarity is not shown until the Store chat lands it. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const DECK = global.MOSJES_DECK;
  const CARDS = DECK.cards.slice().sort((a, b) => (a.number || 0) - (b.number || 0));   // by card number (#001 first)
  const FILTERS = [
    ['all', 'All'], ['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy'],
    ['substance', 'Substance'],   // every kind of card: the game's own tag (Gandalf, 15 Dec)
    ['missing', 'Missing']
  ];
  /* Several chips at once (Gandalf, 26 Dec: "multi-select filters (Substance + energy)"): a tap adds, a second tap takes it
     out, All clears. What a combination shows: js/app/coll-filter.js. */
  let picked = [];
  /* More ways to find a card (Gandalf, 15 Dec). cardTypes: the second row under Mosjes and Piecies (js/app/coll-filter.js).
     ownedOnly: in Edit deck, no question marks. Sell cards keeps its own simpler chips: there both wait. */
  let cardTypes = [], ownedOnly = false;
  const isOn = (k) => (k === 'all' ? !picked.length : picked.includes(k));
  const kindsNow = () => picked.filter((k) => k !== 'substance' && k !== 'missing');
  const typesNow = () => (selling() ? [] : cardTypes);
  const ownedNow = () => deckMode && ownedOnly;
  function pickFilter(k) {
    picked = k === 'all' ? [] : global.MosjesCollFilter.toggle(picked, k);
    const left = global.MosjesCollFilter.types(CARDS, kindsNow());
    cardTypes = cardTypes.filter((t) => left.includes(t));
    if (isOn('missing')) ownedOnly = false;   // the two are opposites
  }
  function flipOwned() {
    ownedOnly = !ownedOnly;
    if (ownedOnly) picked = picked.filter((k) => k !== 'missing');
  }
  /* Does the grid show this card? The big card's ‹ › goes by the same rule. */
  let fit = { key: null, ids: null };   // the chips' cards, worked out once per choice
  function fits(c) {
    const key = picked.join() + '|' + typesNow().join();
    if (fit.key !== key) fit = { key, ids: new Set(global.MosjesCollFilter.pick(CARDS, kindsNow(), typesNow(), isOn('substance')).map((x) => x.id)) };
    return fit.ids.has(c.id);
  }
  const matches = (p, c) => fits(c) && Search.hit(c) &&
    (!isOn('missing') || !global.MosjesOwned.has(p, c.id)) && (!ownedNow() || global.MosjesOwned.has(p, c.id));
  const Search = global.MosjesCollSearch;   // the search bar (Gandalf, 26 Dec)
  let sort = 'number';   // js/app/coll-sort.js (Gandalf, 6 Dec): # / Value / Rarity
  const selling = () => !!(sellUI() && sellUI().isOn() && global.MosjesSellPick);
  /* Sell cards has its own sort choice (Gandalf, 7 Dec: "you need to sort while selecting"): the same chips as the
     Collection. It starts on Value low first every time (6 Dec: the worst cards first), and there Value goes by the copy
     that is sold first (js/app/sell-pick.js). Picks are kept when the order changes. */
  let sellSort = 'value';
  const sortNow = () => (selling() ? sellSort : sort);
  /* Tap the chosen #, Value or Rarity again: the other way round, with an arrow that says which (Gandalf, 7 Dec). */
  let turned = false, sellTurned = true;
  const turnedNow = () => (selling() ? sellTurned : turned);
  function pickSort(k) {
    const to = !!global.MosjesCollSort && global.MosjesCollSort.next(k, sortNow(), turnedNow());
    if (selling()) { sellSort = k; sellTurned = to; } else { sort = k; turned = to; }
  }
  const sorted = (list, p) => Search.nameFirst(inOrder(list, p));
  const inOrder = (list, p) => (selling() && sellSort === 'value' ? global.MosjesSellPick.cheapestFirst(list, p, !turnedNow()) : global.MosjesCollSort ? global.MosjesCollSort.order(list, p, sortNow(), turnedNow()) : list);
  let deckMode = false;   // Edit deck (deck-builder, 2 Dec): +/− under the cards, the deck panel instead of the vault
  let drawerOpen = false; // phone: the deck drawer pulled up (it starts folded: Gandalf, 4 Dec)
  const wide = () => !!(global.matchMedia && global.matchMedia('(min-width: 1100px)').matches);   // desktop: the deck is a column, always open
  let openDeckNext = false;
  let deckDirty = false;
  const sellUI = () => (!deckMode && global.MosjesSellPickUI) || null;   // "Sell cards" pick mode (js/app/sell-pick-ui.js, 6 Dec)
  let newIds = {};   // the cards that were new when this visit started (they keep their outline until you leave)

  const art = (c) => (global.UI && UI.art ? UI.art(c) : (c.art ? '../../' + c.art : null));
  const card = (id) => CARDS.find((c) => c.id === id);
  const no = (c) => c.no || String(c.number || CARDS.indexOf(c) + 1).padStart(3, '0');   // the card's permanent number (#004), as on its edge
  const cardLabel = (c) => (c.epithet ? c.name + ' · ' + c.epithet : c.name);
  /* The version of a copy or slab, as a player reads it: Common, Holo, Confetti, Wavey (cards have no rarity of their own, 7 Dec). */
  const version = (finish) => global.MosjesCopies.NAMES[finish] || global.MosjesCopies.NAMES.normal;
  /* Under the big card. Fuzzy is never printed (Gandalf, 7 Dec): in a print run these cards are Common. */
  const viewerVersion = (finish) => version(finish) + (finish === 'dubbel' ? ' · Digital only' : '');

  /* The starter deck the player picked on #starter (Gandalf, 2 Dec: one pick, for good): its 30 cards go into the collection.
     Once per player (flag: starterDeck = { id, name, at }). Without a deck id nothing happens.
     A player from before 2 Dec has starterDeck without an id (the old Obby Crew deck): they pick too, and keep their old cards. */
  function giveStarter(deckId) {
    const p = Save.me(), d = (DECK.decks || []).find((x) => x.id === deckId && x.starter);
    if (!p || (p.starterDeck && p.starterDeck.id) || !d) return p;
    return Save.changeMe((me) => {
      Object.keys(d.cards).forEach((id) => {
        for (let i = 0; i < d.cards[id]; i++) global.MosjesCopies.add(me, id, 'normal');
        me.seen[id] = true;   // your own starter cards aren't "new"
      });
      me.starterDeck = { id: d.id, name: d.name, at: Date.now() };
      if (global.MosjesDeck) global.MosjesDeck.fromStarter(me);   // your starter deck is your first deck (deck-builder, 2 Dec)
      global.MosjesLedger.event(me, 'starter');
    });
  }
  const needsStarter = () => { const p = Save.me(); return !!p && !(p.starterDeck && p.starterDeck.id); };

  /* Slabs: the showcase first (the one the player picked on the Slabs screen; MosjesSlabs.featured(),
     else slabVault.featured, else the first slab made), then the rest best first (grade, then newest).
     Unknown cards (not in deck.json) are skipped. */
  function showcaseId(p, list) {
    const api = global.MosjesSlabs && global.MosjesSlabs.featured && global.MosjesSlabs.featured();
    const id = (api && api.id) || (p.slabVault && p.slabVault.featured);
    if (id && list.some((s) => s.id === id)) return id;
    return list.length ? list.slice().sort((a, b) => (a.at || 0) - (b.at || 0))[0].id : null;
  }
  function slabList(p) {
    const list = (p.slabs || []).filter((s) => card(s.cardId));
    const show = showcaseId(p, list);
    return list.slice().sort((a, b) => ((b.id === show) - (a.id === show)) || (b.grade - a.grade) || ((b.at || 0) - (a.at || 0)));
  }

  /* Under a slab's name: its number, if it is a numbered topper (the version is part of the name line). */
  function numberLine(s) {
    const no = global.MosjesToppers && global.MosjesToppers.text(s) ? 'No. ' + global.MosjesToppers.text(s) : '';
    return no ? '<small>' + esc(no) + '</small>' : '';
  }
  /* The showcase slab ('big') tilts as one object and its light follows the mouse (js/holo.js). Foil only on Holo Rares. */
  function slabHtml(s, cls) {
    const c = card(s.cardId), ten = +s.grade === 10, H = cls === 'big' && global.MosjesHolo;
    const L = global.MosjesSlabLook, fin = s.finish || (s.holo ? 'holo' : 'normal');
    const html = '<button class="slab ' + cls + (ten ? ' ten' : '') + ' ' + L.cls(fin, +s.grade) + L.caseCls(s) + '" style="--g:' + Math.max(0, Math.min(10, +s.grade || 0)) / 10 + '" data-slab="' + esc(s.id) + '" aria-label="Slab: ' + esc(cardLabel(c)) + ', grade ' + esc(s.grade) + '">' +
      '<span class="slab-label">' + L.mark(fin, +s.grade) + '<span class="slab-txt"><i>' + L.kicker(fin) + '</i><b>' + L.name(c.name) + '</b>' + numberLine(s) + '</span>' +
      '<span class="slab-grade"><b>' + esc(s.grade) + '</b><i>' + (ten ? 'GEM MINT' : 'GRADE') + '</i></span></span>' +
      '<span class="slab-card">' + (H ? H.layers(slabCard(s, c, true), c.id, { glare: false }) : slabCard(s, c)) +
      (global.MosjesAutograph ? global.MosjesAutograph.html(s) : '') + '</span>' +
      (H ? H.caseGlare() : '') + (global.MosjesBuyUI ? global.MosjesBuyUI.wait(s, 'bh-wait') : '') + '</button>';
    return H ? H.wrap(html) : html;
  }

  function vault(slabs) {
    const head = '<div class="sec-head"><h3>Slab Vault</h3>' + (slabs.length ? '<span>Showcase</span>' : '') + '</div>';
    const add = '<button class="slab-add" data-do="slabs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Slab a raw card</button>';
    if (!slabs.length) {
      return '<section class="vault empty">' + head + '<p class="hint">No slabs yet. A slab is one of your cards sealed in a case with a grade.</p>' +
        '<div class="slab-row">' + add + '</div></section>';
    }
    return '<section class="vault">' + head + '<div class="featured">' + slabHtml(slabs[0], 'big') + '</div>' +
      '<div class="slab-row">' + slabs.slice(1).map((s) => slabHtml(s, 'small')).join('') + add + '</div></section>';
  }

  function counts(p, slabs) {
    const owned = global.MosjesOwned.count(p, CARDS);
    const pct = Math.round(owned / CARDS.length * 100);
    const tens = slabs.filter((s) => +s.grade === 10).length;
    return '<div class="coll-counts">' +
      '<div class="glass count"><small>Cards collected</small><b data-n="owned">' + owned + ' <i>/ ' + CARDS.length + '</i></b>' +
      '<span class="meter" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' + global.MosjesCardRoom.line() + '</div>' +
      '<div class="glass count"><small>Gem Mint 10s</small><b class="' + (tens ? 'rainbow' : '') + '" data-n="tens">' + tens + '</b>' +
      '<small>' + slabs.length + ' slab' + (slabs.length === 1 ? '' : 's') + ' in your vault</small></div>' + global.MosjesCardRoom.warn(selling() ? 'selling' : 'collection') + '</div>';
  }

  function chips() {
    const S = sellUI();
    return '<div class="coll-tools"><div class="coll-chips" role="group" aria-label="Show">' + FILTERS.map(([k, label]) =>
      '<button class="chip' + (isOn(k) ? ' on' : '') + '" data-filter="' + k + '" aria-pressed="' + isOn(k) + '">' + label + '</button>').join('') +
      (deckMode ? '<button class="chip' + (ownedOnly ? ' on' : '') + '" data-owned-only aria-pressed="' + ownedOnly + '" aria-label="Owned only">Owned</button>' : '') + '</div>' +
      (selling() ? '' : global.MosjesCollFilter.bar(global.MosjesCollFilter.types(CARDS, kindsNow()), cardTypes)) +
      (global.MosjesCollSort ? global.MosjesCollSort.bar(selling() ? global.MosjesCollSort.SORTS : global.MosjesCollSort.CARD_SORTS, sortNow(), turnedNow()) : '') +
      Search.bar() + (S && !S.isOn() ? S.buttons() : '') + '</div>' + (S ? S.doneLine() : '');
  }

  function grid(p) {
    const list = sorted(CARDS.filter((c) => matches(p, c)), p);
    if (!list.length) {
      return '<p class="coll-empty">' + (Search.now() ? 'No cards found for “' + esc(Search.now()) + '”.' : isOn('missing') ? (picked.length > 1 ? 'Nothing missing here.' : 'Nothing missing: you have every card.') : ownedNow() ? 'You own none of these yet.' : 'No cards here yet.') + '</p>';
    }
    /* How many cards the filters and the search give (Gandalf, 26 Dec: "X amount of results, small label at the top"). */
    return '<p class="coll-n" role="status">' + list.length + (list.length === 1 ? ' result' : ' results') + '</p><div class="coll-grid">' + list.map((c) => {
      const n = p.collection[c.id] || 0;
      if (!n) {
        const x = global.MosjesOwned.cased(p, c.id);
        if (x) return casedCell(c, x);
        return '<div class="cell missing" aria-label="Missing card #' + no(c) + '"><span class="miss"><b>?</b><small>#' + no(c) + '</small></span></div>';
      }
      const S = sellUI() && sellUI().isOn() ? sellUI() : null;
      return '<div class="cell' + (newIds[c.id] ? ' new' : '') + (S ? S.cellCls(p, c.id) : '') + '"><button class="cell-btn" data-card="' + esc(c.id) + '"' + (Holo ? ' data-holo="1"' : '') + ' aria-label="' +
        esc(cardLabel(c)) + ', ' + n + ' cop' + (n === 1 ? 'y' : 'ies') + (newIds[c.id] ? ', new' : '') + '">' +
        gridCard(c, Copies.bestCopy(p, c.id)) + '</button>' + finTag(Copies.bestCopy(p, c.id)) + global.MosjesTopTier.tag(c.id) + (deckMode ? global.MosjesDeckUI.cellCtl(p, c) : S ? S.slot(p, c.id) : '<span class="count-badge">×' + n + (Copies.foil(p, c.id) ? ' · ✦' + Copies.foil(p, c.id) : '') + '</span>') + '</div>';
    }).join('') + '</div>';
  }

  /* A card you only have in a case (Gandalf, 7 Dec: a slab counts): the badge says so, a tap opens the slab (or the
     grader's list). No deck or sell buttons: those are for loose copies. */
  function casedCell(c, x) {
    const copy = { finish: x.finish, scores: x.slab ? x.slab.scores : x.scores || null };
    const label = x.held ? (x.held === 'sale' ? 'For sale' : 'For trade') : !x.slab ? 'At grader' : x.n > 1 ? x.n + ' slabs' : 'Slab';
    return '<div class="cell cased"><button class="cell-btn" ' + (x.slab ? 'data-cell-slab="' + esc(x.slab.id) + '"' : x.held ? 'data-cell-held="' + x.held + '"' : 'data-cell-grader') + (Holo ? ' data-holo="1"' : '') +
      ' aria-label="' + esc(cardLabel(c)) + ', ' + label + '">' + gridCard(c, copy) + '</button>' + finTag(copy) + global.MosjesTopTier.tag(c.id) + '<span class="count-badge">' + label + '</span></div>';
  }

  /* Holo inspect (js/holo.js, handoff 29 Nov): grid cards tilt and catch the light; tapping one makes it grow into the viewer (js/inspect-zoom.js). */
  const Holo = global.MosjesHolo;
  /* Finishes are per copy (design package 30 Nov): the grid shows the shiniest copy you own, still (it moves on hover);
     the viewer card is zoomed, so its finish moves on its own. */
  const Copies = global.MosjesCopies;
  /* The tile shows your BEST copy (Gandalf, 6 Dec: "if you have a holo it is shown"): its finish and its condition.
     A foil tile shimmers slowly on its own (js/app/foil-shimmer.js) and gets a small tag, so you spot your foils at a glance. */
  const gridCard = (c, copy) => {
    const finish = (copy && copy.finish) || 'normal';
    const h = MosjesCards.renderCard(c, { art: art(c), finish, condition: (copy && copy.scores) || null });
    return Holo ? '<span class="holo-3d">' + Holo.layers(h, c.id) + '</span>' : h;
  };
  const viewCard = (c, finish, condition) => {
    const h = MosjesCards.renderCard(c, { art: art(c), finish, anim: finish !== 'normal', condition: condition || null, ability: true });
    return Holo ? Holo.card(h, c.id) : h;
  };
  const slabFace = (s, c) => MosjesCards.renderCard(c, { art: art(c), finish: s.finish || (s.holo ? 'holo' : 'normal'), condition: s.scores || null });
  /* big: the showcase slab, the only one that tilts here. The Comets boost moves there and stands still in the rows (js/app/comet-look.js). */
  const slabCard = (s, c, big) => (global.MosjesCometLook ? global.MosjesCometLook.on(slabFace(s, c), s, !!big) : slabFace(s, c));
  const FIN_NAME = { holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const finTag = (copy) => (copy && FIN_NAME[copy.finish] ? '<span class="fin-tag fin-tag-' + copy.finish + '">' +
    FIN_NAME[copy.finish] + '</span>' : '');

  /* The grade guess per copy is the Slabs screen's block (MosjesSlabs.mountCondition, Gandalf 29 Nov); shown when that code is there. */
  const hasCondition = () => !!(global.MosjesSlabs && global.MosjesSlabs.mountCondition);
  /* Previous / next card in the viewer (Gandalf, 6 Dec: "its annoying having to zoom out/in per card"): the cards you own,
     in the grid's order and filter (Missing shows none, so then all you own). Wraps around at the ends. */
  function navList() {
    const p = Save.me();
    const own = CARDS.filter((c) => p.collection[c.id] > 0);
    const shown = isOn('missing') ? own : own.filter((c) => matches(p, c));
    return sorted(shown, p).map((c) => c.id);
  }
  const stepBtn = (d, label, sign) => '<button class="btn nav-step" data-step="' + d + '" aria-label="' + label + '">' + sign + '</button>';
  /* Wide screens put ‹ › on the sides of the box and the X in its corner (Gandalf, 7 Dec); on a phone ‹ › stay under the card. */
  const navRow = () => (navList().length > 1
    ? '<div class="coll-nav">' + stepBtn(-1, 'Previous card', '‹') + zoomBtn() + stepBtn(1, 'Next card', '›') + '</div>'
    : '<div class="coll-nav">' + zoomBtn() + '</div>');
  /* Super zoom (Gandalf, 6 Dec): the card you're looking at, full screen (js/app/card-zoom.js). It follows the mouse like the viewer card. */
  const zoomBtn = () => (global.MosjesCardZoom ? '<button class="btn coll-zoom" data-zoom-card aria-label="Zoom in on this card">⤢ Zoom</button>' : '');
  let viewCopy = null;   // the copy the big card shows now (its finish and condition)
  function zoomCard() {
    const c = card(viewId), copy = viewCopy || {};
    const h = MosjesCards.renderCard(c, { art: art(c), width: 'min(94vw, calc(84vh * 5 / 7))', finish: copy.finish || 'normal',
      anim: !!copy.finish && copy.finish !== 'normal', condition: copy.scores || null, ability: true });
    global.MosjesCardZoom.open(Holo ? Holo.card(h, c.id) : h);
  }
  let viewId = null;
  /* Phone: swipe left = next card, right = previous (Gandalf, 6 Dec). On the big card a finger also tilts the holo,
     so there only a quick flick counts; a slow drag keeps tilting. Touch events: the browser never cancels those. */
  let swipedAt = 0;
  function swipeable(el, v) {
    let s = null;
    v.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      s = e.touches.length === 1 && !e.target.closest('.cond-copies') ? { x: t.clientX, y: t.clientY, at: Date.now(), card: !!e.target.closest('.holo-host') } : null;
    }, { passive: true });
    v.addEventListener('touchend', (e) => {
      if (!s) return;
      const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, ms = Date.now() - s.at, card = s.card;
      s = null;
      if (Math.abs(dx) < (card ? 90 : 60) || Math.abs(dy) > Math.abs(dx) * 0.6 || ms > (card ? 350 : 700)) return;
      if ((global.MosjesCondZoom && global.MosjesCondZoom.isOpen()) || !v.querySelector('[data-step]')) return;
      swipedAt = Date.now();
      stepViewer(el, dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  function stepViewer(el, d) {
    const list = navList(), i = list.indexOf(viewId);
    if (list.length < 2) return;
    openViewer(el, list[((i < 0 ? 0 : i + d) % list.length + list.length) % list.length], null, d);
  }
  function viewer(c, n) {
    const p = Save.me(), cond = hasCondition() && n > 0, list = Copies.list(p, c.id);
    const fins = ['dubbel', 'wavey', 'confetti', 'coderegen', 'grinna', 'woozy', 'holo'].map((f) => [f, list.filter((x) => x.finish === f).length]).filter((x) => x[1]);
    return '<div class="coll-view" role="dialog" aria-modal="true" aria-label="' + esc(cardLabel(c)) + '" data-do="close">' +
      '<div class="coll-view-in' + (cond ? ' has-cond' : '') + '">' + X_BTN + '<div class="coll-view-card">' + viewCard(c, Copies.best(p, c.id)) +
      '<p class="rarity">' + esc(viewerVersion(Copies.best(p, c.id))) + '</p>' + global.MosjesTopTier.tag(c.id) + '<p>You own <b>' + n + '</b> cop' + (n === 1 ? 'y' : 'ies') + (fins.length ? ' (' + fins.map((x) => x[1] + ' ✦ ' + FIN_NAME[x[0]]).join(', ') + ')' : '') + ' · #' + no(c) + '</p>' +
      (global.MosjesPopUI ? global.MosjesPopUI.line(c.id) : '') +   // slabbed by everyone (js/app/pop-ui.js)
      navRow() + '</div>' +
      (cond ? '<div class="coll-cond"></div>' : '') + '</div></div>';
  }

  function draw(el) {
    if (deckMode && global.MosjesDeck) global.MosjesDeck.sync();
    const p = Save.me(), slabs = slabList(p), dm = deckMode && global.MosjesDeckUI;
    const keep = el.querySelector('.deck-list'), top = keep ? keep.scrollTop : 0;
    const kp = el.querySelector('.deck-panel'), ptop = kp ? kp.scrollTop : 0;   // phone: the open drawer scrolls itself
    const types = el.querySelector('.coll-types'), tleft = types ? types.scrollLeft : 0;   // phone: the type row swipes
    const sell = sellUI() && sellUI().isOn(), typing = Search.hold(el);
    if (!sell) { sellSort = 'value'; sellTurned = true; }
    el.innerHTML = '<div class="shell-page coll' + (dm ? ' deck-mode' : '') + (sell ? ' sell-mode' : '') + '">' +
      global.MosjesHead.bar({ title: dm ? 'Edit deck' : 'Collection', cls: 'coll-top', coins: p.coins,
        wide: global.MosjesDeckUI && !dm ? '<button class="btn" data-do="deck" aria-pressed="false">Edit deck</button>' : '' }) +
      (dm ? '<div class="head-act"><button class="btn primary" data-do="done">Done</button></div>' : '') +
      '<div class="coll-side">' + (dm ? global.MosjesDeckUI.panel(p, drawerOpen || wide()) : counts(p, slabs) + vault(slabs)) + '</div>' +
      '<section class="coll-main">' + chips() + '<div class="coll-list">' + grid(p) + '</div>' +
      (sell ? sellUI().bar(p) : '') + '</section></div>';
    const row = el.querySelector('.coll-types');
    if (row && tleft) row.scrollLeft = tleft;
    const list = el.querySelector('.deck-list');
    if (list && top) list.scrollTop = top;
    const det = el.querySelector('.deck-panel');
    if (det && ptop) det.scrollTop = ptop;
    if (det) det.addEventListener('toggle', () => { drawerOpen = det.open; });
    typing();
  }

  function render(el) {
    const p = Save.me();
    newIds = {};
    if (!comeBack) Search.clear();   // every visit starts with all cards
    deckMode = openDeckNext; openDeckNext = false;   // the dashboard's deck tile opens straight in Edit deck
    drawerOpen = false;   // phone: the deck drawer starts folded on every visit
    if (global.MosjesSellPickUI) global.MosjesSellPickUI.off();   // every visit starts out of "Sell cards"
    if (global.MosjesDeck) global.MosjesDeck.sync();
    global.MosjesHeld.load();
    CARDS.forEach((c) => { if (p.collection[c.id] > 0 && !p.seen[c.id]) newIds[c.id] = true; });
    // Looking counts as seeing: next visit they're no longer new.
    if (Object.keys(newIds).length) Save.changeMe((me) => { Object.keys(newIds).forEach((id) => { me.seen[id] = true; }); });
    draw(el);
    if (comeBack) {   // back from "Sent to grading" (19 Dec): where you were, with that card open again (after the router's scroll to top)
      const b = comeBack; comeBack = null;
      setTimeout(() => {
        if (Shell.current() !== 'collection') return;
        global.scrollTo(0, b.y);
        if (Save.me().collection[b.id] > 0) openViewer(el, b.id, el.querySelector('[data-card="' + b.id + '"]'));
      }, 0);
    }
    if (sellNext) {   // after the router's own work on a new screen
      const what = sellNext; sellNext = '';
      setTimeout(() => { if (Shell.current() === 'collection' && sellUI()) sellUI().start(what, el, () => draw(el)); }, 0);
    }
    /* Only the cards change while you type: the box itself stays. */
    Search.listen(el, () => { el.querySelector('.coll-list').innerHTML = grid(Save.me()); });
    el.onclick = (ev) => {
      const t = ev.target;
      const close = t.closest('[data-do=close]');
      if (close && (close.tagName === 'BUTTON' || t === close)) { closeViewer(); return; }
      if (Date.now() - swipedAt < 450 && t.closest('.coll-view')) return;   // the tap that ends a swipe is not a tap
      if (t.closest('.coll-view [data-zoom-card]')) { zoomCard(); return; }
      const st = t.closest('.coll-view [data-step]');
      if (st) { stepViewer(el, +st.dataset.step); return; }
      if (t.closest('.coll-view .holo-host')) { if (!Holo.wasDrag()) closeViewer(); return; }   // tap the card again: back it goes
      if (t.closest('.coll-view')) return;
      if (deckMode && global.MosjesDeckUI && global.MosjesDeckUI.handle(t)) { draw(el); return; }
      const f = t.closest('[data-filter]');
      if (f) { pickFilter(f.dataset.filter); draw(el); return; }
      const ty = t.closest('[data-cardtype]');
      if (ty) { const t = ty.dataset.cardtype; cardTypes = t ? global.MosjesCollFilter.toggle(cardTypes, t) : []; draw(el); return; }
      if (t.closest('[data-owned-only]')) { flipOwned(); draw(el); return; }
      const so = t.closest('[data-sort]');
      if (so) { pickSort(so.dataset.sort); draw(el); return; }
      const S = sellUI();
      if (S && S.handle(el, t, () => draw(el))) return;
      const c = t.closest('[data-card]');
      if (c) { openViewer(el, c.dataset.card, c); return; }
      const sl = t.closest('[data-slab], [data-cell-slab]');
      if (sl) { if (global.MosjesSlabs && global.MosjesSlabs.peek) global.MosjesSlabs.peek(sl.dataset.slab || sl.dataset.cellSlab); else Shell.go('slabs'); return; }   // a pop-up: you stay in the Collection (6 Dec)
      if (t.closest('[data-cell-grader]')) { Shell.go('slabs'); return; }
      const hd = t.closest('[data-cell-held]');
      if (hd) { Shell.go(hd.dataset.cellHeld === 'sale' ? 'market' : 'market-swap'); return; }
      if (t.closest('[data-do=slabs]')) { Shell.go(global.MosjesSlabs ? 'slabs-grade' : 'slabs'); return; }
      const d = t.closest('[data-do]');
      if (d && d.dataset.do === 'deck') { if (global.MosjesSellPickUI) global.MosjesSellPickUI.off(); deckMode = !deckMode; if (global.MosjesDeckUI) global.MosjesDeckUI.clearMsg(); draw(el); return; }
      /* Done: back where you were. In the desktop Collection that is the Collection; #deck (Decks, the Lobby) goes to Play. */
      if (d && d.dataset.do === 'done') { if (global.MosjesDeckUI) global.MosjesDeckUI.clearMsg(); if (Shell.current() === 'deck') { Shell.go('dashboard'); return; } deckMode = false; draw(el); return; }
      if (d && d.dataset.do === 'home') Shell.go('dashboard');
    };
  }

  function onKey(ev) {
    if (ev.key === 'Escape') { closeViewer(); return; }
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    if ((global.MosjesCardZoom && global.MosjesCardZoom.isOpen()) || (global.MosjesCondZoom && global.MosjesCondZoom.isOpen()) || (global.MosjesConfirm && global.MosjesConfirm.isOpen())) return;   // those use the arrows themselves
    const el = document.getElementById('screen');
    if (el && el.querySelector('.coll-view [data-step]')) { ev.preventDefault(); stepViewer(el, ev.key === 'ArrowRight' ? 1 : -1); }
  }
  let fromBtn = null;   // the grid card the open viewer's card flew out of
  function openViewer(el, id, btn, dir) {
    closeViewer(true);
    viewId = id;
    viewCopy = Copies.list(Save.me(), id)[Math.max(0, Copies.bestIndex(Save.me(), id))] || null;
    el.insertAdjacentHTML('beforeend', viewer(card(id), Save.me().collection[id] || 0));
    const v = el.querySelector('.coll-view'), host = v.querySelector('.holo-host');
    const box = v.querySelector('.coll-cond');
    if (global.MosjesPopUI) global.MosjesPopUI.fill(v);
    // The big card shows the copy picked in the Condition block: its finish and its condition (Gandalf, 2 Dec).
    if (box) global.MosjesSlabs.mountCondition(box, id, deckMode ? 0 : Math.max(0, Copies.bestIndex(Save.me(), id)), (n, copy) => showCopy(v, id, copy));
    if (box) box._onDeck = () => { deckDirty = true; };   // a copy swapped in: redraw the deck panel when the viewer closes
    if (box) box._onSent = () => { closeViewer(true); deckDirty = false; draw(el); };   // sent to grading (22 Dec): close, stay here, fresh counts
    if (box) box._onSold = () => { closeViewer(true); deckDirty = false; draw(el); if (Save.me().collection[id] > 0) openViewer(el, id); };   // sold a copy (sell-raw.js): fresh counts and coins
    swipeable(el, v);
    if (dir) v.classList.add(dir > 0 ? 'nav-in-next' : 'nav-in-prev');   // previous / next: a short slide, no spin
    else if (host) {
      fromBtn = btn || null;
      v.classList.add('hl-pop');
      global.MosjesInspect.open({ card: host, from: fromBtn, backdrop: v });
      if (fromBtn) fromBtn.classList.add('hl-away');
    }
    v.querySelector(dir ? '[data-step="' + (dir > 0 ? 1 : -1) + '"]' : '.coll-x').focus({ preventScroll: true });
    global.addEventListener('keydown', onKey);
  }
  function showCopy(v, id, copy) {
    viewCopy = copy || null;
    const tag = v.querySelector('.coll-view-card p.rarity');
    if (tag) tag.textContent = viewerVersion((copy && copy.finish) || 'normal');
    const host = v.querySelector('.coll-view-card > .holo-host') || v.querySelector('.coll-view-card > .mc');
    if (!host) return;
    const t = document.createElement('div');
    t.innerHTML = viewCard(card(id), copy.finish || 'normal', copy.scores || null);
    const fresh = t.firstElementChild;
    const was = host.querySelector('.holo-3d'), now = fresh.querySelector('.holo-3d');
    if (was && now) { if (was.innerHTML !== now.innerHTML) was.innerHTML = now.innerHTML; }   // keep the tilt/pop-out state (it lives on .holo-3d)
    else host.replaceWith(fresh);
  }
  /* The round X (Gandalf, 6 Dec: "a nice X"): in the box's top right corner; on a phone pinned to the screen's (css/screens/collection.css). */
  const X_BTN = '<button class="x-close x-pin coll-x" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

  /* Close: the card shrinks back into its place in the grid (instant = just remove, e.g. leaving the screen). */
  function closeViewer(instant) {
    global.removeEventListener('keydown', onKey);
    document.querySelectorAll('#screen .coll-view').forEach((v) => {
      const host = v.querySelector('.holo-host'), btn = fromBtn;
      const done = () => { v.remove(); if (btn) btn.classList.remove('hl-away'); if (deckDirty && instant !== true) { deckDirty = false; const el = document.getElementById('screen'); if (el && (Shell.current() === 'collection' || Shell.current() === 'deck')) draw(el); } };
      if (instant === true || !host) { done(); return; }
      const id = viewId;   // after ‹ › the card on show is another one: it goes back to its own place
      global.MosjesInspect.close({ card: host, remove: done, shade: true, from: () => document.querySelector('#screen .coll-grid [data-card="' + id + '"]') });
    });
    if (instant === true) fromBtn = null;
  }

  const editDeck = () => Shell.go('deck');
  /* "Back to Collection" on "Sent to grading" (js/app/slabs.js, 19 Dec): open the Collection at scroll y with card id's pop-up. */
  let comeBack = null;
  function backTo(id, y) { comeBack = { id, y: y || 0 }; Shell.go('collection'); }
  /* Sell cards ('sellmode') or Sell bulk ('sellbulk') from your menu, on any screen. */
  let sellNext = '';
  function sell(what) { sellNext = what; global.MosjesMeMenu.visit('collection'); }
  global.MosjesCollection = { sell, backTo, giveStarter, needsStarter, editDeck, finTag, FILTERS: FILTERS.map((f) => f[0]) };   // finTag: also on "Slab a card"
  /* What is up for trade came in after the page was drawn. Not while a card is open or you are picking cards. */
  global.MosjesHeld.follow(() => {
    const el = document.getElementById('screen');
    if (Shell.current() === 'collection' && !deckMode && !selling() && !document.querySelector('.coll-view')) draw(el);
  });
  Shell.route('collection', { render, needsPlayer: true, leave: () => closeViewer(true) });
  /* #deck: the Collection, straight in Edit deck (the menu's Decks, the dashboard tile, "Fix my deck"). */
  Shell.route('deck', { render: (el) => { openDeckNext = true; render(el); }, needsPlayer: true, leave: () => closeViewer(true) });
})(window, window.Shell, window.MosjesSave);
