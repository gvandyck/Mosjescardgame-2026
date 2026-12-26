/* Bench v2: picking slabs for a swap, #swap-pick. Two uses of one screen: put slabs up (MosjesSwapPick.up(): as many as
   you have room for, each its own post), or offer up to 5 slabs for another player's slab (MosjesSwapPick.offer(post)).
   Slabs you can't swap are dimmed with why.
   Raw cards too (20 Dec): the Raw cards tab groups your loose copies per card and finish; each tap adds one more copy of
   that group (the deck's copies stay out), and a tap on a full group takes them all off again.
   MosjesSwapPick.give(ask): a friend asked for a card (26 Dec, js/market/asks.js): only your copies of it, what fits first; what
   you pick (one or more) goes up for trade and stands under "Found for you" with them. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const UI = () => global.MosjesSwapUI;
  const U = () => global.MosjesMarketUI;
  let st = null;

  const W = () => global.MosjesSwap;
  const most = () => (st.post ? W().cfg().maxSlabs : st.room);
  const fits = (x) => global.MosjesAsks.fits(st.ask, x);
  function label() {
    const n = st.ids.length;
    if (st.busy) return 'One moment…';
    const raws = st.ids.filter((id) => String(id).indexOf(W().RAW) === 0).length;
    const noun = !raws ? ' slabs' : raws === n ? ' cards' : ' things';
    if (st.ask) return n ? 'Offer ' + (n === 1 ? 'it' : 'these ' + n) + ' to ' + st.ask.name : 'Pick what to offer';
    if (!st.post) return n ? 'Put ' + (n === 1 ? 'it' : n + noun) + ' up' : 'Pick what to put up';
    if (n && st.more.length) return 'Offer ' + n + ' for ' + (st.more.length + 1);
    return n ? 'Offer ' + (n === 1 ? 'this' : 'these ' + n) : 'Pick 1 to ' + most();
  }
  /* Your raw copies per card and finish: { key, cardId, finish, spare: [uid] (not in a deck), all }. By card number. */
  function groups(p) {
    const out = {}, D = global.MosjesDeck, E = global.MosjesEngine;
    Object.keys(p.copies || {}).forEach((cardId) => {
      if (!E.def(cardId) || cardId === 'the-protector' || (st.ask && st.ask.cardId !== cardId)) return;
      global.MosjesCopies.list(p, cardId).forEach((c) => {
        const f = c.finish || 'normal', k = cardId + '_' + f, g = out[k] || (out[k] = { key: k, cardId, finish: f, spare: [], all: 0 });
        g.all++;
        if (!(D && D.inDeck(p, c.uid))) g.spare.push(c.uid);
      });
    });
    const no = (g) => (E.def(g.cardId).number || 999);
    const fit = (g) => (st.ask && fits({ cardId: g.cardId, copy: { finish: g.finish } }) ? 0 : 1);
    return Object.values(out).sort((a, b) => fit(a) - fit(b) || no(a) - no(b) || global.MosjesCopies.FINISH_RANK[b.finish] - global.MosjesCopies.FINISH_RANK[a.finish]);
  }
  const picked = (g) => st.ids.filter((id) => g.spare.some((u) => id === W().rawPick(g.cardId, u)));
  function rawTile(g) {
    const n = picked(g).length, fin = U().FIN[g.finish], name = U().cardName(g.cardId), none = !g.spare.length;
    const say = none ? 'In your deck' : g.spare.length + (g.spare.length === 1 ? ' spare' : ' spare') + (g.all > g.spare.length ? ' · ' + (g.all - g.spare.length) + ' in deck' : '');
    return '<button class="tr-pk sw-pk-raw' + (n ? ' on' : '') + (none ? ' dim' : '') + '" data-raw="' + esc(g.key) + '" aria-pressed="' + !!n + '"' + (none ? ' aria-disabled="true"' : '') +
      ' data-name="' + esc(name.toLowerCase()) + '" aria-label="' + esc(name + ', raw' + (fin ? ', ' + fin : '') + ', ' + say + (n ? ', ' + n + ' picked' : '')) + '">' +
      UI().slab({ cardId: g.cardId, copy: { finish: g.finish } }, 'var(--tr-pk)') + (n ? '<b class="sw-count">' + (n > 1 ? '×' + n : '✓') + '</b>' : '') +
      '<span class="sw-n">' + esc(name) + '</span><small class="sw-why">' + esc((fin ? fin + ' · ' : '') + say) + '</small></button>';
  }
  function rawList(p) {
    const all = groups(p);
    if (!all.length) return '<p class="glass sw-none">' + (st.ask ? 'You have no raw ' + esc(U().cardName(st.ask.cardId)) + '.' : 'You have no raw cards.') + '</p>';
    return (st.ask ? '' : '<input class="sw-find" type="search" data-find placeholder="Find a card" aria-label="Find a card" value="' + esc(st.find || '') + '">') +
      '<div class="tr-vault sw-raws">' + all.map(rawTile).join('') + '</div>';
  }
  const seg = () => '<div class="seg sw-seg" role="tablist" aria-label="What to pick">' + [['slabs', 'Slabs'], ['raw', 'Raw cards']].map(([k, t]) => {
    const n = st.ids.filter((id) => (String(id).indexOf(W().RAW) === 0) === (k === 'raw')).length;
    return '<button role="tab" data-tab="' + k + '" aria-selected="' + (st.tab === k) + '"' + (st.tab === k ? ' class="on"' : '') + '>' + t + (n ? ' · ' + n : '') + '</button>';
  }).join('') + '</div>';

  /* Your slabs that are up (21 Dec: they can go into an offer too; a yes takes them off their own post). Offers only. */
  const ups = () => (st.post ? (st.mine || []).filter((x) => x.slab) : []);   // getSwaps().mine: your open posts
  const isUp = (id) => String(id).indexOf(W().POST) === 0;
  const upOf = (id) => ups().find((x) => W().postPick(x.id) === id);
  /* A pick as the thing it is: a slab, a raw card or a slab that is up. */
  const thingOf = (p, id) => (String(id).indexOf(W().RAW) === 0 ? UI().rawFor(id) : isUp(id) ? (upOf(id) || {}).slab : p.slabs.find((s) => s.id === id));
  function upTile(x) {
    const id = W().postPick(x.id), on = st.ids.indexOf(id) >= 0, s = x.slab;
    return '<button class="tr-pk' + (on ? ' on' : '') + '" data-slab="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade + ', up for trade') + '">' +
      UI().slab(s, 'var(--tr-pk)') + '<span class="sw-n">' + esc(U().cardName(s.cardId)) + '</span><small class="sw-why">Up for trade</small></button>';
  }
  /* Both sides (21 Dec): making an offer, you may also ask for more of their slabs (the post's vault). */
  const sides = () => '<div class="seg sw-seg" role="tablist" aria-label="Which side">' + [['give', 'You give', st.ids.length], ['get', 'You get', st.more.length + 1]].map(([k, t, n]) =>
    '<button role="tab" data-side="' + k + '" aria-selected="' + (st.side === k) + '"' + (st.side === k ? ' class="on"' : '') + '>' + t + ' · ' + n + '</button>').join('') + '</div>';
  /* Sort (Gandalf, 21 Dec: "sorting buttons for the trade offer tabs, both of them"): the Vault's chips, on both sides. */
  const CS = () => global.MosjesCollSort;
  const sortBar = () => CS().bar(CS().VAULT_SORTS, st.sort.key, st.sort.turned);
  const sortSlabs = (list) => CS().orderSlabs(list, st.sort.key, st.sort.turned);
  const theirVault = () => sortSlabs((st.post.vault || []).filter((s) => global.MosjesClean.slab(s)));
  function theirs() {
    const list = theirVault();
    if (!list.length) return '<p class="glass sw-none">' + esc(st.post.ownerName) + ' has no other slabs to trade.</p>';
    return '<p class="sw-want">' + esc('Ask for more of ' + st.post.ownerName + '’s slabs on top.') + '</p>' + sortBar() + '<div class="tr-vault">' + list.map((s) => {
      const on = st.more.indexOf(s.id) >= 0;
      return '<button class="tr-pk' + (on ? ' on' : '') + '" data-more="' + esc(s.id) + '" aria-pressed="' + on + '" aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade) + '">' +
        UI().slab(s, 'var(--tr-pk)') + '<span class="sw-n">' + esc(U().cardName(s.cardId)) + '</span><small class="sw-why">' + esc(UI().grade(s)) + '</small></button>';
    }).join('') + '</div>';
  }
  const moreList = () => st.more.map((id) => theirVault().find((s) => s.id === id)).filter(Boolean);
  /* Making an offer: what your picks are worth next to theirs (js/app/swap-worth.js). Putting up: nothing. */
  function worth(p) {
    if (!st.post) return '';
    const mine = st.ids.map((id) => thingOf(p, id)).filter(Boolean);
    const V = global.MosjesSwapWorth;
    return V.line(V.sum(mine, 0), V.sum([W().thing(st.post)].concat(moreList()), W().coinsOf(st.post)));
  }
  function render(el) {
    if (!st) return Shell.go('market-swap');
    st.el = el;
    const p = Save.me(), now = M().now(), W = global.MosjesSwap;
    const all = sortSlabs(p.slabs), sortedMine = st.ask ? all.filter(fits).concat(all.filter((s) => s.cardId === st.ask.cardId && !fits(s))) : all, slabs = sortedMine.filter((s) => !W.why(s, now)).concat(sortedMine.filter((s) => W.why(s, now)));
    st.ids = st.ids.filter((id) => (String(id).indexOf(W.RAW) === 0 ? !W.whyCard(p, id.split('|')[1], id.split('|')[2]) : isUp(id) ? !!upOf(id) : slabs.some((s) => s.id === id && !W.why(s, now))));
    const up = W.thing(st.post);
    const target = st.post ? '<div class="glass sw-for sw-target">' + UI().slab(up, 'var(--sw-thumb)') + '<p><span class="sw-k">' + esc(st.post.ownerName) + '’s</span>' + UI().words(up) + global.MosjesSwapCoins.tag(W.coinsOf(st.post)) + '</p></div>' : st.ask ? askedFor() : '';
    const nothing = st.ask && !slabs.length && !groups(p).length;
    el.innerHTML = '<div class="shell-page market-page swap-page">' + global.MosjesHead.bar({ title: st.post || st.ask ? 'Your offer' : 'Put up for trade', back: 'market-swap', cls: 'slab-bar mk-bar', coins: p.coins }) +
      (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') + target + (st.post ? sides() : '') +
      (nothing ? '<p class="glass sw-none">You have no ' + esc(U().cardName(st.ask.cardId)) + ' to offer.</p>' : st.post && st.side === 'get' ? theirs() : seg() + (st.tab === 'raw' ? rawList(p) : slabs.length || ups().length ? (st.ask ? '' : sortBar()) + '<div class="tr-vault">' + ups().map(upTile).join('') + slabs.map((s) => {
        const no = W.why(s, now), on = st.ids.indexOf(s.id) >= 0;
        return '<button class="tr-pk' + (on ? ' on' : '') + (no ? ' dim' : '') + '" data-slab="' + esc(s.id) + '" aria-pressed="' + on + '"' + (no ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade + (no ? ', ' + no : '')) + '">' + UI().slab(s, 'var(--tr-pk)') +
          '<span class="sw-n">' + esc(U().cardName(s.cardId)) + '</span>' + (no || st.ask ? '<small class="sw-why">' + esc(no || UI().grade(s) + UI().no(s)) + '</small>' : '') + '</button>';
      }).join('') + '</div>' : '<p class="glass sw-none">You have no slabs' + (st.ask ? ' of it' : '') + '. Look under Raw cards.</p>')) +
      (nothing ? '' : '<div class="glass tr-foot">' + worth(p) + '<button class="btn primary big" data-go-swap' + (st.ids.length && !st.busy ? '' : ' disabled') + '>' + label() + '</button></div>') + '</div>';
    el.onclick = (ev) => click(el, ev);
    const find = el.querySelector('[data-find]');
    if (find) { find.oninput = () => { st.find = find.value; filter(el); }; filter(el); }
  }
  /* The search hides tiles; no redraw, so typing goes on. */
  function filter(el) {
    const q = (st.find || '').trim().toLowerCase();
    el.querySelectorAll('[data-raw]').forEach((b) => { b.hidden = !!q && b.dataset.name.indexOf(q) < 0; });
  }
  /* A tap on a raw group: one more copy, or (all picked) none. */
  function tapRaw(key) {
    const g = groups(Save.me()).find((x) => x.key === key);
    if (!g || !g.spare.length) return;
    const have = picked(g);
    if (have.length >= g.spare.length) { st.ids = st.ids.filter((id) => have.indexOf(id) < 0); st.msg = ''; return; }
    if (!st.post && st.ids.length >= most()) {
      st.msg = most() ? 'You can have ' + W().cfg().maxUp + ' things up at once.' : 'You have ' + W().cfg().maxUp + ' things up. Take one back first.';
      return;
    }
    st.ids.push(W().rawPick(g.cardId, g.spare.find((u) => have.indexOf(W().rawPick(g.cardId, u)) < 0)));
    if (st.ids.length > most()) st.ids.shift();   // an offer is full: the first pick makes room
    st.msg = '';
  }
  function redraw(el, sel) {
    const y = global.scrollY;
    render(el);
    global.scrollTo(0, y);
    const again = el.querySelector(sel);
    if (again) again.focus({ preventScroll: true });
  }

  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || !st || st.busy) return;
    if (b.dataset.tab) { st.tab = b.dataset.tab; return redraw(el, '[data-tab="' + st.tab + '"]'); }
    if (b.dataset.sort) {
      const key = b.dataset.sort;
      st.sort = { key, turned: CS().next(key, st.sort.key, st.sort.turned) };
      return redraw(el, '[data-sort="' + key + '"]');
    }
    if (b.dataset.side) { st.side = b.dataset.side; return redraw(el, '[data-side="' + st.side + '"]'); }
    if (b.dataset.more) {
      const id = b.dataset.more, at = st.more.indexOf(id);
      if (at >= 0) st.more.splice(at, 1);
      else if (st.more.length + 1 >= most()) st.msg = 'At most ' + most() + ' things on their side.';
      else { st.more.push(id); st.msg = ''; }
      return redraw(el, '[data-more="' + id + '"]');
    }
    if (b.dataset.raw) {
      if (b.hasAttribute('aria-disabled')) return;
      tapRaw(b.dataset.raw);
      return redraw(el, '[data-raw="' + b.dataset.raw + '"]');
    }
    if (b.dataset.slab) {
      if (b.hasAttribute('aria-disabled')) return;
      const id = b.dataset.slab, at = st.ids.indexOf(id);
      if (at >= 0) st.ids.splice(at, 1);
      else if (!st.post && st.ids.length >= most()) {   // putting up: no more room for posts
        st.msg = most() ? 'You can have ' + W().cfg().maxUp + ' things up at once.' : 'You have ' + W().cfg().maxUp + ' things up. Take one back first.';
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
    if (st.ask) return give(el);
    if (!st.post) return UI().putUp(st.ids.slice());
    const mine = st.ids.map((id) => thingOf(Save.me(), id)).filter(Boolean);
    const post = st.post, ids = st.ids.slice(), more = st.more.slice();
    const add = await global.MosjesSwapCoins.ask({ title: 'Offer to ' + post.ownerName + '?', ok: 'Send offer', have: Save.me().coins || 0,
      html: '<p>' + esc(mine.map(UI().named).join(', ')) + '</p>' + (st.more.length ? '<p>' + esc('You want ' + [W().thing(post)].concat(moreList()).map(UI().named).join(', ')) + '.</p>' : '') + '<p>' + (mine.length === 1 ? 'It is held' : 'They are held') + ' until ' + esc(post.ownerName) + ' answers. You can take your offer back any time.</p>' });
    if (add === null || !st) return;
    st.busy = true;
    render(el);
    const r = await M().swapOffer(post.id, ids, add, more);
    if (r.error) {
      if (!st) return;
      st.busy = false; st.msg = r.error;
      return render(el);
    }
    X().say('Offer sent to ' + post.ownerName + '.');
    Shell.go('market-swap');
  }

  /* What a friend asked for, where an offer shows their slab. */
  function askedFor() {
    const a = st.ask, d = global.MosjesEngine.def(a.cardId), f = a.finish[0] || 'normal';
    return '<div class="glass sw-for sw-target"><span class="sw-raw">' + global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--sw-thumb)', finish: f }) + '</span>' +
      '<p><span class="sw-k">' + esc(a.name) + ' is looking for</span><b class="sw-n">' + esc(U().cardName(a.cardId)) + '</b><small class="sw-g">' + esc(global.MosjesAsks.text(a)) + '</small></p></div>';
  }
  /* Your card for a friend's ask: it goes up for trade, and they find it on Trades. */
  async function give(el) {
    const me = st, a = st.ask, all = st.ids.map((id) => ({ id, x: thingOf(Save.me(), id) })).filter((y) => y.x), one = all.length === 1;
    if (!all.length) return;
    const yes = await global.MosjesConfirm.open({ title: 'Offer ' + (one ? 'it' : 'these ' + all.length) + ' to ' + a.name + '?', ok: 'Offer', cancel: 'Not yet',
      html: '<p>' + esc(all.map((y) => UI().named(y.x)).join(', ')) + (one ? ' goes' : ' go') + ' up for trade. ' + esc(a.name) + ' sees ' + (one ? 'it' : 'them') + ' and makes you an offer. You can take ' + (one ? 'it' : 'them') + ' back any time.</p>' });
    if (!yes || st !== me) return;
    st.busy = true;
    render(el);
    /* Each its own post, one after the other, like Put up for trade: one that is refused stops the rest. */
    let up = 0, error = '';
    for (const y of all) {
      const r = await M().swapPost(y.id, 0);
      if (r.error) { error = r.error; break; }
      up++;
    }
    if (error && !up) {
      if (st !== me) return;
      st.busy = false; st.msg = error;
      return render(el);
    }
    X().say(error ? up + ' of ' + all.length + ' are up. ' + error : one ? 'It is up for trade. ' + a.name + ' sees it on Trades.' : 'They are up for trade. ' + a.name + ' sees them on Trades.');
    Shell.go('market-swap');
  }

  /* Putting up: how many more posts you have room for (the board says how many you have up). */
  async function room(me) {
    const left = (d) => Math.max(0, global.MosjesSwap.cfg().maxUp - ((d && d.mine) || []).length);
    const d = await M().getSwaps();
    if (st === me && !d.error) { st.room = left(d); if (st.el && st.el.isConnected) render(st.el); }
  }
  /* Making an offer: your own posts, so a slab that is up can go in too. */
  async function mineUp(me) {
    const d = await M().getSwaps();
    if (st === me && !d.error) { st.mine = d.mine || []; if (st.el && st.el.isConnected) render(st.el); }
  }
  const open = (post, ask) => {
    st = { ask: ask || null, sort: { key: 'new', turned: false }, post, ids: [], busy: false, msg: '', room: W().cfg().maxUp, tab: 'slabs', find: '', side: 'give', more: [], mine: [] };
    Shell.go('swap-pick');
    if (ask && (ask.grade === 'raw' || !(Save.me().slabs || []).some((s) => s.cardId === ask.cardId))) st.tab = 'raw';
    if (!post) room(st); else mineUp(st);
  };
  Shell.route('swap-pick', { render, needsPlayer: true, leave() { st = null; } });
  global.MosjesSwapPick = { up: () => open(null), offer: (post) => post && open(post), give: (ask) => ask && open(null, ask) };
})(window, window.Shell, window.MosjesSave);
