/* Bench v2: the Slab Vault's Select bar actions (Gandalf, 19 Dec 2026). Picking: js/app/vault-pick.js; the queue:
   js/app/vault-sell-run.js. One confirm step (the shared dialog, js/app/confirm.js):
   - Sell to the shop: every picked slab with what the shop pays now (MarketService.quote, the one Sell price), the total.
   - List on the Market: every picked slab with a price field, filled in with its suggested price (the same as listing one
     slab: today's price, at least 1 coin, at most the slab's highest price); each can be changed before the yes. A listing
     stays until it is cancelled or bought.
   MosjesVaultSellUI.handle(el, target, redraw) → true when the tap was the Select bar's or a tick. */
(function (global) {
  'use strict';
  const K = () => global.MosjesVaultPick, M = () => global.MarketService, CFG = () => global.MosjesMarketConfig;
  const Save = () => global.MosjesSave;
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => global.MosjesMarketUI.num(n);
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const FIN = { holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const label = (s) => esc(global.MosjesMarketUI.cardName(s.cardId)) + '<small>' + (FIN[s.finish] ? FIN[s.finish] + ' · ' : '') + 'grade ' + esc(s.grade) + '</small>';
  const lowest = () => CFG().minListPrice;
  const lowText = () => 'The lowest price is ' + lowest() + (lowest() === 1 ? ' coin.' : ' coins.');

  /* Today's quote for every picked slab (from the Market the game already holds: no extra reads per slab). */
  async function quotes(list) {
    const qs = await Promise.all(list.map((s) => M().quote(s.id)));
    const bad = qs.find((q) => q.error);
    return bad ? { error: bad.error } : { qs };
  }
  const showcase = (list) => { const f = (Save().me().slabVault || {}).featured; return list.some((s) => s.id === f); };

  async function shop(list) {
    const q = await quotes(list);
    if (q.error) return { error: q.error };
    const total = q.qs.reduce((a, x) => a + x.sell, 0);
    const yes = await global.MosjesConfirm.open({ title: 'Sell ' + plural(list.length, 'slab', 'slabs') + ' to the shop?', ok: 'Sell for ' + num(total) + ' coins',
      onOpen: (el) => el.classList.add('vs-pop'),
      html: '<ul class="vs-list">' + list.map((s, i) => '<li><span class="vl-name">' + label(s) + '</span><b class="vl-coins">' + num(q.qs[i].sell) + '</b></li>').join('') + '</ul>' +
        '<p class="vs-total" data-coins="' + total + '">You get <b>' + num(total) + ' coins</b> right away. The slabs leave your vault.</p>' +
        (showcase(list) ? '<p class="bulk-note">Your showcase slab is one of them.</p>' : '') });
    return yes ? { items: list.map((s) => ({ id: s.id })) } : null;
  }

  async function market(list) {
    const q = await quotes(list);
    if (q.error) return { error: q.error };
    const price = {};
    list.forEach((s, i) => { price[s.id] = Math.max(lowest(), q.qs[i].live); });
    const most = (i) => q.qs[i].maxList;
    const check = (el) => {
      let ok = true;
      list.forEach((s, i) => {
        const n = Math.floor(+price[s.id]), bad = !(n >= lowest()) ? lowText() : n > most(i) ? 'The highest price for this slab is ' + num(most(i)) + ' coins.' : '';
        const out = el.querySelector('[data-vs-why="' + s.id + '"]');
        out.textContent = bad; out.hidden = !bad;
        if (bad) ok = false;
      });
      const sum = list.reduce((a, s) => a + (Math.floor(+price[s.id]) || 0), 0);
      el.querySelector('.vs-total b').textContent = num(sum) + ' coins';
      el.querySelector('[data-c=yes]').disabled = !ok;
    };
    const yes = await global.MosjesConfirm.open({ title: 'List ' + plural(list.length, 'slab', 'slabs') + ' on the Market?', ok: 'List ' + plural(list.length, 'slab', 'slabs'),
      onOpen: (el) => {
        el.classList.add('vs-pop');
        el.addEventListener('input', (ev) => { const id = ev.target.dataset.vsPrice; if (id) { price[id] = ev.target.value; check(el); } });
        check(el);
      },
      html: '<ul class="vs-list vs-prices">' + list.map((s, i) => '<li><label class="vl-name" for="vsp-' + esc(s.id) + '">' + label(s) + '</label>' +
        '<input id="vsp-' + esc(s.id) + '" type="number" inputmode="numeric" min="' + lowest() + '" max="' + most(i) + '" step="1" value="' + price[s.id] + '" data-vs-price="' + esc(s.id) + '" aria-label="Price for ' + esc(global.MosjesMarketUI.cardName(s.cardId)) + '">' +
        '<p class="vl-why" data-vs-why="' + esc(s.id) + '" hidden></p></li>').join('') + '</ul>' +
        '<p class="vs-total">Together <b></b> when every slab is bought. Cancel any time, no fee.</p>' +
        '<p class="bulk-note">They stay in your vault with a For sale tag until someone buys them or you cancel.</p>' });
    return yes ? { items: list.map((s) => ({ id: s.id, price: Math.floor(+price[s.id]) })) } : null;
  }

  async function act(el, kind, redraw) {
    const list = K().ticked(Save().me());
    if (!list.length || global.MosjesVaultSellRun.busy()) return;
    el.querySelectorAll('.vs-bar [data-vs]').forEach((b) => { b.disabled = true; });
    const ask = await (kind === 'shop' ? shop(list) : market(list));
    if (!ask || ask.error) { if (ask) K().say(esc(ask.error)); redraw(); return; }
    const r = await global.MosjesVaultSellRun.run(kind, ask.items);
    K().off();
    K().say(global.MosjesVaultSellRun.text(r));
    if (kind === 'shop' && r.coins && global.MosjesSfx) global.MosjesSfx.cash();   // js/app/sfx.js
    redraw();
  }

  function handle(el, t, redraw, shelf) {
    const d = t.closest('[data-do="select"]');
    if (d) { K().toggle(); shelf(); const b = el.querySelector('[data-do="select"]'); if (b) b.focus({ preventScroll: true });
      /* Phone: bring the slabs up, so the bar sits above the menu from the first tap (it can't rise above "Your slabs"). */
      const sh = el.querySelector('.slab-shelf');
      if (K().on() && sh && global.matchMedia('(max-width: 1099px)').matches) sh.scrollIntoView({ block: 'start' });
      return true; }
    if (!K().on()) return false;
    const v = t.closest('[data-vs]');
    if (v) {
      const what = v.dataset.vs;
      if (what === 'all') { K().all(Save().me()); shelf(); }
      if (what === 'clear') { K().clear(); shelf(); }
      if (what === 'shop' || what === 'market') act(el, what, redraw);
      return true;
    }
    const tile = t.closest('[data-tick]');
    if (tile && K().tap(Save().me(), tile.dataset.tick)) {
      tile.setAttribute('aria-pressed', String(!(tile.getAttribute('aria-pressed') === 'true')));
      const bar = el.querySelector('.vs-bar');
      if (bar) bar.innerHTML = K().barIn(Save().me());
      return true;
    }
    return !!t.closest('[data-tick-no]');
  }

  global.MosjesVaultSellUI = { handle };
})(window);
