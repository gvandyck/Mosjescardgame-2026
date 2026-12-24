/* Bench v2: the Trofeeënkast on the Profile (design board 8): one sheet of glass over your playmat (24 Dec), De Gouden Mos
   first and the trophies 4 across; a tap shows the three tiers and puts it in your cabinet; "All trophies" shows how far you are. A pale shape
   with its price (reached, not paid) is yours only; friends see placed ones. Rules: js/app/trophy-cabinet.js, numbered.js.
   MosjesCabinetUI.mount(slot, redraw) on your Profile; MosjesCabinetUI.friend(slot, flex) on a friend's. */
(function (g, Shell, Save) {
  'use strict';
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const A = () => g.MosjesTrophyArt;
  const coin = () => g.MosjesHead.coinIcon;
  const price = (n) => '<span class="sc-price">' + coin() + num(n) + '</span>';
  const MOS = () => g.MosjesSinks.flex.mos;
  const mosArt = (cls) => '<span class="cab-mos ' + (cls || '') + '" aria-hidden="true"><i></i><b></b></span>';

  /* ---------- the cabinet ---------- */
  const cell = (id, tier, extra, tap) => {
    const inner = A().svg(id, tier) + '<span>' + A().name(id) + '</span>' + (extra || '');
    const cls = 'cab-cell' + (tier ? '' : ' ghost');
    return tap ? '<button class="' + cls + '" data-tr="' + id + '">' + inner + '</button>' : '<div class="' + cls + '">' + inner + '</div>';
  };
  /* Full rows of 4, so the cabinet is always tidy. */
  const grid = (cells) => '<div class="cab-grid">' + cells.join('') +
    '<span class="cab-cell empty" aria-hidden="true"></span>'.repeat(cells.length ? (4 - cells.length % 4) % 4 : 4) + '</div>';
  /* mat = the banner of whose cabinet it is (a playmat), blurred behind the glass. An id only ever picks from our own list (MosjesPics.art). */
  function glow(mat) {
    const src = g.MosjesPics && g.MosjesPics.art(mat);
    return '<i class="cab-glow" aria-hidden="true"' + (src ? ' style="background-image:url(\'' + encodeURI(src) + '\')"' : '') + '></i>';
  }
  /* Nothing in it yet: no cabinet, only its title and "All trophies". */
  const cabinet = (top, cells, mat) => (cells.length || top ? '<div class="cab-wrap"><section class="cab" aria-label="Trophy cabinet">' + glow(mat) +
    (top ? '<div class="cab-top">' + top + '</div>' : '') + grid(cells) + '</section></div>' : '');

  /* On your own Profile card there is room for 8 (Gandalf, 24 Dec 2026): the highest tiers, then the ones ready to place, in their
     usual order. The rest is behind "All trophies", which sits under De Gouden Mos, or takes the last spot without it. */
  const ROOM = 8;
  function best(list, room) {
    const keep = new Set(list.slice().sort((a, b) => b.placed - a.placed).slice(0, room));
    return list.filter((v) => keep.has(v));
  }
  function own(me) {
    const mos = me.flex && me.flex.mos;
    const hid = !!(mos && g.MosjesTrophies.mosHidden(me)), show = mos && !hid;
    const have = g.MosjesTrophies.view(me).filter((v) => v.placed || v.reached);
    if (!show && !have.length) return '<div class="pf-show-hd"><small>Trophy cabinet</small><button class="btn pf-choose" data-tr-all>All trophies</button></div>';
    const cells = best(have, show ? ROOM : ROOM - 1)
      .map((v) => cell(v.id, v.placed, v.placed ? '' : '<small>' + price(g.MosjesSinks.flex.trophies.price[v.reached - 1]) + '</small>', true));
    // Not owned: no slot at all; you buy it from All trophies (Gandalf, 20 Dec: "remove the gouden mos when you dont have it").
    // Show / hide De Gouden Mos is a setting in your top-bar menu (js/app/me-menu.js, Gandalf 19 Dec: "all options in the menu").
    if (!show) cells.push('<button class="cab-cell cab-all" data-tr-all>All trophies</button>');
    const top = !show ? '' : mosArt() + '<span>De Gouden Mos' + ((mos | 0) === 1 ? '<br>No. 1' : '') + '</span><button class="cab-all" data-tr-all>All trophies</button>';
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
  const bar = (have, need) => '<span class="sc-prog"><i style="width:' + Math.min(100, need ? have / need * 100 : 0) + '%"></i></span>';

  async function trophy(id, redraw) {
    const me = Save.me(), v = g.MosjesTrophies.view(me).find((x) => x.id === id);
    const prices = g.MosjesSinks.flex.trophies.price, ready = v.reached > v.placed ? v.reached : 0;
    const top = g.MosjesTrophyRules.top(id);
    const tiers = '<div class="sc-tiers' + (top > 3 ? ' four' : '') + '">' + A().TIERS.slice(0, top).map((t, i) => {
      const tier = i + 1, has = v.placed === tier, got = Math.max(v.reached, v.placed) >= tier;   // a tier under the placed one stays reached, also after you sell what earned it
      return '<div class="sc-tier' + (has ? ' on' : '') + '">' + A().svg(id, got ? tier : 0) + '<b>' + t + '</b><span>' + A().step(id, tier) + '</span>' +
        '<em>' + (has ? 'In cabinet' : got ? 'Reached' : price(prices[i])) + '</em></div>';
    }).join('') + '</div>';
    const next = Math.max(v.reached, v.placed) + 1;
    const p = next <= top ? g.MosjesTrophyRules.progress(me, id, next) : null;
    const cost = ready ? prices[ready - 1] : 0, short = cost - me.coins;
    const html = '<p class="sc-about">' + A().about(id) + '</p>' + tiers +
      (ready ? '<p class="sc-ready">' + A().TIERS[ready - 1] + ' is ready.</p>' : '') +
      (ready && short > 0 ? '<p class="sc-short">You need ' + num(short) + ' more coins.</p>' : '') +
      (p ? '<div class="sc-next"><span>Next: ' + A().TIERS[next - 1] + ' · ' + A().count(id, p.have, p.need) + '</span>' + bar(p.have, p.need) + '</div>' : '');
    const yes = await pop({ title: A().name(id), html, ok: ready && short <= 0 ? 'Put it in my cabinet · ' + num(cost) : '' });
    if (!yes) return;
    let out = null;
    Save.changeMe((q) => { out = g.MosjesTrophies.place(q, id, ready); });
    if (out && out.error && g.UI) g.UI.toast(out.error);
    redraw();
  }

  function all(redraw) {
    const me = Save.me();
    const rows = g.MosjesTrophies.view(me).map((v) => {
      const ready = v.reached > v.placed, n = v.next;
      const line = ready ? A().TIERS[v.reached - 1] + ' is ready' : n ? A().count(v.id, n.have, n.need) + ' for ' + A().TIERS[n.tier - 1] : A().TIERS[g.MosjesTrophyRules.top(v.id) - 1] + ' in your cabinet';
      return '<button class="sc-row' + (ready ? ' ready' : '') + '" data-tr-row="' + v.id + '">' + A().svg(v.id, v.placed) +
        '<span><b>' + A().name(v.id) + '</b><small>' + line + '</small>' + (n ? bar(n.have, n.need) : '') + '</span></button>';
    }).join('');
    const mine = Save.me().flex && Save.me().flex.mos;
    const mosRow = mine ? '' : '<button class="sc-row sc-mos" data-tr-mos aria-label="De Gouden Mos, ' + num(MOS().price) + ' coins">' + mosArt('ghost') +
      '<span><b>De Gouden Mos</b><small>' + price(MOS().price) + '</small></span></button>';
    pop({ title: 'All trophies', html: '<div class="sc-list">' + mosRow + rows + '</div>', onOpen: (el) => {
      el.querySelector('.sc-list').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-tr-row]');
        if (b) trophy(b.dataset.trRow, redraw);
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
      if (t) { trophy(t.dataset.tr, redraw); return; }
      if (ev.target.closest('[data-tr-all]')) { all(redraw); return; }
      if (ev.target.closest('[data-tr-mos]')) mos(redraw);
    };
  }

  /* A friend's cabinet is outside data: only trophies that exist, tiers 1 to that trophy's top. Nothing placed = no cabinet. */
  function friend(slot, flex) {
    if (!slot || !slot.isConnected || !g.MosjesTrophyRules || !A()) return;
    const t = g.MosjesTrophies.fold((flex && flex.trophies) || {}), no = flex && Number.isInteger(flex.mos) && flex.mos > 0 ? flex.mos : 0;
    const cells = g.MosjesTrophyRules.ids().filter((id) => Number.isInteger(t[id]) && t[id] >= 1 && t[id] <= g.MosjesTrophyRules.top(id)).map((id) => cell(id, t[id], '', false));
    slot.innerHTML = cells.length || no
      ? cabinet(no ? mosArt() + '<span>De Gouden Mos' + (no === 1 ? '<br>No. 1' : '') + '</span>' : '', cells, flex && (flex.banner || flex.mat)) : '';
  }

  g.MosjesCabinetUI = { mount, friend };
})(window, window.Shell, window.MosjesSave);
