/* Bench v2: the counter offer screen, #swap-counter (Gandalf, 21 Dec 2026: "his Gandoe 8020 for 3 slabs of mine + money";
   later that day: "pick from my collection AND theirs"). One screen for both sides of the back and forth, two tabs:
   - You give / You get. The slab that is up is always on the owner's side; next to it the owner may give more of their own
     slabs (offer.more / ask.more). The offerer's side: what they offered plus the rest of their vault.
   - MosjesSwapCounterUI.owner(post, offer): you put the slab up. Nothing moves until they say yes.
   - MosjesSwapCounterUI.from(offer): you made the offer; change it, both sides.
   Raw cards in the offer show as one group: keep them in, or tap to leave them out. Then the coins either way. The moves:
   MarketService.swapCounter / swapReoffer (js/market/swap-local.js, swap-fire.js); the rules: js/market/swap-counter.js. */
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

  const owner = () => st.role === 'owner';
  /* The offerer's slabs to pick from: [{ s, held, no, up }]. Held ones first. up: a slab of the offerer's that is up (21 Dec:
     it can go in too; a yes takes it off its own post). The offer's vault lists those first, marked up: <postId>. */
  /* Sort (Gandalf, 21 Dec: "sorting buttons for the trade offer tabs, both of them"): the Vault's chips. Slabs you can't
     swap now stay last. */
  const CS = () => global.MosjesCollSort;
  function ord(xs) {
    const by = new Map(xs.map((x) => [x.s, x]));
    const list = CS().orderSlabs(xs.map((x) => x.s), st.sort.key, st.sort.turned).map((s) => by.get(s));
    return list.filter((x) => !x.no).concat(list.filter((x) => x.no));
  }
  function offered() {
    const o = st.offer, now = M().now();
    const held = (o.slabs || []).map((s) => ({ s, held: true, no: null })).concat(W().postSlabs(o).map((s) => ({ s, held: true, no: null, up: true })));
    const ids = held.map((x) => x.s.id);
    const mineUp = (st.mine || []).filter((x) => x.slab && ids.indexOf(x.slab.id) < 0).map((x) => ({ s: x.slab, held: false, no: null, up: true }));
    const rest = owner() ? (o.vault || []).filter((s) => ids.indexOf(s.id) < 0).map((s) => ({ s, held: false, no: null, up: !!s.up }))
      : mineUp.concat((Save.me().slabs || []).filter((s) => ids.indexOf(s.id) < 0).map((s) => ({ s, held: false, no: W().why(s, now) }))
        .sort((a, b) => !!a.no - !!b.no || (b.s.at || 0) - (a.s.at || 0)));
    return held.concat(ord(rest));
  }
  /* The owner's other slabs, to go on top of the post: your own (owner), or the ones they showed (offerer). */
  function extras() {
    const now = M().now(), up = W().thing(st.post), upId = up && up.id;
    const list = owner() ? (Save.me().slabs || []).map((s) => ({ s, no: W().why(s, now) })).sort((a, b) => !!a.no - !!b.no || (b.s.at || 0) - (a.s.at || 0))
      : K().ownerVault(st.offer, st.post).filter((s) => global.MosjesClean.slab(s)).map((s) => ({ s, no: null }));
    return ord(list.filter((x) => x.s.id !== upId || owner()));
  }
  const count = () => st.ids.length + (st.cards ? (st.offer.cards || []).length : 0);
  const most = () => W().cfg().maxSlabs;
  const giveTab = () => (owner() ? 'more' : 'offered');   // which list is "You give"
  function tile(x, kind) {
    const list = kind === 'more' ? st.more : st.ids, on = list.indexOf(x.s.id) >= 0;
    const why = [x.no || (x.held ? (owner() ? 'In their offer' : 'In your offer') : ''), x.up ? 'Up for trade' : ''].filter(Boolean).join(' · ');
    return '<button class="tr-pk' + (on ? ' on' : '') + (x.no ? ' dim' : '') + '" data-' + (kind === 'more' ? 'more' : 'slab') + '="' + esc(x.s.id) + '" aria-pressed="' + on + '"' + (x.no ? ' aria-disabled="true"' : '') +
      ' aria-label="' + esc(U().cardName(x.s.cardId) + ', grade ' + x.s.grade + (why ? ', ' + why : '')) + '">' + UI().slab(x.s, 'var(--tr-pk)') +
      '<span class="sw-n">' + esc(U().cardName(x.s.cardId)) + '</span><small class="sw-why">' + esc(U().gradeText(x.s.grade, x.s.finish || 'normal') + (why ? ' · ' + why : '')) + '</small></button>';
  }
  function cardTiles() {
    return (st.offer.cards || []).map((c) => '<button class="tr-pk sw-pk-raw' + (st.cards ? ' on' : '') + '" data-cards aria-pressed="' + st.cards + '" aria-label="' +
      esc(U().cardName(c.cardId) + ', raw card, ' + (st.cards ? 'in' : 'left out')) + '">' + UI().slab(c, 'var(--tr-pk)') + (st.cards ? '<b class="sw-count">✓</b>' : '') +
      '<span class="sw-n">' + esc(U().cardName(c.cardId)) + '</span><small class="sw-why">' + esc(UI().grade(c)) + '</small></button>').join('');
  }
  /* The two sides as things: the offerer's picks, and the post with the owner's extras. */
  const offerSide = () => st.ids.map((id) => offered().find((x) => x.s.id === id)).filter(Boolean).map((x) => x.s).concat(st.cards ? (st.offer.cards || []) : []);
  const ownerSide = () => [W().thing(st.post)].concat(st.more.map((id) => extras().find((x) => x.s.id === id)).filter(Boolean).map((x) => x.s));
  /* What the two sides are worth, with the coins as they stand (js/app/swap-worth.js). */
  function worth() {
    const o = st.offer, V = global.MosjesSwapWorth;
    const theirs = V.sum(offerSide(), W().coinsOf(o)), up = V.sum(ownerSide(), W().coinsOf(st.post) + K().topUpOf(o));
    return owner() ? V.line(up, theirs) : V.line(theirs, up);
  }
  const tabs = () => '<div class="seg sw-seg" role="tablist" aria-label="Which side">' + [['give', 'You give'], ['get', 'You get']].map(([k, t]) => {
    const n = (k === 'give') === owner() ? st.more.length + 1 : count();
    return '<button role="tab" data-tab="' + k + '" aria-selected="' + (st.tab === k) + '"' + (st.tab === k ? ' class="on"' : '') + '>' + t + ' · ' + n + '</button>';
  }).join('') + '</div>';
  function list() {
    const kind = st.tab === 'give' ? giveTab() : (giveTab() === 'more' ? 'offered' : 'more');
    const bar = CS().bar(CS().VAULT_SORTS, st.sort.key, st.sort.turned);
    if (kind === 'offered') return bar + '<div class="tr-vault">' + cardTiles() + offered().map((x) => tile(x, 'offered')).join('') + '</div>';
    const up = W().thing(st.post), all = extras();
    return '<p class="sw-want">' + esc(UI().named(up) + ' is always in. ' + (owner() ? 'Add more of yours:' : 'Ask for more of ' + st.offer.ownerName + '’s:')) + '</p>' + bar +
      (all.length ? '<div class="tr-vault">' + all.map((x) => tile(x, 'more')).join('') + '</div>' : '<p class="glass sw-none">No other slabs.</p>');
  }
  function render(el) {
    if (!st) return Shell.go('market-swap');
    st.el = el;
    const o = st.offer, up = W().thing(st.post), n = count();
    const target = '<div class="glass sw-for sw-target">' + UI().slab(up, 'var(--sw-thumb)') + '<p><span class="sw-k">' +
      esc(owner() ? 'For your' : o.ownerName + '’s') + '</span>' + UI().words(up) + global.MosjesSwapCoins.tag(W().coinsOf(st.post)) + '</p></div>';
    const give = owner() ? st.more.length + 1 : n, get = owner() ? n : st.more.length + 1;
    el.innerHTML = '<div class="shell-page market-page swap-page">' + global.MosjesHead.bar({ title: 'Counter offer', back: 'market-swap', cls: 'slab-bar mk-bar', coins: Save.me().coins }) +
      (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') + target + tabs() + list() +
      '<div class="glass tr-foot">' + worth() + '<button class="btn primary big" data-go-counter' + (n && !st.busy ? '' : ' disabled') + '>' +
      (st.busy ? 'One moment…' : n ? 'Send: ' + give + ' for ' + get : 'Pick 1 to ' + most()) + '</button></div></div>';
    el.onclick = (ev) => click(el, ev);
  }
  function redraw(el, sel) {
    const y = global.scrollY;
    render(el);
    global.scrollTo(0, y);
    const again = sel && el.querySelector(sel);
    if (again) again.focus({ preventScroll: true });
  }
  function toggle(listName, id, room) {
    const l = st[listName], at = l.indexOf(id);
    if (at >= 0) l.splice(at, 1);
    else if (!room) st.msg = 'At most ' + most() + ' things on one side.';
    else { l.push(id); st.msg = ''; }
  }
  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || !st || st.busy) return;
    if (b.dataset.sort) {
      const key = b.dataset.sort;
      st.sort = { key, turned: CS().next(key, st.sort.key, st.sort.turned) };
      return redraw(el, '[data-sort="' + key + '"]');
    }
    if (b.dataset.tab) { st.tab = b.dataset.tab; return redraw(el, '[data-tab="' + st.tab + '"]'); }
    if (b.hasAttribute('data-cards')) { st.cards = !st.cards; return redraw(el, '[data-cards]'); }
    if (b.hasAttribute('aria-disabled')) return;
    if (b.dataset.slab) { toggle('ids', b.dataset.slab, count() < most()); return redraw(el, '[data-slab="' + b.dataset.slab + '"]'); }
    if (b.dataset.more) { toggle('more', b.dataset.more, st.more.length + 1 < most()); return redraw(el, '[data-more="' + b.dataset.more + '"]'); }
    if (!b.hasAttribute('data-go-counter')) return;
    const o = st.offer, them = owner() ? o.fromName : o.ownerName;
    const mineSide = owner() ? ownerSide() : offerSide(), theirSide = owner() ? offerSide() : ownerSide();
    const c = await global.MosjesSwapCoins.both({ title: 'Send this counter to ' + them + '?', ok: 'Send counter', have: Save.me().coins || 0, them,
      mine: owner() ? K().topUpOf(o) : W().coinsOf(o), theirs: owner() ? W().coinsOf(o) : K().topUpOf(o),
      html: '<p>' + esc('You give: ' + mineSide.map(UI().named).join(', ')) + '.</p><p>' + esc('You get: ' + theirSide.map(UI().named).join(', ')) + '.</p>' });
    if (!c || !st) return;
    st.busy = true;
    render(el);
    const r = owner() ? await M().swapCounter(o.id, { slabs: st.ids.slice(), cards: st.cards, coins: c.theirs, topUp: c.mine, more: st.more.slice() })
      : await M().swapReoffer(o.id, st.ids.slice(), c.mine, c.theirs, st.cards, false, st.more.slice());
    if (!st) return;
    if (r.error) { st.busy = false; st.msg = r.error; return render(el); }
    X().say('Counter sent to ' + them + '.');
    Shell.go('market-swap');
  }
  const open = (role, post, offer, mine) => {
    st = { sort: { key: 'new', turned: false }, role, post, offer, ids: (offer.slabs || []).concat(W().postSlabs(offer)).map((s) => s.id), more: K().moreOf(offer), cards: !!(offer.cards || []).length,
      busy: false, msg: '', tab: role === 'owner' ? 'get' : 'give', mine: role === 'from' ? mine || [] : [] };
    Shell.go('swap-counter');
  };
  Shell.route('swap-counter', { render, needsPlayer: true, leave() { st = null; } });
  global.MosjesSwapCounterUI = { owner: (post, offer) => open('owner', post, offer), from: (offer, mine) => offer.target && open('from', offer.target, offer, mine) };
})(window, window.Shell, window.MosjesSave);
