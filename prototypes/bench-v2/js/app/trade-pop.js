/* Bench v2: the trade pop-up, one for every trade (Gandalf, 30 Dec 2026: "I want to already ask for slabs from their vault as
   extras. I might also offer up multiple slabs directly to sweeten the deal. Just like swap, with the offering system and
   countering"; "tab at the top like swap"; "to enter the amount in so you see the total deal above").
   On top both sides with what is in them, their coins and their total; they stay in view. Then coins (typed, Add or Enter)
   and the slabs of that side with the Vault's search, sort and filters. It sends nothing by itself.
   MosjesTradePop.open(o):
     title, sub, foot() → html beside the buttons (optional)
     sides: { give, get } (get left out = one list, no tabs, no coins), each
       { lock: [things always in], lockCoins, picks: [ids], coins, list() → [{ id, s, no: why it can't go, tag }], wait: text while
         the list is on its way, none: text without slabs, raw: () → groups (js/app/trade-raw.js) or null,
         kept: { cards, on } = raw cards already in the offer, in or out as one, most }
     side: 'give' | 'get', acts(st) → [{ label, run, off, main }]; run() → error text (stays open) or nothing (closes).
   .redraw() when a list came in, .close(). The pages that fill it: js/app/swap-pick.js, js/app/swap-counter-ui.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const UI = () => global.MosjesSwapUI;
  const T = () => global.MosjesSlabTools;
  const V = () => global.MosjesSwapWorth;
  const R = () => global.MosjesTradeRaw;
  const PAGE = 60, MAX_COINS = 99999999;
  let st = null;

  const side = () => st.sides[st.side];
  const things = (d) => (d.lock || []).concat(d.picks.map((id) => (String(id).indexOf(global.MosjesSwap.RAW) === 0 ? UI().rawFor(id) : (d.list().find((x) => x.id === id) || {}).s)).filter(Boolean), d.kept && d.kept.on ? d.kept.cards : []);
  const count = (d) => (d.lock || []).length + d.picks.length + (d.kept && d.kept.on ? d.kept.cards.length : 0);
  const most = (d) => d.most || global.MosjesSwap.cfg().maxSlabs;
  const total = (d) => V().sum(things(d), d.coins + (d.lockCoins || 0));

  /* ---------- drawing ---------- */
  function sideTab(k, label) {
    const d = st.sides[k], c = d.coins + (d.lockCoins || 0), all = things(d);
    return '<button class="tp-side" role="tab" data-side="' + k + '" aria-selected="' + (st.side === k) + '"><b>' + label + ' · ' + count(d) + '</b>' +
      '<span class="tp-in">' + all.map((s) => '<span title="' + esc(UI().named(s)) + '">' + UI().slab(s, '36px') + '</span>').join('') + (c ? '<span class="tp-c">+ ' + U().coins(c) + '</span>' : all.length ? '' : '<small>Nothing yet</small>') + '</span>' +
      '<span class="tp-total"><small>Total</small>' + U().coins(total(d)) + '</span></button>';
  }
  const top = () => (st.sides.get ? '<div class="tp-sides" role="tablist" aria-label="Which side">' + sideTab('give', 'You give') + sideTab('get', 'You get') + '</div>' : '');
  function coinBox() {
    if (!st.sides.get) return '';
    const give = st.side === 'give', v = st.draft != null ? st.draft : side().coins || '';
    return '<div class="tp-coin"><label for="tp-coin">' + (give ? 'Add coins' : 'Ask for coins') + '</label><span><input id="tp-coin" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="' + v + '" data-coin>' +
      '<button class="btn" data-coin-set' + (st.draft == null || +st.draft === side().coins ? ' disabled' : '') + '>' + (give ? 'Add' : 'Ask') + '</button></span></div>';
  }
  function tile(x) {
    const s = x.s, on = side().picks.indexOf(x.id) >= 0, no = global.MosjesToppers.text(s), note = x.no || x.tag || '';
    return '<button class="tp-it' + (on ? ' on' : '') + (x.no ? ' dim' : '') + '" data-slab="' + esc(x.id) + '" aria-pressed="' + on + '"' + (x.no ? ' aria-disabled="true"' : '') + ' aria-label="' +
      esc(U().cardName(s.cardId) + ', grade ' + s.grade + (no ? ', No. ' + no : '') + (note ? ', ' + note : '')) + '">' + UI().slab(s, 'var(--tp-w)') + '<b class="tp-n">' + esc(U().cardName(s.cardId)) + '</b>' +
      '<small>' + esc(U().gradeText(s.grade, s.finish || 'normal') + (no ? ' · No. ' + no : '')) + '</small>' + (note ? '<small>' + esc(note) + '</small>' : U().coins(V().of(s))) + '</button>';
  }
  function keptTiles(d) {
    return d.kept ? d.kept.cards.map((c) => '<button class="tp-it' + (d.kept.on ? ' on' : '') + '" data-cards aria-pressed="' + d.kept.on + '">' + UI().slab(c, 'var(--tp-w)') + (d.kept.on ? '<b class="sw-count">✓</b>' : '') +
      '<b class="tp-n">' + esc(U().cardName(c.cardId)) + '</b><small>' + esc(UI().grade(c)) + '</small></button>').join('') : '';
  }
  function grid() {
    const d = side();
    if (st.raw && d.raw) {
      const g = d.raw();
      return g.length ? '<div class="tp-grid">' + g.map((x) => R().tile(x, d.picks)).join('') + '</div>' : '<p class="tp-none">You have no raw cards for this.</p>';
    }
    const all = d.list(), by = new Map(all.map((x) => [x.s, x])), shown = T().list(all.map((x) => x.s)).map((s) => by.get(s));
    const list = shown.filter((x) => !x.no).concat(shown.filter((x) => x.no));
    if (!all.length && !d.kept) return '<p class="tp-none">' + esc(d.wait || d.none || 'No slabs.') + '</p>';
    return '<div class="tp-grid">' + keptTiles(d) + list.slice(0, st.shown).map(tile).join('') + '</div>' +
      (!list.length && all.length ? '<p class="tp-none">No slab fits. Clear a filter or the search.</p>' : '') +
      (list.length > st.shown ? '<button class="btn tp-more" data-tp-more>Show more</button>' : '');
  }
  const seg = () => (side().raw ? '<div class="seg tp-seg" role="group" aria-label="What to pick">' + [['', 'Slabs'], ['1', 'Raw cards']].map(([k, t]) =>
    '<button data-israw="' + k + '" aria-pressed="' + (!!k === st.raw) + '"' + (!!k === st.raw ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' : '');
  const tools = () => (st.raw && side().raw ? '' : T().bar(side().list().map((x) => x.s)));
  function foot() {
    const acts = st.o.acts(st);
    return (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') +
      (st.sides.get ? V().line(total(st.sides.give), total(st.sides.get)) : st.o.foot ? st.o.foot(st) : '') +
      '<div class="tp-acts"><button class="btn" data-tp-x>Cancel</button>' + acts.map((a, i) => '<button class="btn' + (a.main === false ? '' : ' primary') + '" data-act="' + i + '"' + (a.off || st.busy ? ' disabled' : '') + '>' + esc(st.busy ? 'One moment…' : a.label) + '</button>').join('') + '</div>';
  }
  const at = (sel) => st.el.querySelector(sel);
  /* Only what a tap changes: with a big vault the slabs themselves stay as they are. */
  function heads() { at('[data-tp-top]').innerHTML = top(); at('[data-tp-foot]').innerHTML = foot(); }
  function body(sel) {
    const back = T().search.hold(st.el);
    at('[data-tp-coins]').innerHTML = coinBox();
    at('[data-tp-tools]').innerHTML = seg() + tools();
    at('[data-tp-list]').innerHTML = grid();
    back();
    const f = sel && at(sel);
    if (f) f.focus({ preventScroll: true });
  }
  const redraw = (sel) => { if (st) { heads(); body(sel); } };

  /* ---------- changing the deal ---------- */
  /* Coins go one way: what you add is not also asked back. */
  function enter() {
    if (st.draft == null) return;
    const n = Math.min(MAX_COINS, Math.max(0, Math.floor(+st.draft || 0)));
    if (n || side().coins) { st.sides.give.coins = 0; st.sides.get.coins = 0; side().coins = n; }
    st.draft = null;
  }
  function toggle(id) {
    const d = side(), i = d.picks.indexOf(id);
    st.msg = '';
    if (i >= 0) d.picks.splice(i, 1);
    else if (count(d) >= most(d)) st.msg = 'At most ' + most(d) + (st.sides.get ? ' on one side.' : ' at once.');
    else d.picks.push(id);
    heads();
    const b = at('[data-slab="' + CSS.escape(id) + '"]'), on = d.picks.indexOf(id) >= 0;
    if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  }
  async function act(i) {
    enter();
    const me = st, a = st.o.acts(st)[i];
    if (!a || a.off) return redraw();   // the coins you typed may change what can be sent
    st.busy = true; st.msg = '';
    heads();
    let error;
    try { error = await a.run(); } catch (e) { console.error('[trade]', e); error = 'That did not work. Try again.'; }
    if (st !== me) return;
    st.busy = false;
    if (error == null) return close(true);
    st.msg = error;
    redraw();
  }
  function click(ev) {
    ev.stopPropagation();
    if (ev.target === st.el) return st.busy ? null : close();
    const b = ev.target.closest('button');
    if (!b || b.disabled || st.busy) return;
    const x = b.dataset;
    if (b.hasAttribute('data-tp-x')) return close();
    if (x.act) return act(+x.act);
    if (x.side) { enter(); st.side = x.side; st.raw = false; st.shown = PAGE; T().reset(); return redraw('[data-side="' + x.side + '"]'); }
    if (b.hasAttribute('data-coin-set')) { enter(); return redraw('[data-coin]'); }
    if (x.israw != null) { st.raw = !!x.israw; return body('[data-israw="' + x.israw + '"]'); }
    if (b.hasAttribute('data-tp-more')) { st.shown += PAGE; return body(); }
    if (T().tap(b)) { st.shown = PAGE; return body(T().again(b)); }
    if (b.hasAttribute('aria-disabled')) return;
    if (b.hasAttribute('data-cards')) { side().kept.on = !side().kept.on; return redraw('[data-cards]'); }
    if (x.raw) {
      const d = side(), next = R().tap(d.raw().find((g) => g.key === x.raw), d.picks, most(d) - count(d));
      st.msg = next ? '' : 'At most ' + most(d) + ' at once.';
      if (next) d.picks = next;
      return redraw('[data-raw="' + CSS.escape(x.raw) + '"]');
    }
    if (x.slab) toggle(x.slab);
  }

  /* gone: it was sent, and the page moves on by itself (the extra Back entry then simply stays behind). */
  function close(gone) {
    if (!st) return;
    const c = st; st = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    document.body.classList.remove('tp-on');
    if (gone) history.replaceState(null, '', location.hash);
    if (global.MosjesBack) global.MosjesBack.drop();
    if (c.back && c.back.isConnected) c.back.focus({ preventScroll: true });
    if (gone && c.o.then) c.o.then();
  }
  function open(o) {
    close();
    const el = document.createElement('div');
    el.className = 'tp';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title);
    el.innerHTML = '<div class="tp-box"><header><h2>' + esc(o.title) + '</h2>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '</header><div class="tp-top" data-tp-top></div>' +
      '<div data-tp-coins></div><div data-tp-tools></div><div data-tp-list></div><footer data-tp-foot></footer></div>';
    const other = () => document.querySelector('.mk-confirm, .mk-look');
    const key = (ev) => {
      if (other()) return;
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (!st.busy) close(); }
      if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-coin]')) { ev.preventDefault(); enter(); redraw('[data-coin]'); }
      if (ev.key === 'Tab') {   // stay inside
        const f = Array.from(el.querySelectorAll('button:not([disabled]), input')), first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    };
    st = { o, el, key, back: document.activeElement, sides: o.sides, side: o.side || 'give', raw: !!o.raw, shown: PAGE, draft: null, msg: '', busy: false };
    Object.values(st.sides).forEach((d) => { d.picks = d.picks || []; d.coins = d.coins || 0; });
    T().reset();
    T().search.listen(el, () => { st.shown = PAGE; body(); });
    el.addEventListener('input', (ev) => {
      if (!ev.target.matches('[data-coin]')) return;
      const v = ev.target.value.replace(/\D/g, '').slice(0, 8);
      ev.target.value = v; st.draft = v;
      at('[data-coin-set]').disabled = +v === side().coins;
      at('[data-tp-foot]').innerHTML = foot();
    });
    el.addEventListener('click', click);
    document.body.appendChild(el);
    document.body.classList.add('tp-on');
    global.addEventListener('keydown', key, true);
    if (global.MosjesBack) global.MosjesBack.arm(() => close());
    redraw(st.sides.get ? '[data-side="' + st.side + '"]' : '[data-tp-x]');
  }
  /* The coins as they would be sent, typed ones included. */
  const coins = (k) => (st.draft != null && (+st.draft || side().coins) ? (k === st.side ? +st.draft || 0 : 0) : st.sides[k].coins);
  global.addEventListener('hashchange', () => { if (st) close(); });
  global.MosjesTradePop = { open, close, redraw, coins, isOpen: () => !!st, count: (k) => (st ? count(st.sides[k]) : 0), say: (t) => { if (st) { st.msg = t; heads(); } } };
})(window, window.Shell, window.MosjesSave);
