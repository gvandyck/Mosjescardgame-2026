/* Bench v2 app shell: #packs, screen 6 (Pack opening).
   Sealed pack → tap to rip (the pack is opened and saved right then) → flip the cards lowest rarity first,
   glow by rarity → Pack haul. Pack logic and numbers: window.MosjesStore (store.js). */
(function (global, Shell, Save, Store, Cards) {
  'use strict';
  const esc = Shell.esc;
  // st.step: 'sealed' | 'reveal' | 'summary'. st.res = { packId, cards: [{ id, rarity, isNew, count }] }
  let st = { step: 'sealed', packId: null, res: null, idx: 0, flipped: false };
  let wanted = null;

  /* The pack to show first next time #packs opens (Store calls this before going there). */
  global.MosjesPacks = { want: (id) => { wanted = id; }, state: () => st };

  function owned(me) { return Store.data.packs.filter((p) => me.packs[p.id] > 0); }
  function pickPack(me) {
    const have = owned(me);
    if (!have.length) return null;
    if (wanted && me.packs[wanted] > 0) return wanted;
    if (st.packId && me.packs[st.packId] > 0) return st.packId;
    return have[0].id;
  }

  function cardHtml(id, cls) {
    const c = Store.card(id);
    return Cards.renderCard(c, { art: Store.art(c.art) }).replace('class="mc', 'class="mc ' + (cls || ''));
  }

  function header(title, right, back) {
    return '<header class="open-hd"><button class="btn ghost back" data-do="' + (back || 'shop') + '" aria-label="Back to the shop">‹</button>' +
      '<h2>' + esc(title) + '</h2><span class="count">' + (right || '') + '</span></header>';
  }

  function sealed(me) {
    const id = st.packId = pickPack(me);
    if (!id) {
      return header('Packs', Store.coins(me.coins)) + '<section class="glass empty-packs"><h3>No packs to open</h3>' +
        '<p>Buy a pack in the shop, or claim the free weekly pack.</p><button class="btn primary big" data-do="shop">To the shop</button>' +
        '<button class="btn ghost" data-do="home">Back to the dashboard</button></section>';
    }
    const pk = Store.pack(id), have = owned(me);
    const picker = have.length > 1 ? '<div class="pick" role="group" aria-label="Which pack">' + have.map((p) =>
      '<button class="chip' + (p.id === id ? ' on' : '') + '" data-pick="' + p.id + '" aria-pressed="' + (p.id === id) + '">' + esc(p.name) + ' ×' + me.packs[p.id] + '</button>').join('') + '</div>' : '';
    const left = me.packs[id];
    return header(pk.name, left + ' left') + '<div class="stage sealed">' + picker +
      '<button class="ripbtn" data-do="rip" aria-label="Rip the pack open">' + Store.packFace(pk, 'big') + '</button>' +
      '<div class="hint"><b>Tap the pack to rip it open</b><small>Cards come out lowest first. The best card is always last.</small></div></div>';
  }

  function reveal() {
    const cards = st.res.cards, c = cards[st.idx], pk = Store.pack(st.res.packId), r = Store.rarity(c.rarity);
    let body;
    if (!st.flipped) {
      body = '<button class="cardslot back-side g-' + r.id + '" data-do="tap" aria-label="Flip card ' + (st.idx + 1) + '">' +
        '<span class="cardback"><b>MOSJES</b></span></button>' +
        '<p class="hint small">' + (c.rarity === 'holo' ? 'It’s shimmering… tap to flip' : c.rarity === 'rare' ? 'A golden glow… tap to flip' : 'Tap to flip') + '</p>';
    } else {
      const name = Store.card(c.id).name;
      body = (c.rarity === 'holo' ? '<span class="burst" aria-hidden="true"></span>' : '') +
        '<button class="cardslot front g-' + r.id + '" data-do="tap" aria-label="' + esc(name) + ', next card">' +
        cardHtml(c.id, c.rarity === 'holo' ? 'holo' : '') + '</button>' +
        '<p class="cardinfo">' + (c.isNew ? '<b class="newtag">NEW</b>' : '<b class="dupe">×' + c.count + '</b>') + Store.rarityTag(c.rarity) + '</p>';
    }
    return header(pk.name, (st.idx + 1) + ' / ' + cards.length) + '<div class="stage reveal">' + body +
      '<button class="linkbtn" data-do="all">Reveal all</button></div>';
  }

  function summary(me) {
    const cards = st.res.cards, pk = Store.pack(st.res.packId);
    const fresh = cards.filter((c) => c.isNew).length, holos = cards.filter((c) => c.rarity === 'holo');
    const left = me.packs[st.res.packId] || 0, more = Store.unopened(me);
    const grid = cards.map((c) => '<li class="' + (c.isNew ? 'isnew' : '') + '"><div class="cw">' + cardHtml(c.id, c.rarity === 'holo' ? 'holo' : '') + '</div>' +
      '<p>' + (c.isNew ? '<b class="newtag">NEW</b>' : '<b class="dupe">×' + c.count + '</b>') + Store.rarityTag(c.rarity) + '</p></li>').join('');
    const slab = holos.length ? '<section class="glass slabcta"><p><b>Holo ' + esc(Store.card(holos[0].id).name) + ' pulled!</b> Every copy has a hidden grade. Slab it to find out.</p>' +
      '<button class="btn slab" data-do="slabs">Slab it</button></section>' : '';
    const again = left ? '<button class="btn primary" data-do="again">Open another <small>' + left + ' left</small></button>'
      : more ? '<button class="btn primary" data-do="again">Open your next pack</button>'
      : '<button class="btn primary" data-do="shop">Back to the shop</button>';
    return header('Pack haul', Store.coins(me.coins)) + '<div class="haul-wrap"><p class="sub">' + cards.length + ' cards · ' + fresh + ' new' +
      (holos.length ? ' · ' + holos.length + ' Holo Rare' : '') + ' · from the ' + esc(pk.name) + '</p>' +
      '<ul class="haul">' + grid + '</ul>' + slab +
      '<div class="haul-act"><button class="btn" data-do="collection">To collection</button>' + again + '</div></div>';
  }

  function draw(el) {
    const me = Save.me();
    el.dataset.step = st.step;
    el.firstElementChild.innerHTML = st.step === 'sealed' ? sealed(me) : st.step === 'reveal' ? reveal() : summary(me);
  }

  function render(el) {
    st = { step: 'sealed', packId: null, res: null, idx: 0, flipped: false };
    el.innerHTML = '<div class="shell-page packs-page"></div>';
    draw(el);
    wanted = null;
    let busy = false;
    el.onclick = (ev) => {
      const pick = ev.target.closest('[data-pick]');
      if (pick) { wanted = pick.dataset.pick; draw(el); wanted = null; return; }
      const b = ev.target.closest('[data-do]');
      if (!b || busy) return;
      const act = b.dataset.do;
      if (act === 'shop') return Shell.go('store');
      if (act === 'home') return Shell.go('dashboard');
      if (act === 'collection') return Shell.go('collection');
      if (act === 'slabs') return Shell.go('slabs');
      if (act === 'rip') {
        const res = Store.open(st.packId);
        if (!res) return draw(el);
        busy = true;
        b.classList.add('ripping');
        global.setTimeout(() => { busy = false; st = Object.assign(st, { step: 'reveal', res, idx: 0, flipped: false }); draw(el); }, global.MosjesPacks.ripMs);
        return;
      }
      if (act === 'tap') {
        if (!st.flipped) st.flipped = true;
        else if (st.idx >= st.res.cards.length - 1) st.step = 'summary';
        else { st.idx += 1; st.flipped = false; }
        return draw(el);
      }
      if (act === 'all') { st.step = 'summary'; return draw(el); }
      if (act === 'again') { st = { step: 'sealed', packId: st.res.packId, res: null, idx: 0, flipped: false }; return draw(el); }
    };
  }

  global.MosjesPacks.ripMs = 550;
  Shell.route('packs', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave, window.MosjesStore, window.MosjesCards);
