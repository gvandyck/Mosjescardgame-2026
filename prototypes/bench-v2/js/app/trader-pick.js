/* Bench v2: handing slabs to the Weekend Trader, #trader-pick: pick (only slabs that fit, with their No. and
   what they sell for; the slab opens big, the row under it picks) →
   "Sure?" (you lose them) → the Traded Slab. Rules: js/app/ruil.js. MosjesTraderPick.open(slot). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const S = () => global.MosjesSlabs;
  const T = () => global.MosjesTrader;
  const FRESH = () => ({ slot: null, step: 'pick', ids: [], r: null, values: {}, made: null, msg: '', busy: false });
  let st = FRESH();

  const TOOLS = () => global.MosjesSlabTools;   // the Vault's search, sort and filters (Gandalf, 30 Dec 2026)
  const total = () => st.ids.reduce((a, id) => a + (st.values[id] || 0), 0);
  const slabsOf = (p, ids) => ids.map((id) => p.slabs.find((s) => s.id === id)).filter(Boolean);
  const these = (n) => (n === 1 ? 'this slab' : 'these ' + esc(n));

  function pickView(p, fitting) {
    const r = st.r, sum = total(), short = r.upTo ? (st.ids.length ? 0 : 1) : r.count - st.ids.length;
    const why = short > 0 ? (r.upTo ? 'Pick your slabs' : 'Pick ' + short + (st.ids.length ? ' more' : '')) : sum < r.minValue ? 'Not enough yet' : '';
    return (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') +
      TOOLS().bar(fitting) + '<div class="tr-vault">' + TOOLS().list(fitting).map((s) => {
        const on = st.ids.indexOf(s.id) >= 0;
        const no = global.MosjesToppers.text(s), name = global.MosjesMarketUI.cardName(s.cardId) + ', grade ' + s.grade + (no ? ', No. ' + no : '');
        return '<div class="tr-pk two' + (on ? ' on' : '') + '" data-tile="' + esc(s.id) + '"><button class="tr-look" data-look-slab="' + esc(s.id) + '" aria-label="' + esc('Look closer: ' + name) + '">' +
          S().slab(s, { width: 'var(--tr-pk)' }) + '</button>' +
          '<button class="tr-tick" data-slab="' + esc(s.id) + '" aria-pressed="' + on + '" aria-label="' + esc('Pick ' + name + ', sells for ' + st.values[s.id]) + '">' +
          '<i aria-hidden="true">' + (on ? '✓' : '') + '</i>' + T().noTag(s) + '<span>' + T().num(st.values[s.id]) + '</span></button></div>';
      }).join('') + '</div>' +
      '<div class="glass tr-foot"><div class="tr-total"><span>' + (r.count === 1 && !r.upTo ? 'It sells for' : 'Together they sell for') +
      '</span><b data-total>' + T().num(sum) + '</b></div>' +
      '<button class="btn primary big" data-next' + (why ? ' disabled' : '') + '>' + (why || 'Trade ' + these(r.upTo ? st.ids.length : r.count)) + '</button></div>';
  }

  function sureView(p) {
    const mine = slabsOf(p, st.ids), one = mine.length === 1;
    const shown = (global.MosjesProfile ? global.MosjesProfile.chosen(p) : []).map((x) => x.s.id);
    const extra = [];
    if (mine.some((s) => shown.indexOf(s.id) >= 0)) extra.push(one ? 'It is on your profile.' : 'One of them is on your profile.');
    if (mine.some((s) => s.signedBy)) extra.push(one ? 'It is signed.' : 'One of them is signed.');
    return '<div class="tr-mid"><div class="tr-given">' + mine.map((s) => S().slab(s, { width: 'var(--tr-given)' })).join('') + '</div>' +
      '<p class="tr-warn">' + (one ? 'You lose this slab. He puts it on the Market next week.' : 'You lose these ' + mine.length + ' slabs. He puts them on the Market next week.') +
      (extra.length ? ' ' + extra.join(' ') : '') + '</p>' +
      '<button class="btn primary big" data-give' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? 'Handing over…' : 'Hand ' + (one ? 'it' : 'them') + ' over') + '</button>' +
      '<button class="btn big" data-keep' + (st.busy ? ' disabled' : '') + '>Keep my ' + (one ? 'slab' : 'slabs') + '</button></div>';
  }

  function doneView() {
    const s = st.made;
    return '<div class="tr-mid"><span class="tr-kicker">Yours</span><div class="tr-won">' + S().slab(s, { width: 'var(--tr-big)', holo: true }) + '</div>' +
      '<p class="tr-note">' + esc(global.MosjesMarketUI.cardName(s.cardId)) + ' · Wavey 10 · signed Obby House</p>' +
      '<button class="btn primary big" data-see>See it in your Vault</button></div>';
  }

  async function render(el) {
    const title = () => (st.step === 'sure' ? 'Sure?' : st.step === 'done' ? 'Traded' : 'Pick ' + (st.r.upTo ? 'your slabs' : st.r.count === 1 ? 'a slab' : st.r.count + ' slabs'));
    if (!st.r) {
      el.innerHTML = T().page('Daggoe Van Obby', 'trader', '<p class="mk-loading">Loading…</p>');
      const v = await M().ruilVisit();
      if (Shell.current() !== 'trader-pick') return;
      const slot = !v.error && v.open ? (st.slot != null ? st.slot : v.requests.findIndex((_, i) => v.done.indexOf(i) < 0)) : -1;
      if (slot < 0 || !v.requests[slot] || v.done.indexOf(slot) >= 0) return Shell.showNow('trader');   // replaces: Back never loops
      st.slot = slot;
      st.r = v.requests[slot];
    }
    const p = Save.me();
    const fitting = p.slabs.filter((s) => global.MosjesRuil.fits(s, st.r));
    const unpriced = fitting.filter((s) => st.values[s.id] == null);
    if (st.step === 'pick' && unpriced.length) {
      const quotes = await Promise.all(unpriced.map((s) => M().quote(s.id)));
      if (Shell.current() !== 'trader-pick') return;
      unpriced.forEach((s, i) => { st.values[s.id] = quotes[i].full || quotes[i].sell || 0; });
    }
    st.ids = st.ids.filter((id) => st.step === 'done' || fitting.some((s) => s.id === id));
    fitting.sort((a, b) => st.values[a.id] - st.values[b.id]);   // the cheapest first: what you would rather lose
    el.innerHTML = T().page(title(), 'trader', st.step === 'sure' ? sureView(p) : st.step === 'done' ? doneView() : pickView(p, fitting));
    el.onclick = (ev) => click(el, ev);
    TOOLS().search.listen(el, () => { const back = TOOLS().search.hold(el); render(el).then(back); });
    if (st.step === 'sure') T().arm(el, '[data-give], [data-keep]');
  }

  async function toggle(el, id) {
    const at = st.ids.indexOf(id);
    if (at >= 0) st.ids.splice(at, 1);
    else { st.ids.push(id); if (st.ids.length > st.r.count) st.ids.shift(); }   // full: the first pick makes room
    st.msg = '';
    await render(el);
    const again = el.querySelector('[data-slab="' + id + '"]');
    if (again) again.focus({ preventScroll: true });
  }
  /* The slab itself opens big (Gandalf, 25 Dec), with the same pick in the pop-up. */
  function look(el, id) {
    const s = Save.me().slabs.find((x) => x.id === id);
    if (s) global.MosjesMarketLook.open(s, { title: 'Your slab', worth: st.values[id],
      action: { label: st.ids.indexOf(id) >= 0 ? 'Take it out' : 'Pick this slab', run: () => toggle(el, id) } });
  }

  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || st.busy) return;
    if (TOOLS().tap(b)) { const y = global.scrollY; await render(el); global.scrollTo(0, y); return; }
    if (b.dataset.lookSlab) return look(el, b.dataset.lookSlab);
    if (b.dataset.slab) return toggle(el, b.dataset.slab);
    /* "Sure?" opens at the top, whole; keeping your slabs goes back to where you were. */
    if (b.hasAttribute('data-next')) { st.step = 'sure'; st.at = global.scrollY; await render(el); return global.scrollTo(0, 0); }
    if (b.hasAttribute('data-keep')) { st.step = 'pick'; await render(el); return global.scrollTo(0, st.at || 0); }
    if (b.hasAttribute('data-see')) return S().open(st.made.id);
    if (!b.hasAttribute('data-give')) return;
    st.busy = true;
    render(el);
    const out = await M().ruilTrade(st.slot, st.ids);
    const now = out.error ? await M().ruilVisit() : null;   // he may have left meanwhile
    st.busy = false;
    if (now && !now.error && !now.open) { st = FRESH(); if (Shell.current() === 'trader-pick') Shell.showNow('trader'); return; }
    if (out.error) { st.step = 'pick'; st.msg = out.error; st.values = {}; } else { st.step = 'done'; st.made = out.slab; }
    if (Shell.current() === 'trader-pick') { await render(el); global.scrollTo(0, 0); }
  }

  Shell.route('trader-pick', { render, needsPlayer: true, leave() { if (!st.busy) st = FRESH(); } });
  global.MosjesTraderPick = {
    open(slot) { TOOLS().reset(); st = FRESH(); st.slot = slot; Shell.go('trader-pick'); }
  };
})(window, window.Shell, window.MosjesSave);
