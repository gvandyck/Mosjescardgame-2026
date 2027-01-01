/* Bench v2: the Trofeeënkast on the Profile (design board 8): one sheet of glass over your playmat (24 Dec), De Gouden Mos
   first and the trophies 4 across (3 on a phone); a tap says what it is for and what each tier asks (also on a friend's, 29 Dec), and on yours puts it in your cabinet; "All trophies" (a button above your slabs, js/app/case-ui.js) shows how far you are. A pale shape
   with its price (reached, not paid) is yours only; friends see placed ones. Rules: js/app/trophy-cabinet.js, numbered.js.
   MosjesCabinetUI.mount(slot, redraw) on your Profile; MosjesCabinetUI.friend(slot, flex) on a friend's; MosjesCabinetUI.all(redraw) = the list. */
(function (g, Shell, Save) {
  'use strict';
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const A = () => g.MosjesTrophyArt;
  const coin = () => g.MosjesHead.coinIcon;
  const price = (n) => '<span class="sc-price">' + coin() + num(n) + '</span>';
  const MOS = () => g.MosjesSinks.flex.mos;
  const mosArt = (cls) => '<span class="cab-mos ' + (cls || '') + '" aria-hidden="true"><i></i><b></b></span>';

  /* ---------- the cabinet ---------- */
  const cell = (id, tier, extra) => '<button class="cab-cell' + (tier ? '' : ' ghost') + '" data-tr="' + id + '">' + A().svg(id, tier) + '<span>' + A().name(id) + '</span>' + (extra || '') + '</button>';
  /* Full rows, so the cabinet is always tidy: 4 across on a wide card, 3 on a phone (24 Dec: a price of 250.000 did not fit in
     a quarter). css/screens/profile.css shows the empty spots of the size you see. */
  const spots = (n, cols, cls) => ('<span class="cab-cell empty ' + cls + '" aria-hidden="true"></span>').repeat(n ? (cols - n % cols) % cols : cols);
  const grid = (cells) => '<div class="cab-grid">' + cells.join('') + spots(cells.length, 4, 'wide') + spots(cells.length, 3, 'slim') + '</div>';
  /* mat = the banner of whose cabinet it is (a playmat), blurred behind the glass. An id only ever picks from our own list (MosjesPics.art). */
  function glow(mat) {
    const src = g.MosjesPics && g.MosjesPics.art(mat);
    return '<i class="cab-glow" aria-hidden="true"' + (src ? ' style="background-image:url(\'' + encodeURI(src) + '\')"' : '') + '></i>';
  }
  /* Nothing in it yet: no cabinet. */
  const cabinet = (top, cells, mat) => (cells.length || top ? '<div class="cab-wrap"><section class="cab" aria-label="Trophy cabinet">' + glow(mat) +
    (top ? '<button class="cab-top" data-tr-top>' + top + '</button>' : '') + grid(cells) + '</section></div>' : '');

  /* What is on your own Profile card (js/app/trophy-cabinet.js shown). Until you choose, free spots show trophies that are ready to
     place. The rest is behind "All trophies". No buttons in here ("i want the trophy thing cleannn"). */
  function onCard(me) {
    const T = g.MosjesTrophies, on = T.shown(me), all = T.view(me);
    const ready = T.chosen(me) ? [] : all.filter((v) => !v.placed && v.reached).slice(0, T.ROOM - on.length);
    return all.filter((v) => on.includes(v.id) || ready.includes(v));
  }
  function own(me) {
    const mos = me.flex && me.flex.mos;
    const hid = !!(mos && g.MosjesTrophies.mosHidden(me)), show = mos && !hid;
    const cells = onCard(me)
      .map((v) => cell(v.id, v.placed, v.placed ? '' : '<small>' + price(g.MosjesSinks.flex.trophies.price[v.reached - 1]) + '</small>'));
    // Not owned: no slot at all; you buy it from All trophies (Gandalf, 20 Dec: "remove the gouden mos when you dont have it").
    // Show / hide De Gouden Mos: your top-bar menu (js/app/me-menu.js) and its switch in All trophies do the same.
    const top = !show ? '' : mosArt() + '<span>De Gouden Mos' + ((mos | 0) === 1 ? '<br>No. 1' : '') + '</span>';
    return cabinet(top, cells, g.MosjesFlexShop.bannerMat(me));
  }

  /* ---------- the pop-ups (the one shared dialog, js/app/confirm.js) ---------- */
  function pop(o) {
    return g.MosjesConfirm.open({ title: o.title, html: o.html, ok: o.ok || 'OK', cancel: 'Close', onOpen: (el) => {
      el.classList.add('sc-sheet');
      const yes = el.querySelector('[data-c=yes]');
      if (!o.ok) yes.hidden = true;
      if (o.onOpen) o.onOpen(el);
    } });
  }

  /* On your card or not: one switch per trophy you have, in All trophies and in its own pop-up. id 'mos' = De Gouden Mos,
     'all' = every trophy at once. */
  const isOn = (me, id) => (id === 'all' ? g.MosjesTrophies.allShown(me) : id === 'mos' ? !g.MosjesTrophies.mosHidden(me) : g.MosjesTrophies.shown(me).includes(id));
  const knob = (id, name) => '<button class="sc-switch" role="switch" data-tr-on="' + id + '" aria-checked="' + isOn(Save.me(), id) + '" aria-label="' + name + ' on your card"><i class="rc-knob" aria-hidden="true"></i></button>';
  const count = () => 'On your card: ' + g.MosjesTrophies.shown(Save.me()).length + ' of ' + g.MosjesTrophies.owned(Save.me()).length;
  function flip(el, id) {
    const on = !isOn(Save.me(), id);
    Save.changeMe((p) => { if (id === 'mos') g.MosjesTrophies.setMosHidden(p, !on); else if (id === 'all') g.MosjesTrophies.setAll(p, on); else g.MosjesTrophies.setShown(p, id, on); });
    el.querySelector('.sc-count').textContent = count();
    el.querySelectorAll('[data-tr-on]').forEach((b) => b.setAttribute('aria-checked', isOn(Save.me(), b.dataset.trOn)));
    if (g.MosjesProfile) g.MosjesProfile.redraw();
    if (g.MosjesFlexShare) g.MosjesFlexShare.soon();
  }
  /* Only with more trophies than the card shows by itself. */
  const allLine = () => (g.MosjesTrophies.owned(Save.me()).length > g.MosjesTrophies.ROOM ? '<b>Show all</b>' + knob('all', 'All trophies') : '');
  const countLine = () => '<p class="sc-count" aria-live="polite">' + count() + '</p>';

  const bar = (have, need) => '<span class="sc-prog"><i style="width:' + Math.min(100, need ? have / need * 100 : 0) + '%"></i></span>';

  /* The tiers and what each one asks. at = the tier in the cabinet, got = the highest one reached, says(tier, i) = its last line. */
  function tierBoxes(id, at, got, says) {
    const top = g.MosjesTrophyRules.top(id);
    return '<div class="sc-tiers' + (top > 3 ? ' four' : '') + '">' + A().TIERS.slice(0, top).map((t, i) => {
      const tier = i + 1, last = says(tier, i);
      return '<div class="sc-tier' + (at === tier ? ' on' : '') + '">' + A().svg(id, got >= tier ? tier : 0) + '<b>' + t + '</b><span>' + A().step(id, tier) + '</span>' + (last ? '<em>' + last + '</em>' : '') + '</div>';
    }).join('') + '</div>' + (A().shiny(id) ? '<p class="sc-hint">' + A().shiny(id) + '</p>' : '');
  }
  const about = (id, listed) => '<p class="sc-about">' + Shell.esc(A().about(id, listed)) + '</p>';

  /* What the next tier still asks: how far you are, and by name which cards, the ones you miss first. Collection lists only those. */
  function nextBox(me, id, tier) {
    const R = g.MosjesTrophyRules, p = R.progress(me, id, tier), one = id === 'toptier';
    const cards = one ? [] : (R.needs(me, id, tier) || []).filter((x) => id !== 'collection' || !x.have).sort((a, b) => a.have - b.have);
    return '<div class="sc-next"><div class="sc-to"><b>Next: ' + A().TIERS[tier - 1] + '</b>' + (one ? '' : '<span>' + A().count(id, p.have, p.need) + '</span>') + '</div>' +
      (one ? '' : bar(p.have, p.need)) + '<p>' + Shell.esc(A().ask(id, tier, p.need - p.have)) + '</p>' +
      (cards.length ? '<ul class="sc-needs" tabindex="0" aria-label="Cards">' + cards.map((x) => '<li class="sc-need' + (x.have ? ' got' : '') + '"><span>' + Shell.esc(A().cardName(x.cardId)) + '</span>' +
        (id === 'collection' ? '' : '<em>' + (x.have ? 'Got it' : 'Needed') + '</em>') + '</li>').join('') + '</ul>' : '') + '</div>';
  }

  async function trophy(id, redraw) {
    const me = Save.me(), v = g.MosjesTrophies.view(me).find((x) => x.id === id);
    const prices = g.MosjesSinks.flex.trophies.price, ready = v.reached > v.placed ? v.reached : 0;
    const top = g.MosjesTrophyRules.top(id);
    const got = Math.max(v.reached, v.placed);   // a tier under the placed one stays reached, also after you sell what earned it
    const tiers = tierBoxes(id, v.placed, got, (tier, i) => (v.placed === tier ? 'Yours' : got >= tier ? 'Reached' : price(prices[i])));
    const next = got + 1;
    const cost = ready ? prices[ready - 1] : 0, short = cost - me.coins;
    const html = about(id, next <= top) + tiers + (next <= top ? nextBox(me, id, next) : '') + (got < top ? '<p class="sc-hint">The coins put a reached tier in your cabinet.</p>' : '') +
      (ready ? '<p class="sc-ready">' + A().TIERS[ready - 1] + ' is ready.</p>' : '') +
      (ready && short > 0 ? '<p class="sc-short">You need ' + num(short) + ' more coins.</p>' : '') +
      (v.placed ? '<div class="sc-show"><b>Show on my card</b>' + knob(id, A().name(id)) + '</div>' + countLine() : '');
    const yes = await pop({ title: A().name(id), html, ok: ready && short <= 0 ? 'Put it in my cabinet · ' + num(cost) : '', onOpen: (el) => {
      el.addEventListener('click', (ev) => { if (ev.target.closest('[data-tr-on]')) flip(el, id); });
    } });
    if (!yes) return;
    let out = null;
    Save.changeMe((q) => { out = g.MosjesTrophies.place(q, id, ready); });
    if (out && g.UI) {
      if (out.error) g.UI.toast(out.error);
      else if (!isOn(Save.me(), id)) g.UI.toast('Turn it on in All trophies to show it on your card.');
    }
    redraw();
  }

  /* A friend's trophy: what it is for and which tier they have. No prices, nothing to switch. */
  const theirs = (id, tier) => pop({ title: A().name(id), html: about(id) + tierBoxes(id, tier, tier, (t) => (t === tier ? 'Theirs' : t < tier ? 'Reached' : '')) });
  /* De Gouden Mos somebody has. no = its number, 0 when that is not told (only No. 1 is, on a friend's). */
  const mosOf = (no) => pop({ title: 'De Gouden Mos', html: mosArt('big') + '<p>Costs ' + num(MOS().price) + ' coins and does nothing. Everyone sees it.</p>' +
    (no ? '<p class="sc-ready">No. ' + no + (no === 1 ? '. The first one ever bought.' : '') + '</p>' : '') });

  /* A row you can open, with its switch beside it once it is yours. */
  const line = (row, id, name) => (id ? '<div class="sc-line">' + row + knob(id, name) + '</div>' : row);

  function all(redraw) {
    const me = Save.me();
    const rows = g.MosjesTrophies.view(me).map((v) => {
      const ready = v.reached > v.placed, n = v.next;
      const says = ready ? A().TIERS[v.reached - 1] + ' is ready' : n ? A().toward(v.id, n.tier, n.have, n.need) : A().TIERS[g.MosjesTrophyRules.top(v.id) - 1] + ' is yours';
      return line('<button class="sc-row' + (ready ? ' ready' : '') + '" data-tr-row="' + v.id + '">' + A().svg(v.id, v.placed) +
        '<span><b>' + A().name(v.id) + '</b><small>' + says + '</small>' + (n ? bar(n.have, n.need) : '') + '</span></button>', v.placed && v.id, A().name(v.id));
    }).join('');
    const mine = Save.me().flex && Save.me().flex.mos;
    const mosRow = mine ? line('<button class="sc-row" data-tr-mine>' + mosArt() + '<span><b>De Gouden Mos</b><small>No. ' + (mine | 0) + '</small></span></button>', 'mos', 'De Gouden Mos') : '<button class="sc-row sc-mos" data-tr-mos aria-label="De Gouden Mos, ' + num(MOS().price) + ' coins">' + mosArt('ghost') +
      '<span><b>De Gouden Mos</b><small>' + price(MOS().price) + '</small></span></button>';
    pop({ title: 'All trophies', html: (g.MosjesTrophies.view(me).some((v) => v.placed) || mine ? '<div class="sc-head">' + countLine() + allLine() + '</div>' : '') + '<div class="sc-list">' + mosRow + rows + '</div>', onOpen: (el) => {
      el.classList.add('sc-all');
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-tr-row]'), on = ev.target.closest('[data-tr-on]');
        if (on) { flip(el, on.dataset.trOn); return; }
        if (b) trophy(b.dataset.trRow, redraw);
        else if (ev.target.closest('[data-tr-mine]')) mosOf(mine | 0);
        else if (ev.target.closest('[data-tr-mos]')) mos(redraw);   // one dialog at a time: this closes the list
      });
    } });
  }

  async function mos(redraw) {
    const key = MOS().key, sold = await g.MosjesNumberedStore.sold(key);
    const me = Save.me();
    if (!me || Shell.current() !== 'profile' || (me.flex && me.flex.mos)) return;
    const short = MOS().price - me.coins;
    const yes = await pop({ title: 'De Gouden Mos', ok: short <= 0 ? 'Buy De Gouden Mos' : '',
      html: mosArt('big') + '<p class="sc-big">' + price(MOS().price) + '</p><p>Does nothing. Everyone sees it.</p>' +
        (sold === 0 ? '<p class="sc-ready">You would be No. 1.</p>' : '') +
        (short > 0 ? '<p class="sc-short">You need ' + num(short) + ' more coins.</p>' : '') });
    if (!yes) return;
    const out = await g.MosjesNumberedStore.buy(key);
    if (g.UI) g.UI.toast(out.error || 'De Gouden Mos is yours.');
    if (Shell.current() === 'profile') redraw();
  }

  function mount(slot, redraw) {
    if (!slot || !g.MosjesTrophies || !A()) return;
    slot.innerHTML = own(Save.me());
    slot.onclick = (ev) => {
      ev.stopPropagation();
      const t = ev.target.closest('[data-tr]');
      if (ev.target.closest('[data-tr-top]')) mosOf(Save.me().flex.mos | 0);
      else if (t) trophy(t.dataset.tr, redraw);
    };
  }

  /* A friend's cabinet is outside data: only trophies that exist, tiers 1 to that trophy's top. Nothing placed = no cabinet. */
  function friend(slot, flex) {
    if (!slot || !slot.isConnected || !g.MosjesTrophyRules || !A()) return;
    const t = g.MosjesTrophies.fold((flex && flex.trophies) || {}), no = flex && Number.isInteger(flex.mos) && flex.mos > 0 ? flex.mos : 0;
    const cells = g.MosjesTrophyRules.ids().filter((id) => Number.isInteger(t[id]) && t[id] >= 1 && t[id] <= g.MosjesTrophyRules.top(id)).map((id) => cell(id, t[id]));
    slot.innerHTML = cells.length || no
      ? cabinet(no ? mosArt() + '<span>De Gouden Mos' + (no === 1 ? '<br>No. 1' : '') + '</span>' : '', cells, flex && (flex.banner || flex.mat)) : '';
    slot.onclick = (ev) => {
      const b = ev.target.closest('[data-tr]');
      ev.stopPropagation();
      if (ev.target.closest('[data-tr-top]')) mosOf(no === 1 ? 1 : 0);
      else if (b) theirs(b.dataset.tr, t[b.dataset.tr]);
    };
  }

  g.MosjesCabinetUI = { mount, friend, all };
})(window, window.Shell, window.MosjesSave);
