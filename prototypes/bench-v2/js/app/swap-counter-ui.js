/* Bench v2: the counter offer screen, #swap-counter (Gandalf, 21 Dec 2026: "his Gandoe 8020 for 3 slabs of mine + money").
   One screen for both sides of the back and forth:
   - MosjesSwapCounterUI.owner(post, offer): you put the slab up; pick which of their slabs you want (what they offered and
     the rest of their vault), then the coins either way. Nothing moves until they say yes.
   - MosjesSwapCounterUI.from(offer): you made the offer; change it (your vault plus what you offered now), then the coins.
   Raw cards in the offer show as one group: keep them in, or tap to leave them out. The moves: MarketService.swapCounter /
   swapReoffer (js/market/swap-local.js, swap-fire.js); the rules: js/market/swap-counter.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const UI = () => global.MosjesSwapUI;
  const U = () => global.MosjesMarketUI;
  const W = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  let st = null;

  /* The slabs to pick from: [{ s, held, no, up }]. Held ones first. up: a slab that is up (21 Dec: it can go in too; a yes
     takes it off its own post). Online the offer's vault lists the offerer's, marked up: <postId>. */
  function choices() {
    const o = st.offer, now = M().now();
    const held = (o.slabs || []).map((s) => ({ s, held: true, no: null })).concat(W().postSlabs(o).map((s) => ({ s, held: true, no: null, up: true })));
    const ids = held.map((x) => x.s.id);
    const mineUp = (st.mine || []).filter((x) => x.slab && ids.indexOf(x.slab.id) < 0).map((x) => ({ s: x.slab, held: false, no: null, up: true }));
    const rest = st.side === 'owner' ? (o.vault || []).filter((s) => ids.indexOf(s.id) < 0).map((s) => ({ s, held: false, no: null, up: !!s.up }))
      : mineUp.concat((Save.me().slabs || []).filter((s) => ids.indexOf(s.id) < 0).map((s) => ({ s, held: false, no: W().why(s, now) }))
        .sort((a, b) => !!a.no - !!b.no || (b.s.at || 0) - (a.s.at || 0)));
    return held.concat(rest);
  }
  const count = () => st.ids.length + (st.cards ? (st.offer.cards || []).length : 0);
  const most = () => W().cfg().maxSlabs;
  function tile(x) {
    const on = st.ids.indexOf(x.s.id) >= 0, why = [x.no || (x.held ? (st.side === 'owner' ? 'In their offer' : 'In your offer') : ''), x.up ? 'Up for trade' : ''].filter(Boolean).join(' · ');
    return '<button class="tr-pk' + (on ? ' on' : '') + (x.no ? ' dim' : '') + '" data-slab="' + esc(x.s.id) + '" aria-pressed="' + on + '"' + (x.no ? ' aria-disabled="true"' : '') +
      ' aria-label="' + esc(U().cardName(x.s.cardId) + ', grade ' + x.s.grade + (why ? ', ' + why : '')) + '">' + UI().slab(x.s, 'var(--tr-pk)') +
      '<span class="sw-n">' + esc(U().cardName(x.s.cardId)) + '</span><small class="sw-why">' + esc(U().gradeText(x.s.grade, x.s.finish || 'normal') + (why ? ' · ' + why : '')) + '</small></button>';
  }
  function cardTiles() {
    return (st.offer.cards || []).map((c) => '<button class="tr-pk sw-pk-raw' + (st.cards ? ' on' : '') + '" data-cards aria-pressed="' + st.cards + '" aria-label="' +
      esc(U().cardName(c.cardId) + ', raw card, ' + (st.cards ? 'in' : 'left out')) + '">' + UI().slab(c, 'var(--tr-pk)') + (st.cards ? '<b class="sw-count">✓</b>' : '') +
      '<span class="sw-n">' + esc(U().cardName(c.cardId)) + '</span><small class="sw-why">' + esc(UI().grade(c)) + '</small></button>').join('');
  }
  /* What the picks are worth next to the slab up, with the coins as they stand (js/app/swap-worth.js). */
  function worth() {
    const o = st.offer, V = global.MosjesSwapWorth, owner = st.side === 'owner';
    const picks = st.ids.map((id) => choices().find((x) => x.s.id === id)).filter(Boolean).map((x) => x.s).concat(st.cards ? (o.cards || []) : []);
    const picked = V.sum(picks, W().coinsOf(o)), up = V.sum([W().thing(st.post)], W().coinsOf(st.post) + K().topUpOf(o));
    return owner ? V.line(up, picked) : V.line(picked, up);
  }
  function render(el) {
    if (!st) return Shell.go('market-swap');
    st.el = el;
    const o = st.offer, up = W().thing(st.post), n = count();
    const target = '<div class="glass sw-for sw-target">' + UI().slab(up, 'var(--sw-thumb)') + '<p><span class="sw-k">' +
      esc(st.side === 'owner' ? 'For your' : o.ownerName + '’s') + '</span>' + UI().words(up) + global.MosjesSwapCoins.tag(W().coinsOf(st.post)) + '</p></div>';
    const intro = st.side === 'owner' ? 'Pick what you want from ' + o.fromName + '.' : 'Change your offer.';
    el.innerHTML = '<div class="shell-page market-page swap-page">' + global.MosjesHead.bar({ title: 'Counter offer', back: 'market-swap', cls: 'slab-bar mk-bar', coins: Save.me().coins }) +
      (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') + target + '<p class="sw-want">' + esc(intro) + '</p>' +
      '<div class="tr-vault">' + cardTiles() + choices().map(tile).join('') + '</div>' +
      '<div class="glass tr-foot">' + worth() + '<button class="btn primary big" data-go-counter' + (n && !st.busy ? '' : ' disabled') + '>' +
      (st.busy ? 'One moment…' : n ? 'Ask for ' + (n === 1 ? 'this' : 'these ' + n) : 'Pick 1 to ' + most()) + '</button></div></div>';
    el.onclick = (ev) => click(el, ev);
  }
  function redraw(el, sel) {
    const y = global.scrollY;
    render(el);
    global.scrollTo(0, y);
    const again = sel && el.querySelector(sel);
    if (again) again.focus({ preventScroll: true });
  }
  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || !st || st.busy) return;
    if (b.hasAttribute('data-cards')) { st.cards = !st.cards; return redraw(el, '[data-cards]'); }
    if (b.dataset.slab) {
      if (b.hasAttribute('aria-disabled')) return;
      const id = b.dataset.slab, at = st.ids.indexOf(id);
      if (at >= 0) st.ids.splice(at, 1);
      else if (count() >= most()) st.msg = 'At most ' + most() + ' things in one swap.';
      else { st.ids.push(id); st.msg = ''; }
      return redraw(el, '[data-slab="' + id + '"]');
    }
    if (!b.hasAttribute('data-go-counter')) return;
    const o = st.offer, owner = st.side === 'owner', them = owner ? o.fromName : o.ownerName;
    const names = st.ids.map((id) => choices().find((x) => x.s.id === id)).filter(Boolean).map((x) => UI().named(x.s))
      .concat(st.cards ? (o.cards || []).map(UI().named) : []);
    const c = await global.MosjesSwapCoins.both({ title: 'Send this counter to ' + them + '?', ok: 'Send counter', have: Save.me().coins || 0, them,
      mine: owner ? K().topUpOf(o) : W().coinsOf(o), theirs: owner ? W().coinsOf(o) : K().topUpOf(o),
      html: '<p>' + (owner ? 'You ask for: ' : 'You offer: ') + esc(names.join(', ')) + '.</p>' });
    if (!c || !st) return;
    st.busy = true;
    render(el);
    const r = owner ? await M().swapCounter(o.id, { slabs: st.ids.slice(), cards: st.cards, coins: c.theirs, topUp: c.mine })
      : await M().swapReoffer(o.id, st.ids.slice(), c.mine, c.theirs, st.cards, false);
    if (!st) return;
    if (r.error) { st.busy = false; st.msg = r.error; return render(el); }
    X().say('Counter sent to ' + them + '.');
    Shell.go('market-swap');
  }
  const open = (side, post, offer, mine) => {
    st = { side, post, offer, ids: (offer.slabs || []).concat(W().postSlabs(offer)).map((s) => s.id), cards: !!(offer.cards || []).length, busy: false, msg: '', mine: side === 'from' ? mine || [] : [] };
    Shell.go('swap-counter');
  };
  Shell.route('swap-counter', { render, needsPlayer: true, leave() { st = null; } });
  global.MosjesSwapCounterUI = { owner: (post, offer) => open('owner', post, offer), from: (offer, mine) => offer.target && open('from', offer.target, offer, mine) };
})(window, window.Shell, window.MosjesSave);
