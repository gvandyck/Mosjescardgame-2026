/* Bench v2: the Profile showcase (design board 4): the free row of 3 as it was, or, once bought, the black display case
   for 6, 9 or 12 slabs (the last 3 on the right or below, as you choose), and 4 × 4 from level 69; buying it, and picking which slabs show. Friends see the case too (a tapped slab says its worth, 18 Dec),
   without prices. Rules: js/app/flex-shop.js, vitrine.js. Styles: css/screens/showcase.css.
   MosjesCaseUI.mount(slot, redraw) on your Profile; MosjesCaseUI.choose() before opening it = with the picker; MosjesCaseUI.friend(slot, cabinetSlot, f, key, onLook) on a friend's. */
(function (g, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const def = (id) => (g.MosjesEngine && g.MosjesEngine.def(id)) || null;
  const mine = (me) => ((me && me.slabs) || []).filter((s) => def(s.cardId));
  const Shop = () => g.MosjesFlexShop;
  const S = () => g.MosjesSlabs;
  const Looks = () => g.MosjesCaseStyles;   // the case in oak, gold, water... (js/app/case-styles.js)
  const coin = () => g.MosjesHead.coinIcon;
  const LAST = 'vitrine-12', FULL = 'vitrine-16', STEPS = ['vitrine-6', 'vitrine-9', LAST, FULL];
  const SELL = { 'vitrine-6': ['Get a display case · 6 slabs', 'A black display case for 6 slabs. Yours forever.'],
    'vitrine-9': ['3 more slabs', 'A 3rd row, for 9 slabs. Yours forever.'],
    [LAST]: ['3 more slabs', 'For 12 slabs. Yours forever.'],
    [FULL]: ['4 more slabs', 'For 16 slabs, 4 by 4. Yours forever.'] };
  const ctx = (p) => ({ level: g.MosjesLevel ? g.MosjesLevel.of(p) : 0, now: Date.now() });
  const label = (s) => esc((def(s.cardId) || {}).name || '') + ', grade ' + esc(s.grade);
  let picking = false, jump = false, emptied = false;   // emptied: you took the last pick out, so the list waits for new ones instead of filling up by value
  let aim = -1;   // the empty place you tapped: the next slab you tap goes there
  let sort = 'value', turned = false;   // the picker's order (Gandalf, 14 Dec): the Vault's chips, best first to start

  /* The Vault's search bar and its Cards and Show rows (Gandalf, 26 Dec: "exact same filter/sorts"). A slab they hide stays
     in your showcase and in the list beside it. Every time you open the picker it starts with all slabs. */
  const Find = () => g.MosjesCaseSearch, Filter = () => g.MosjesCaseFilter;
  const showAll = () => { Find().clear(); Filter().clear(); };

  if (g.MosjesSinks) g.MosjesSinks.level.announce.vitrine6 = 'Unlocked: the display case';
  if (g.MosjesSinks) g.MosjesSinks.level.announce.vitrine16 = 'Unlocked: a display case for 16 slabs';   // the level-up screen says it

  /* ---------- the two looks ---------- */
  /* The free row: your best slab (or first pick) in the middle. attr(x, i) = the tap. */
  function row(list, attr, worth, aria) {
    return '<section class="pf-show" aria-label="' + aria + '">' + list.map((s, i) => (!s ? '<span class="pf-slab' + (i === 0 ? ' first' : '') + '" aria-hidden="true"><i class="pf-gap"></i></span>' :
      '<button class="pf-slab' + (i === 0 ? ' first' : '') + '" ' + attr(s, i) + ' aria-label="' + label(s) + '">' +
      S().slab(s, { width: 'var(--pf-sw)', holo: true }) + (worth ? '<span class="pf-slab-worth">' + coin() + (g.MosjesWorth.ready() ? num(worth(s)) : '…') + '</span>' : '') + '</button>')).join('') + '</section>';
  }

  /* The case. Slots 10-12 are a 4th column on the right, or with o.row a 4th row below, so the others never move.
     13-16 are the side that is still missing then. at() → [row, column]. */
  function at(i, row) {
    if (i < 9) return [Math.floor(i / 3) + 1, i % 3 + 1];
    const n = i < 12 ? i - 8 : i - 11;
    return (i < 12) === row ? [4, n] : [n, 4];
  }
  function frame(list, slots, o) {
    const look = Looks().dress(o.look), wide = slots === 16 || (slots === 12 && !o.row);
    const holes = Array.from({ length: slots }, (_, i) => {
      const s = list[i], [r, c] = at(i, !!o.row);
      const cls = 'vf-hole', style = ' style="grid-area:' + r + '/' + c + '"';
      if (s) return '<button class="' + cls + ' vf-slab"' + style + ' ' + o.attr(s, i) + ' aria-label="' + label(s) + '">' + S().slab(s, { width: 'var(--vf-w)', comets: true }) + '</button>';   /* the comets fly here too, like in the row of 3 */
      return o.own ? '<button class="' + cls + ' vf-empty"' + style + ' data-pf="pick" data-place="' + i + '" aria-label="Empty spot: choose slabs">+</button>' : '<div class="' + cls + '"' + style + '></div>';
    }).join('');
    return '<div class="vf-wrap"><section class="vf' + (wide ? ' c4' : '') + look.cls + '" aria-label="' + o.aria + '">' + look.bars + '<div class="vf-mat' + look.mat + '">' + holes + '</div>' +
      '<span class="vf-glass" aria-hidden="true"></span></section></div>';
  }

  /* ---------- your own ---------- */
  /* The slabs your showcase has now, by place ('' = empty): your picks, else the ones it shows by value. */
  const chosen = (me) => (emptied && !g.MosjesVitrine.picks(me).length ? [] : g.MosjesVitrine.list(me, g.MosjesWorth.slab).map((s) => (s ? s.id : '')));
  const CROSS = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';
  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true">' + [6, 12, 18].map((y) => '<circle cx="9" cy="' + y + '" r="2"/><circle cx="15" cy="' + y + '" r="2"/>').join('') + '</svg>';

  /* The list of your chosen slabs that you drag into order (Gandalf, 25 Dec 2026); on a phone a strip of small slabs. */
  function orderRows(me, slots) {
    const ids = chosen(me), slabs = mine(me);
    return Array.from({ length: slots }, (_, i) => {
      const id = ids[i];
      if (!id) return '<button class="sc-item none' + (i === aim ? ' aim' : '') + '" data-drag-id="gap-' + i + '" data-drag-gap data-pf-aim="' + i + '" aria-pressed="' + (i === aim) + '" aria-label="Empty place ' + (i + 1) + '"><b class="dl-n">' + (i + 1) + '</b><span>' + (i === aim ? 'Now pick a slab' : 'Empty') + '</span></button>';
      const s = slabs.find((x) => x.id === id), c = def(s.cardId);
      return '<div class="sc-item" data-drag-id="' + esc(id) + '"><b class="pf-pick-n dl-n">' + (i + 1) + '</b><span class="sc-thumb" aria-hidden="true">' + S().slab(s, { width: 'var(--sc-w)' }) + '</span>' +
        '<span class="sc-name"><strong>' + esc(c.name) + '</strong><small>' + (c.epithet ? esc(c.epithet) + ' · ' : '') + 'Grade ' + esc(s.grade) + '</small></span>' +
        '<button class="sc-x" data-pf-drop="' + esc(id) + '" aria-label="Remove ' + label(s) + '">' + CROSS + '</button>' +
        '<button class="dl-grip" aria-label="Move ' + label(s) + ', place ' + (i + 1) + ': arrow keys">' + GRIP + '</button></div>';
    }).join('');
  }

  function picker(me, slots) {
    const CS = g.MosjesCollSort, all = mine(me);
    return '<section class="glass pf-pick sc-pick" aria-label="Choose your showcase slabs"><div class="pf-pick-hd"><h3>Choose up to ' + slots + ' slabs</h3>' +
      '<span><button class="btn" data-pf="value">By value</button><button class="btn primary" data-pf="done">Done</button></span></div>' +
      '<div class="sc-side"><h3>Your showcase</h3><div class="sc-order' + (slots > 6 ? ' many' : '') + '">' + orderRows(me, slots) + '</div></div><div class="sc-all">' +
      (all.length > 1 ? Find().bar() + CS.bar(CS.VAULT_SORTS, sort, turned) : '') + Filter().bar(all) + grid(me, slots) + '</div></section>';
  }
  function grid(me, slots) {
    const ids = chosen(me), list = Find().slabs(g.MosjesCollSort.orderSlabs(Filter().shown(mine(me)), sort, turned));
    if (!list.length) return '<p class="slab-hint vf-none">' + (Find().now() ? 'No slabs found for “' + esc(Find().now()) + '”.' : 'No slabs match these filters.') + '</p>';
    return '<div class="pf-pick-grid">' + list.map((s) => {
      const n = ids.indexOf(s.id) + 1, on = n > 0 && n <= slots;
      return '<button class="pf-pick-one' + (on ? ' on' : '') + '" data-pf-pick="' + esc(s.id) + '" aria-pressed="' + on + '" aria-label="' + label(s) + '">' +
        S().slab(s, { width: '120px' }) + (on ? '<b class="pf-pick-n">' + n + '</b>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function buyButton(me) {
    const id = STEPS.find((x) => !Shop().owns(me, x));
    if (!id) return '';
    const st = Shop().state(me, id, ctx(me));
    const locked = st.blocked === 'level';
    const price = locked ? '<span class="sc-lock">From level ' + st.minLevel + '</span>'
      : '<span class="sc-price">' + coin() + num(st.price) + '</span>';
    return '<button class="btn sc-buy" data-pf-buy="' + id + '"' + (locked ? ' disabled' : '') + '><span>' + SELL[id][0] + '</span>' + price + '</button>';
  }

  /* All buttons of the page in one row above the slabs (Gandalf, 24 Dec 2026: "move all buttons to 1 place"); buy = the next
     case step ("3 more slabs"), in the same row since 25 Dec. */
  const head = (title, buy, edit) => '<div class="pf-show-hd"><small>' + title + '</small>' +
    (edit ? '<button class="btn sc-edit" data-pf="pick" aria-label="Edit showcase">Edit</button>' : '') + (buy ? '<span class="pf-acts">' + buy + '</span>' : '') + '</div>';

  function own(me) {
    const slots = Shop().slots(me), have = mine(me).length;
    if (!have && slots === 3) return '';
    if (picking && have) return picker(me, slots);
    const list = g.MosjesVitrine.list(me, g.MosjesWorth.slab), tap = (s) => 'data-pf-slab="' + esc(s.id) + '"';
    const look = Shop().caseLook(me);   // with a look of your own, your 3 slabs lie in a case too
    return head(g.MosjesVitrine.picks(me).length ? 'Your showcase' : 'Your most valuable slabs', buyButton(me), have) +
      (slots === 3 && !look ? row(list, tap, g.MosjesWorth.slabNow, 'Your showcase slabs') : frame(list, slots, { own: true, look, row: Shop().caseRow(me), attr: tap, aria: 'Your display case' }));
  }

  /* Where slabs 10-12 go: two little cases to choose from. */
  const mini = (row) => '<span class="sc-mini' + (row ? ' below' : '') + '" aria-hidden="true">' + Array.from({ length: 12 }, (_, i) => '<i' + ((row ? i > 8 : i % 4 === 3) ? ' class="new"' : '') + '></i>').join('') + '</span>';
  const sides = (row) => '<div class="sc-sides" role="group" aria-label="Where the 3 slabs go">' + [['column', 'On the right'], ['row', 'Below']].map(([k, t]) =>
    '<button data-side="' + k + '" aria-pressed="' + (row === (k === 'row')) + '">' + mini(k === 'row') + t + '</button>').join('') + '</div>' +
    '<p>Switch later for ' + num(g.MosjesSinks.flex.caseMove) + '.</p>';

  async function buy(id, redraw) {
    const me = Save.me(), st = Shop().state(me, id, ctx(me)), price = st.price, short = price - me.coins;
    let row = Shop().caseRow(me);
    const yes = await g.MosjesConfirm.open({ title: SELL[id][0] + '?', html: '<p>' + SELL[id][1] + '</p>' + (id === LAST ? sides(row) : '') +
      (short > 0 ? '<p class="sc-short">You need ' + num(short) + ' more coins.</p>' : ''), ok: 'Pay ' + num(price),
    cancel: short > 0 ? 'Close' : 'Cancel', onOpen: (el) => {
      if (short > 0) el.querySelector('[data-c=yes]').hidden = true;
      el.querySelectorAll('[data-side]').forEach((b) => b.addEventListener('click', () => {
        row = b.dataset.side === 'row';
        el.querySelectorAll('[data-side]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      }));
    } });
    if (!yes) return;
    let out = null;
    Save.changeMe((p) => { out = Shop().get(p, id, ctx(p)); if (out.ok && id === LAST) Shop().setCaseRow(p, row); });
    if (out && out.error && g.UI) g.UI.toast(out.error);
    redraw();
  }

  /* The last 3 slabs to the other side, for a small fee: a button in your menu, Settings, Showcase (js/app/me-settings.js). '' = nothing to move. */
  const moveLabel = (me) => (!Shop().owns(me, LAST) || Shop().owns(me, FULL) ? '' : Shop().caseRow(me) ? 'Last 3 slabs to the right' : 'Last 3 slabs below');
  async function move(redraw) {
    const me = Save.me(), row = !Shop().caseRow(me), price = g.MosjesSinks.flex.caseMove, short = price - me.coins;
    const yes = await g.MosjesConfirm.open({ title: moveLabel(me) + '?',
      html: short > 0 ? '<p class="sc-short">You need ' + num(short) + ' more coins.</p>' : '', ok: 'Pay ' + num(price),
      cancel: short > 0 ? 'Close' : 'Cancel', onOpen: (el) => { if (short > 0) el.querySelector('[data-c=yes]').hidden = true; } });
    if (!yes) return;
    let out = null;
    Save.changeMe((p) => { out = Shop().moveCase(p, row); });
    if (out && out.error && g.UI) g.UI.toast(out.error);
    redraw();
  }

  function mount(slot, redraw) {
    if (!slot || !S() || !Shop()) return;
    if (g.MosjesFlexRun && g.MosjesFlexRun.tick()) { redraw(); return; }   // rent that came due is settled first
    const draw = () => {
      const typing = Find().hold(slot);
      slot.innerHTML = own(Save.me());
      typing();
      Looks().paint(slot);
      g.MosjesDragList.attach(slot.querySelector('.sc-order'), { vars: ['--sc-w'], onHover: mark, onOrder: (ids) => change((p) => g.MosjesVitrine.arrange(p, ids.map((id) => (/^gap-/.test(id) ? '' : id)))) });
    };
    /* The red numbers in the grid, without drawing every slab again. */
    const mark = (ids) => slot.querySelectorAll('[data-pf-pick]').forEach((b) => {
      const n = ids.indexOf(b.dataset.pfPick) + 1, on = n > 0;
      let num = b.querySelector('.pf-pick-n');
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      if (!on) { if (num) num.remove(); return; }
      if (!num) { num = document.createElement('b'); num.className = 'pf-pick-n'; b.append(num); }
      num.textContent = n;
    });
    const change = (fn) => {
      Save.changeMe((p) => { g.MosjesVitrine.arrange(p, chosen(p)); fn(p); });   // from By value, what you saw becomes your picks
      const me = Save.me(), box = slot.querySelector('.sc-order');
      emptied = !g.MosjesVitrine.picks(me).length;
      aim = -1;
      if (!box) { draw(); return; }
      box.innerHTML = orderRows(me, Shop().slots(me));
      mark(chosen(me));
    };
    /* While you type only the slabs change: the box itself stays. */
    Find().listen(slot, () => { const me = Save.me(); slot.querySelector('.sc-all .pf-pick-grid, .sc-all .vf-none').outerHTML = grid(me, Shop().slots(me)); });
    const toList = () => { const l = picking && slot.querySelector('.sc-pick'); if (l) l.scrollIntoView({ block: 'start' }); };   // the whole list in sight
    const click = (ev) => {
      ev.stopPropagation();
      const chip = ev.target.closest('[data-sort]');
      if (chip) {   // a second tap on the chosen one turns the order round, like in the Collection
        const key = chip.dataset.sort;
        turned = g.MosjesCollSort.next(key, sort, turned);
        sort = key;
        draw();
        slot.querySelector('[data-sort="' + key + '"]').focus({ preventScroll: true });
        return;
      }
      const f = ev.target.closest(Filter().CHIPS);
      if (f && Filter().tap(f)) {
        draw();
        slot.querySelector(Filter().again(f)).focus({ preventScroll: true });
        return;
      }
      const slab = ev.target.closest('[data-pf-slab]'), act = ev.target.closest('[data-pf]'), pick = ev.target.closest('[data-pf-pick]'), b = ev.target.closest('[data-pf-buy]');
      if (slab && S().peek) { S().peek(slab.dataset.pfSlab); return; }
      if (b) { buy(b.dataset.pfBuy, redraw); return; }
      if (act) {
        const a = act.dataset.pf;
        picking = a === 'pick';
        emptied = false;
        aim = picking && act.dataset.place ? +act.dataset.place : -1;
        showAll();
        if (a === 'value') Save.changeMe((p) => { if (p.slabVault) delete p.slabVault.profile; });
        draw();
        toList();
        return;
      }
      const gap = ev.target.closest('[data-pf-aim]');
      if (gap) {   // an empty place: tap it, then the slab that goes there (again: never mind)
        const i = +gap.dataset.pfAim, me = Save.me(), box = slot.querySelector('.sc-order');
        aim = aim === i ? -1 : i;
        box.innerHTML = orderRows(me, Shop().slots(me));
        box.querySelector('[data-pf-aim="' + i + '"]').focus({ preventScroll: true });
        return;
      }
      const drop = ev.target.closest('[data-pf-drop]');
      if (drop) { change((p) => g.MosjesVitrine.toggle(p, drop.dataset.pfDrop)); return; }
      if (pick) {
        const to = aim;
        change((p) => g.MosjesVitrine.toggle(p, pick.dataset.pfPick, to));
      }
    };
    slot.onclick = click;
    draw();
    if (jump) { jump = false; requestAnimationFrame(toList); }   // from your menu: after the page itself went to its top
    if (g.MosjesFlexShare) g.MosjesFlexShare.soon();
  }

  /* ---------- a friend's ---------- */
  /* A friend's slab is outside data: only a known card, numbers as numbers. Their No. comes as `no`. */
  const outside = (s, i) => Object.assign({}, s, { id: 'fs' + i, grade: +s.grade || 0, finish: String(s.finish || 'normal').replace(/[^a-z]/g, ''),
    cert: Number.isInteger(s.cert) ? s.cert : 0, topper: Number.isInteger(s.no) && s.no > 0 ? { no: s.no } : undefined });
  /* A slab without a card is a place they left empty (js/app/profile-share.js shape): null. */
  const known = (l) => (Array.isArray(l) ? l : []).filter((s) => s && (s.cardId === '' || def(s.cardId))).map((s) => (s.cardId === '' ? null : s));

  /* onLook(x): what they wear and won is in (their banner, js/app/profile.js). */
  function friend(slot, cabinet, f, key, onLook) {
    if (!slot || !S()) return;
    const first = known(f.showcase).slice(0, 3);
    const hide = g.MosjesShare && g.MosjesShare.pricesHidden(f);   // their worth under each slab, unless they hide prices
    let shown = [];
    function draw(raw, slots, look, row4) {
      shown = raw.map((s, i) => s && outside(s, i));
      if (!shown.length && slots === 3) { slot.innerHTML = ''; return; }
      const tap = (s, i) => 'data-pf-fslab="' + i + '"';
      slot.innerHTML = '<div class="pf-show-hd"><small>Their showcase</small></div>' +
        (slots === 3 && !look ? row(shown, tap, hide ? null : g.MosjesWorth.slabNow, 'Their showcase slabs') : frame(shown, slots, { attr: tap, aria: 'Their display case', look, row: row4 }));
      Looks().paint(slot);
    }
    slot.onclick = (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-pf-fslab]');
      const s = b && shown[+b.dataset.pfFslab];
      if (s && g.MosjesMarketLook) g.MosjesMarketLook.open(s, { title: f.name + '’s showcase', worth: !hide && g.MosjesWorth.ready() ? g.MosjesWorth.slabNow(s) : 0 });
    };
    draw(first, 3);
    if (!g.MosjesFlexShare) return;
    g.MosjesFlexShare.get(key).then((x) => {
      if (!x || !slot.isConnected) return;
      if (onLook) onLook(x);
      const slots = [6, 9, 12, 16].includes(x.slots) ? x.slots : 3;
      const look = Looks().known(x.case);
      if (slots > 3 || look) draw(first.concat(known(x.slabs)).slice(0, slots), slots, look, x.row === true);
      if (g.MosjesCabinetUI) g.MosjesCabinetUI.friend(cabinet, x);
    });
  }

  /* From your menu: the next time your Profile is drawn it shows the picker. */
  const choose = () => { picking = jump = true; aim = -1; showAll(); };
  g.MosjesCaseUI = { mount, friend, choose, move, moveLabel };
})(window, window.Shell, window.MosjesSave);
