/* Bench v2 app shell: #packs, screen 6 (Pack opening), the Eclipse booster (Gandalf's brief, 29 Nov 2026).
   Sealed pack → drag along the top to rip (js/app/rip.js; the pack is opened and saved when the rip finishes)
   → the cards slide up and deal into a row (js/app/reveal.js) → tap to flip, easiest to pull first → Pack haul.
   Pack logic and numbers: window.MosjesStore (store.js). */
(function (global, Shell, Save, Store, Cards, Rip, Reveal) {
  'use strict';
  const esc = Shell.esc;
  // st.step: 'sealed' | 'opening' (ripped, cards coming out) | 'reveal' (row, face down) | 'summary' (all face up).
  // st.res = { packId, cards: [{ id, kind, isNew, count }] } easiest to pull first; st.flipped = { index: true }
  let st = { step: 'sealed', packId: null, res: null, flipped: {} };
  let wanted = null, ctl = null;
  const Auto = () => global.MosjesPackAuto;   // the Auto button (pack-auto.js)

  /* The pack to show first next time #packs opens (Store calls this before going there). tearRng: tests may fix the tear. */
  // dropIn (Phase 76, D-12): set by js/app/fx-travel.js while the buy moment shows #packs; the pack drops in once.
  global.MosjesPacks = { want: (id) => { wanted = id; }, state: () => st, rip: () => ctl, tearRng: null, dropIn: false };

  function owned(me) { return Store.data.packs.filter((p) => me.packs[p.id] > 0); }
  function pickPack(me) {
    const have = owned(me);
    if (!have.length) return null;
    if (wanted && me.packs[wanted] > 0) return wanted;
    if (st.packId && me.packs[st.packId] > 0) return st.packId;
    return have[0].id;
  }
  const foil = (c) => !!FIN_TAG[c.finish];
  const FIN_TAG = { holo: '<span class="rtag r-holo">✦ Holo</span>', woozy: '<span class="rtag r-woozy">✦ Trippy</span>', grinna: '<span class="rtag r-grinna">✦ Grinna</span>', coderegen: '<span class="rtag r-coderegen">✦ Elite</span>', confetti: '<span class="rtag r-confetti">✦ Confetti</span>', wavey: '<span class="rtag r-wavey">✦ Wavey</span>', dubbel: '<span class="rtag r-dubbel">✦ Fuzzy</span>' };
  // The finish moves on its own once the card is face up (it's big on screen: PACKS-UPDATE "animate their finish after the flip").
  // condition: the pulled copy's own flaws (or none: pristine), like in the Collection (Gandalf, 6 Dec).
  function cardHtml(c) { const card = Store.card(c.id); return Cards.renderCard(card, { art: Store.art(card.art), finish: c.finish, anim: foil(c), condition: c.scores || null }); }
  // Only about the card you just pulled (Gandalf, 30 Nov): NEW if it's your first, and its version. No collection counts.
  function info(c) { return (c.isNew ? '<b class="newtag">NEW</b>' : '') + (FIN_TAG[c.finish] || '<span class="rtag r-common">● Common</span>') + global.MosjesTopTier.tag(c.id); }

  /* While the cards are face down, the glow hints at the best one (PACKS-UPDATE 30 Nov). */
  function hint(cards) {
    // no hint at all (Gandalf, 6 Dec 2026: "remove that glow, it ruins the surprise"); you find out when you flip
    return 'Ripped! Here come your cards.';
  }
  /* Under the face-down row: the glow hint when there is one, then how to flip. */
  const flipHint = (cards) => { const h = hint(cards); return (h.indexOf('Ripped') === 0 ? '' : h + ' ') + 'Tap a card to flip it.'; };

  /* The one header (js/app/app-head.js): ‹ the Shop · title · coins (or how many are left). */
  const header = (title, right) => global.MosjesHead.bar({ title, back: 'store', cls: 'open-hd', right });

  function sealed(me) {
    const id = st.packId = pickPack(me);
    if (!id) {
      return header('Packs') + '<section class="glass empty-packs"><h3>No packs to open</h3>' +
        '<p>Buy a pack in the shop, or claim the free daily pack.</p><button class="btn primary big" data-do="shop">To the shop</button></section>';
    }
    const pk = Store.pack(id), have = owned(me), full = !Store.room(pk);
    const picker = have.length > 1 ? '<div class="pick" role="group" aria-label="Which pack">' + have.map((p) =>
      '<button class="chip' + (p.id === id ? ' on' : '') + '" data-pick="' + p.id + '" aria-pressed="' + (p.id === id) + '">' + esc(p.name) + ' ×' + me.packs[p.id] + '</button>').join('') + '</div>' : '';
    return header(pk.name, me.packs[id] + ' left') + '<div class="stage sealed rip-stage">' + picker +
      '<div class="rip-area">' + Rip.markup(pk) + '</div>' +
      
      (full ? '<button class="btn primary" data-do="collection">To collection</button>'
        : '<button class="btn primary ripgo" data-do="rip">Rip it open</button>') +
      '<p class="rip-status" role="status" aria-live="polite">' + (full ? Store.FULL : global.MosjesCardRoom.hint()) + '</p></div>';
  }

  /* Slab it: straight to "Slab a card" with the copy you just pulled already picked (Gandalf, 2 Dec). */
  function slabThis(b) {
    const S = global.MosjesSlabs, id = b && b.dataset.slabCard;
    if (!S || !S.gradeCopy || !id) return Shell.go('slabs');
    const list = global.MosjesCopies.list(Save.me(), id), i = list.findIndex((c) => c.uid === b.dataset.slabUid);
    S.gradeCopy(id, i >= 0 ? i : list.length - 1);   // the newest copy if the id is gone
  }

  /* The button under the row: only Reveal all while a card is face down; the haul buttons once all are up (7 Dec). */
  function actions(me) {
    if (st.step !== 'summary') return '<div class="haul-act"><button class="btn primary" data-do="all">Reveal all</button></div>';
    const left = me.packs[st.res.packId] || 0, more = Store.unopened(me);
    const again = left ? '<button class="btn primary" data-do="again">Open another <small>' + left + ' left</small></button>'
      : more ? '<button class="btn primary" data-do="again">Open your next pack</button>'
      : '<button class="btn primary" data-do="shop">Back to the shop</button>';
    const holos = st.res.cards.filter(foil);
    const slab = holos.length ? '<section class="glass slabcta"><p><b>' + ({ dubbel: 'Fuzzy ', wavey: 'Wavey ', confetti: 'Confetti ', grinna: 'Grinna ', coderegen: 'Elite ', woozy: 'Trippy ' }[holos[0].finish] || 'Holo ') + esc(Store.card(holos[0].id).name) + ' pulled!</b></p>' +
      '<button class="btn slab" data-do="slabs" data-slab-card="' + esc(holos[0].id) + '" data-slab-uid="' + esc(holos[0].uid || '') + '">Slab it</button></section>' : '';
    const sell = global.MosjesPackSell ? global.MosjesPackSell.button(st.res) : '';   // js/app/pack-sell.js (20 Dec)
    return slab + '<div class="haul-act"><button class="btn" data-do="collection">To collection</button>' + sell + again + '</div>';
  }
  function sub() {
    const cards = st.res.cards, fresh = cards.filter((c) => c.isNew).length, holos = cards.filter((c) => c.finish === 'holo').length,
      conf = cards.filter((c) => c.finish === 'confetti').length,
      woo = cards.filter((c) => c.finish === 'woozy').length, gri = cards.filter((c) => c.finish === 'grinna').length,
      vis = cards.filter((c) => c.finish === 'wavey').length,
      dbl = cards.filter((c) => c.finish === 'dubbel').length;
    /* Only what's worth knowing (Gandalf, 5 Dec: less text): new cards and shiny ones, nothing when there are none. */
    return [fresh ? fresh + ' new' : '', holos ? holos + ' ✦ Holo' : '', woo ? woo + ' ✦ Trippy' : '', gri ? gri + ' ✦ Grinna' : '', conf ? conf + ' ✦ Confetti' : '', vis ? vis + ' ✦ Wavey' : '', dbl ? dbl + ' ✦ Fuzzy' : ''].filter(Boolean).join(' · ');
  }
  function refresh(el) {
    el.dataset.step = st.step;
    const bar = el.querySelector('.reveal-act');
    if (bar) bar.innerHTML = actions(Save.me());
    if (st.step === 'summary') {
      el.querySelector('.haul-wrap .sub').innerHTML = sub();
      el.querySelector('.open-hd h1').textContent = 'Pack haul';
      el.querySelector('.open-hd .count').innerHTML = global.MosjesHead.coins(Save.me().coins);
    }
  }
  const say = (el, text) => { const s = el.querySelector('.rip-status'); if (s) s.textContent = text; };

  /* "Sell cards" (js/app/pack-sell.js): after the sale, the new coins, the "Sold …" line, and no Sell button any more. */
  async function sellPack(el) {
    const res = st.res, r = await global.MosjesPackSell.sell(res);
    if (!r || st.res !== res || !el.isConnected) return;
    refresh(el);
    if (res.sold) el.querySelector('.haul-wrap').classList.add('sold');   // the cards are gone: dimmed
    const s = el.querySelector('.rip-status');
    if (s) s.innerHTML = r.error && !r.copies ? Shell.esc(r.error) : global.MosjesSellRun.text(r);
  }

  function hooksFor(el) {
    return {
      rng: global.MosjesPacks.tearRng || undefined,
      open: () => Store.open(st.packId),
      opened(res) {
        res.cards = Reveal.order(res.cards);
        st = Object.assign(st, { step: 'opening', res, flipped: {} });
        el.dataset.step = st.step;
        say(el, hint(res.cards));
        el.querySelectorAll('.ripgo, .pick .chip').forEach((b) => { b.disabled = true; });
      },
      deal(wrap, stackEls) {
        if (!wrap.isConnected) return;   // you left the screen while the cards came out: they are saved
        const stage = el.querySelector('.stage');
        Reveal.deal(stage, wrap, stackEls, () => {
          st.step = 'reveal';
          stage.className = 'stage reveal';
          stage.innerHTML = '<div class="haul-wrap"><p class="sub"></p>' + Reveal.row(st.res.cards, { cardHtml, info }) +
            '<p class="rip-status" role="status" aria-live="polite">' + esc(flipHint(st.res.cards)) + '</p><div class="reveal-act"></div></div>';
          el.querySelector('.open-hd .count').textContent = st.res.cards.length + ' cards';
          refresh(el);
          Auto().dealt();
        });
      }
    };
  }

  /* Tap a card that is already face up: the big close-up ("Look closer", js/app/cond-zoom.js, card only, no guess) so you can
     judge by eye whether it could grade a 10 (Gandalf, 9 Dec 2026). A face-down card still just flips. Never touches the reveal. */
  function look(i) {
    const c = st.res.cards[i], CZ = global.MosjesCondZoom, list = c && global.MosjesCopies.list(Save.me(), c.id);
    if (!CZ || !list) return;
    const n = list.findIndex((x) => x.uid === c.uid);
    if (n >= 0) CZ.open(c.id, n, null, { bare: true });
  }

  /* After card i flipped: the status line; the summary once all are up. */
  function flipped(el, i) {
    st.flipped[i] = true;
    if (global.MosjesSfx) global.MosjesSfx.turn();   // js/app/sfx.js: the Turn sound on every card turned (8 Dec)
    const n = st.res.cards.length - Object.keys(st.flipped).length, c = st.res.cards[i];
    // Sound (js/app/sfx.js): the top 3 pulls (rare, holo, confetti) get the flute. Others stay quiet for now.
    if (global.MosjesSfx && c.finish === 'holo') global.MosjesSfx.flute();
    say(el, c.finish === 'dubbel' ? 'Seeing double… Fuzzy! ✦ ' + Store.card(c.id).name
      : c.finish === 'wavey' ? 'A Wavey!!! ✦ Wavey ' + Store.card(c.id).name + '!'
      : c.finish === 'woozy' ? 'Everything wobbles… ✦ Trippy ' + Store.card(c.id).name + '!'
      : c.finish === 'coderegen' ? (c.id === 'elites' ? '1337' : 'The code') + '!!! ✦ Elite ' + Store.card(c.id).name + '!'
      : c.finish === 'grinna' ? 'So many dots… ✦ Grinna ' + Store.card(c.id).name + '!'
      : c.finish === 'confetti' ? 'Rainbow confetti… the top pull! ✦ Confetti ' + Store.card(c.id).name + '!'
      : c.finish === 'holo' ? '✦ Holo ' + Store.card(c.id).name + '! Worth slabbing.' : n ? n + ' to go.' : '');
    if (global.MosjesPullFx) global.MosjesPullFx.play(el, i, c);   // a foil: its glow (also from Reveal all)
    if (!n) { st.step = 'summary'; refresh(el); }
    Auto().flipped(c);
  }

  const teasing = () => !!global.MomentFx && global.MomentFx.kind === 'tease';   // the build-up before a foil flips
  const dropOld = () => document.querySelectorAll('body > .rip-pack').forEach((w) => w.remove());
  function draw(el) {
    dropOld();
    el.dataset.step = st.step;
    el.querySelector('.packs-body').innerHTML = sealed(Save.me());
    const stage = el.querySelector('.rip-stage');
    const area = global.MosjesPacks.dropIn && el.querySelector('.rip-area');
    if (area) { area.classList.add('tfx-drop'); global.MosjesPacks.dropIn = false; }
    ctl = stage && stage.querySelector('.ripgo') ? Rip.start(stage, hooksFor(el)) : null;   // a full save: the pack stays shut
    Auto().sealed();
  }

  function render(el) {
    st = { step: 'sealed', packId: null, res: null, flipped: {} };
    el.innerHTML = '<div class="shell-page packs-page"><div class="packs-body"></div><div class="pack-auto"><button type="button" class="btn" data-do="auto"></button>' +
      '<button type="button" class="btn quiet auto-speed-btn" data-speed-toggle aria-haspopup="true" aria-expanded="false"></button>' +
      '<div class="auto-speed" role="radiogroup" aria-label="Auto speed"></div></div></div>';
    Auto().mount(el, {
      say: (text) => say(el, text),
      undo() { if (st.step === 'reveal') Reveal.halt(); else if (ctl) ctl.undo(); }
    });
    draw(el);
    wanted = null;
    el.onclick = (ev) => {
      const pick = ev.target.closest('[data-pick]');
      if (pick) { if (st.step === 'sealed') { wanted = pick.dataset.pick; draw(el); wanted = null; } return; }
      const f = ev.target.closest('[data-flip]');
      if (f) {
        if (global.MomentFx && MomentFx.busy()) return;
        const i = +f.dataset.flip;
        if (f.classList.contains('up')) return Auto().justTurned() ? undefined : look(i);
        // Phase 76 (D-01..D-03): a big card builds up first; the flip itself is unchanged.
        global.MosjesPackFx.tease(el, i, st.res.cards[i], () => { if (Reveal.flip(el, i)) flipped(el, i); });
        return;
      }
      const b = ev.target.closest('[data-do]');
      if (!b || b.disabled) return;
      const act = b.dataset.do;
      if (act === 'auto') return Auto().toggle();
      if (st.step === 'summary' && Auto().justTurned()) return;   // Auto just turned the last card: that tap was for Reveal all
      if (act === 'shop') return Shell.go('store');
      if (act === 'home') return Shell.go('dashboard');
      if (act === 'collection') return Shell.go('collection');
      if (act === 'slabs') return slabThis(b);
      if (act === 'packsell') return sellPack(el);
      if (act === 'rip') { if (ctl) ctl.auto(); return; }
      if (act === 'all') { if (teasing()) MomentFx.skip(); Reveal.all(el, (i) => flipped(el, i)); return; }
      if (act === 'again') { if (teasing()) MomentFx.cancel(); st = { step: 'sealed', packId: st.res.packId, res: null, flipped: {} }; draw(el); }
    };
  }

  /* Leaving #packs ends a running build-up (never inside dropOld: draw() calls it on every redraw). */
  function leave() { Auto().off(); if (teasing()) MomentFx.cancel(); if (global.MosjesTear) global.MosjesTear.release(); dropOld(); }

  Shell.route('packs', { render, needsPlayer: true, leave });
})(window, window.Shell, window.MosjesSave, window.MosjesStore, window.MosjesCards, window.MosjesRip, window.MosjesReveal);
