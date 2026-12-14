/* Bench v2: picking slabs for a swap, #swap-pick. Two uses of one screen: put slabs up (MosjesSwapPick.up(): as many as
   you have room for, each its own post), or offer up to 5 slabs for another player's slab (MosjesSwapPick.offer(post)).
   Slabs you can't swap are dimmed with why. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const UI = () => global.MosjesSwapUI;
  const U = () => global.MosjesMarketUI;
  let st = null;

  const most = () => (st.post ? global.MosjesSwap.cfg().maxSlabs : st.room);
  function label() {
    const n = st.ids.length;
    if (st.busy) return 'One moment…';
    if (!st.post) return n ? 'Put ' + (n === 1 ? 'it' : n + ' slabs') + ' up' : 'Pick slabs';
    return n ? 'Offer ' + (n === 1 ? 'this slab' : 'these ' + n) : 'Pick 1 to ' + most() + ' slabs';
  }

  function render(el) {
    if (!st) return Shell.go('market-swap');
    st.el = el;
    const p = Save.me(), now = M().now(), W = global.MosjesSwap;
    const slabs = p.slabs.slice().sort((a, b) => !!W.why(a, now) - !!W.why(b, now) || b.at - a.at);
    st.ids = st.ids.filter((id) => slabs.some((s) => s.id === id && !W.why(s, now)));
    const target = st.post ? '<div class="glass sw-for sw-target">' + UI().slab(st.post.slab, 'var(--sw-thumb)') + '<p><span class="sw-k">' + esc(st.post.ownerName) + '’s</span>' + UI().words(st.post.slab) + global.MosjesSwapCoins.tag(global.MosjesSwap.coinsOf(st.post)) + '</p></div>' : '';
    el.innerHTML = '<div class="shell-page market-page swap-page">' + global.MosjesHead.bar({ title: st.post ? 'Your offer' : 'Put slabs up', back: 'market-swap', cls: 'slab-bar mk-bar', coins: p.coins }) +
      (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') + target +
      (slabs.length ? '<div class="tr-vault">' + slabs.map((s) => {
        const no = W.why(s, now), on = st.ids.indexOf(s.id) >= 0;
        return '<button class="tr-pk' + (on ? ' on' : '') + (no ? ' dim' : '') + '" data-slab="' + esc(s.id) + '" aria-pressed="' + on + '"' + (no ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade + (no ? ', ' + no : '')) + '">' + UI().slab(s, 'var(--tr-pk)') +
          '<span class="sw-n">' + esc(U().cardName(s.cardId)) + '</span>' + (no ? '<small class="sw-why">' + esc(no) + '</small>' : '') + '</button>';
      }).join('') + '</div>' : '<p class="glass sw-none">You have no slabs. Slab a card first.</p>') +
      '<div class="glass tr-foot"><button class="btn primary big" data-go-swap' + (st.ids.length && !st.busy ? '' : ' disabled') + '>' + label() + '</button></div></div>';
    el.onclick = (ev) => click(el, ev);
  }

  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || !st || st.busy) return;
    if (b.dataset.slab) {
      if (b.hasAttribute('aria-disabled')) return;
      const id = b.dataset.slab, at = st.ids.indexOf(id);
      if (at >= 0) st.ids.splice(at, 1);
      else if (!st.post && st.ids.length >= most()) {   // putting up: no more room for posts
        st.msg = most() ? 'You can have ' + global.MosjesSwap.cfg().maxUp + ' slabs up at once.' : 'You have ' + global.MosjesSwap.cfg().maxUp + ' slabs up. Take one back first.';
      } else {
        st.ids.push(id);
        if (st.ids.length > most()) st.ids.shift();   // an offer is full: the first pick makes room
        st.msg = '';
      }
      const y = global.scrollY;
      render(el);
      global.scrollTo(0, y);
      const again = el.querySelector('[data-slab="' + id + '"]');
      if (again) again.focus({ preventScroll: true });
      return;
    }
    if (!b.hasAttribute('data-go-swap')) return;
    if (!st.post) return UI().putUp(st.ids.slice());
    const mine = st.ids.map((id) => Save.me().slabs.find((s) => s.id === id)).filter(Boolean);
    const post = st.post, ids = st.ids.slice();
    const add = await global.MosjesSwapCoins.ask({ title: 'Offer to ' + post.ownerName + '?', ok: 'Send offer', have: Save.me().coins || 0,
      html: '<p>' + esc(mine.map(UI().named).join(', ')) + '</p><p>' + (mine.length === 1 ? 'It is held' : 'They are held') + ' until ' + esc(post.ownerName) + ' answers. You can take your offer back any time.</p>' });
    if (add === null || !st) return;
    st.busy = true;
    render(el);
    const r = await M().swapOffer(post.id, ids, add);
    if (r.error) {
      if (!st) return;
      st.busy = false; st.msg = r.error;
      return render(el);
    }
    X().say('Offer sent to ' + post.ownerName + '.');
    Shell.go('market-swap');
  }

  /* Putting up: how many more posts you have room for (the board says how many you have up). */
  async function room(me) {
    const left = (d) => Math.max(0, global.MosjesSwap.cfg().maxUp - ((d && d.mine) || []).length);
    const d = await M().getSwaps();
    if (st === me && !d.error) { st.room = left(d); if (st.el && st.el.isConnected) render(st.el); }
  }
  const open = (post) => {
    st = { post, ids: [], busy: false, msg: '', room: global.MosjesSwap.cfg().maxUp };
    Shell.go('swap-pick');
    if (!post) room(st);
  };
  Shell.route('swap-pick', { render, needsPlayer: true, leave() { st = null; } });
  global.MosjesSwapPick = { up: () => open(null), offer: (post) => post && open(post) };
})(window, window.Shell, window.MosjesSave);
